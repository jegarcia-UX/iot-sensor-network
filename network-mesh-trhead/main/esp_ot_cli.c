/*
 * Firmware SENSOR — Mercaldas IoT
 * ESP32-C6 — Thread mesh node
 * - Se une automáticamente a MercaldasNet sin configuración manual
 * - Lee temperatura y humedad del sensor DHT22 en GPIO20
 * - Envía datos por UDP multicast al gateway cada 5 segundos
 *
 * Conexión DHT22 (módulo 3 pines):
 *   VCC  → 3.3V
 *   GND  → GND
 *   DATA → GPIO20
 */

#include <stdio.h>
#include <string.h>
#include <stdlib.h>

#include "sdkconfig.h"
#include "esp_err.h"
#include "esp_event.h"
#include "esp_log.h"
#include "esp_netif.h"
#include "esp_mac.h"
#include "esp_openthread.h"
#include "esp_openthread_lock.h"
#include "esp_openthread_netif_glue.h"
#include "esp_openthread_types.h"
#include "esp_ot_config.h"
#include "esp_vfs_eventfd.h"
#include "nvs_flash.h"
#include "ot_examples_common.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"

#include "openthread/udp.h"
#include "openthread/ip6.h"
#include "openthread/instance.h"
#include "openthread/message.h"
#include "openthread/thread.h"
#include "openthread/dataset.h"
#include "openthread/thread_ftd.h"   /* otThreadSetRouterEligible */

#include "dht.h"

#if CONFIG_OPENTHREAD_STATE_INDICATOR_ENABLE
#include "ot_led_strip.h"
#endif

#define TAG        "sensor"
#define GW_PORT    5683
#define MCAST_ADDR "ff03::1"

#define DHT_GPIO   GPIO_NUM_20
#define DHT_TYPE   DHT_TYPE_AM2301   // AM2301 = DHT22

// ── Dataset fijo MercaldasNet ─────────────────────────────────────
#define MERCALDAS_DATASET_HEX \
    "0e0800000000000100004a0300001335060004001fffe002080ba9488357e799ab" \
    "0708fd7dbbcee05d691b0510b8f8b097868b7556f65d6a2e1266497304107f71f" \
    "684803d371cb0a02099e286d1320c0402a0f7f8000300000f030c4d657263616c" \
    "6461734e65740102abcd"

/* Network key de MercaldasNet — bytes 5..20 del dataset hex */
static const uint8_t MERCALDAS_KEY[16] = {
    0xb8, 0xf8, 0xb0, 0x97, 0x86, 0x8b, 0x75, 0x56,
    0xf6, 0x5d, 0x6a, 0x2e, 0x12, 0x66, 0x49, 0x73
};

/*
 * Aplica el dataset MercaldasNet y devuelve true si fue necesario aplicarlo.
 * Debe llamarse con el lock de OpenThread adquirido.
 * Si devuelve true, el llamador debe reiniciar Thread (ifconfig up / thread start).
 */
static bool apply_mercaldas_dataset(void) {
    otInstance *ot = esp_openthread_get_instance();

    /* Si la network key en NVS ya es la correcta, no hacer nada */
    otOperationalDataset existing;
    if (otDatasetGetActive(ot, &existing) == OT_ERROR_NONE &&
        existing.mComponents.mIsNetworkKeyPresent &&
        memcmp(existing.mNetworkKey.m8, MERCALDAS_KEY, 16) == 0) {
        ESP_LOGI(TAG, "MercaldasNet: key correcta en NVS, sin reinicio");
        return false;
    }

    const char *hex = MERCALDAS_DATASET_HEX;
    size_t hex_len = strlen(hex);

    otOperationalDatasetTlvs tlvs;
    memset(&tlvs, 0, sizeof(tlvs));
    tlvs.mLength = 0;

    for (size_t i = 0; i + 1 < hex_len && tlvs.mLength < OT_OPERATIONAL_DATASET_MAX_LENGTH; i += 2) {
        char byte_str[3] = { hex[i], hex[i + 1], '\0' };
        tlvs.mTlvs[tlvs.mLength++] = (uint8_t)strtol(byte_str, NULL, 16);
    }

    otError err = otDatasetSetActiveTlvs(ot, &tlvs);
    if (err == OT_ERROR_NONE) {
        ESP_LOGI(TAG, "Dataset MercaldasNet aplicado (PAN:0xABCD, CH:15)");
        /* Detener Thread para que el nuevo dataset tome efecto */
        otThreadSetEnabled(ot, false);
        otIp6SetEnabled(ot, false);
        return true;
    } else {
        ESP_LOGE(TAG, "Error aplicando dataset: %d", err);
        return false;
    }
}

// ── Lectura DHT22 ─────────────────────────────────────────────────
static bool read_dht22(float *temperature, float *humidity) {
    esp_err_t ret = dht_read_float_data(DHT_TYPE, DHT_GPIO, humidity, temperature);
    if (ret != ESP_OK) {
        ESP_LOGW(TAG, "DHT22 error: %s", esp_err_to_name(ret));
        return false;
    }
    return true;
}

// ── UDP send ──────────────────────────────────────────────────────
static otUdpSocket sSendSocket;
static bool        sSocketOpen = false;

static void send_temperature_udp(int room_id, float temp, float hum, const char *mac_str) {
    char buf[128];
    snprintf(buf, sizeof(buf),
             "{\"mac\":\"%s\",\"room\":%d,\"temp\":%.1f,\"hum\":%.1f,\"unit\":\"C\"}",
             mac_str, room_id, temp, hum);

    esp_openthread_lock_acquire(portMAX_DELAY);
    otInstance *ot = esp_openthread_get_instance();

    if (!sSocketOpen) {
        otSockAddr bind;
        memset(&bind, 0, sizeof(bind));
        bind.mPort = 0;
        otUdpOpen(ot, &sSendSocket, NULL, NULL);
        otUdpBind(ot, &sSendSocket, &bind, OT_NETIF_UNSPECIFIED);
        sSocketOpen = true;
    }

    otMessage *msg = otUdpNewMessage(ot, NULL);
    if (msg) {
        otMessageAppend(msg, buf, (uint16_t)strlen(buf));

        otMessageInfo info;
        memset(&info, 0, sizeof(info));
        otIp6AddressFromString(MCAST_ADDR, &info.mPeerAddr);
        info.mPeerPort = GW_PORT;

        otError err = otUdpSend(ot, &sSendSocket, msg, &info);
        if (err != OT_ERROR_NONE) {
            ESP_LOGW(TAG, "UDP error %d", err);
            otMessageFree(msg);
        }
    }

    esp_openthread_lock_release();
}

// ── Tarea sensor ──────────────────────────────────────────────────
static void sensor_task(void *arg) {
    uint8_t mac[8];
    esp_read_mac(mac, ESP_MAC_IEEE802154);
    int room_id = mac[7] % 18;

    char mac_str[24];
    snprintf(mac_str, sizeof(mac_str), "%02X:%02X:%02X:%02X",
             mac[4], mac[5], mac[6], mac[7]);

    ESP_LOGI(TAG, "Nodo MAC=%s  Cuarto #%02d", mac_str, room_id);

    // Aplica dataset MercaldasNet y reinicia Thread si la key era incorrecta
    vTaskDelay(pdMS_TO_TICKS(2000));
    esp_openthread_lock_acquire(portMAX_DELAY);
    bool restarted = apply_mercaldas_dataset();
    esp_openthread_lock_release();

    if (restarted) {
        /* dataset fue actualizado y Thread detenido — traer de nuevo */
        vTaskDelay(pdMS_TO_TICKS(500));
        esp_openthread_lock_acquire(portMAX_DELAY);
        otInstance *ot2 = esp_openthread_get_instance();
        otIp6SetEnabled(ot2, true);
        otThreadSetEnabled(ot2, true);
        esp_openthread_lock_release();
        ESP_LOGI(TAG, "Thread reiniciado con MercaldasNet");
    }

    /* ── Sensor: nunca ser router ni lider ───────────────────────────
     * El sensor es siempre End Device (hijo del gateway).
     * Esto evita que forme su propia particion al bootear. */
    esp_openthread_lock_acquire(portMAX_DELAY);
    {
        otInstance *ot = esp_openthread_get_instance();
        otThreadSetRouterEligible(ot, false);
        ESP_LOGI(TAG, "Sensor configurado como End Device (nunca lider)");
    }
    esp_openthread_lock_release();

    // Espera a que Thread se una al gateway como hijo
    vTaskDelay(pdMS_TO_TICKS(restarted ? 20000 : 15000));

    float temperature = 0.0f;
    float humidity    = 0.0f;

    while (1) {
        if (read_dht22(&temperature, &humidity)) {
            ESP_LOGI(TAG, "[TX] Cuarto #%02d -> %.1f C  HR:%.1f%%", room_id, temperature, humidity);
            send_temperature_udp(room_id, temperature, humidity, mac_str);
            vTaskDelay(pdMS_TO_TICKS(5000));
        } else {
            vTaskDelay(pdMS_TO_TICKS(3000));
        }
    }
}

// ── app_main ──────────────────────────────────────────────────────
void app_main(void) {
    esp_vfs_eventfd_config_t eventfd_config = { .max_fds = 3 };

    ESP_ERROR_CHECK(nvs_flash_init());
    ESP_ERROR_CHECK(esp_event_loop_create_default());
    ESP_ERROR_CHECK(esp_netif_init());
    ESP_ERROR_CHECK(esp_vfs_eventfd_register(&eventfd_config));

#if CONFIG_OPENTHREAD_CLI
    ot_console_start();
#endif

    static esp_openthread_config_t config = {
        .netif_config  = ESP_NETIF_DEFAULT_OPENTHREAD(),
        .platform_config = {
            .radio_config = ESP_OPENTHREAD_DEFAULT_RADIO_CONFIG(),
            .host_config  = ESP_OPENTHREAD_DEFAULT_HOST_CONFIG(),
            .port_config  = ESP_OPENTHREAD_DEFAULT_PORT_CONFIG(),
        },
    };

    ESP_ERROR_CHECK(esp_openthread_start(&config));

#if CONFIG_OPENTHREAD_NETWORK_AUTO_START
    ot_network_auto_start();
#endif

    xTaskCreate(sensor_task, "sensor_task", 4096, NULL, 5, NULL);
}
