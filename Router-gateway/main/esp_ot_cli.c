/*
 * Firmware GATEWAY — Mercaldas IoT
 * ESP32-C6 — Thread mesh gateway
 * Escucha UDP en Thread y reenvía datos por MQTT (WiFi)
 * Fase 1: solo imprime lo recibido (sin WiFi aún)
 * Fase 2: agrega WiFi + MQTT hacia broker en PC
 */

#include <stdio.h>
#include <string.h>
#include <stdlib.h>

#include "sdkconfig.h"
#include "esp_err.h"
#include "esp_event.h"
#include "esp_log.h"
#include "esp_netif.h"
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
#include "openthread/dataset.h"
#include "openthread/thread_ftd.h"   /* otThreadBecomeLeader, otThreadSetLocalLeaderWeight */

#if CONFIG_OPENTHREAD_STATE_INDICATOR_ENABLE
#include "ot_led_strip.h"
#endif

#define TAG      "gateway"
#define GW_PORT  5683

// ── Dataset fijo MercaldasNet (igual que en el sensor) ───────────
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
 * Si devuelve true, el llamador debe reiniciar Thread (stop → up → start).
 */
static bool apply_mercaldas_dataset(void)
{
    otInstance *ot = esp_openthread_get_instance();

    /* Si la network key en NVS ya es la correcta, no hacer nada. */
    otOperationalDataset existing;
    if (otDatasetGetActive(ot, &existing) == OT_ERROR_NONE &&
        existing.mComponents.mIsNetworkKeyPresent &&
        memcmp(existing.mNetworkKey.m8, MERCALDAS_KEY, 16) == 0) {
        ESP_LOGI(TAG, "MercaldasNet: key correcta en NVS, sin reinicio");
        return false;
    }

    /* Aplicar dataset hardcodeado */
    const char *hex = MERCALDAS_DATASET_HEX;
    size_t hex_len = strlen(hex);

    otOperationalDatasetTlvs tlvs;
    memset(&tlvs, 0, sizeof(tlvs));
    tlvs.mLength = 0;

    for (size_t i = 0; i + 1 < hex_len &&
         tlvs.mLength < OT_OPERATIONAL_DATASET_MAX_LENGTH; i += 2) {
        char byte_str[3] = { hex[i], hex[i + 1], '\0' };
        tlvs.mTlvs[tlvs.mLength++] = (uint8_t)strtol(byte_str, NULL, 16);
    }

    otError err = otDatasetSetActiveTlvs(ot, &tlvs);
    if (err == OT_ERROR_NONE) {
        ESP_LOGI(TAG, "Dataset MercaldasNet aplicado (PAN:0xABCD, CH:15)");
        /* Detener Thread para que el nuevo dataset tome efecto en el reinicio */
        otThreadSetEnabled(ot, false);
        otIp6SetEnabled(ot, false);
        return true;
    } else {
        ESP_LOGE(TAG, "Error aplicando dataset: %d", err);
        return false;
    }
}

// ── Callback UDP ──────────────────────────────────────────────────
static otUdpSocket sListenSocket;
static uint32_t    sPacketsReceived = 0;

static void udp_receive_cb(void *aContext,
                           otMessage *aMsg,
                           const otMessageInfo *aInfo)
{
    char buf[128];
    uint16_t len = otMessageGetLength(aMsg) - otMessageGetOffset(aMsg);
    if (len >= sizeof(buf)) len = sizeof(buf) - 1;
    otMessageRead(aMsg, otMessageGetOffset(aMsg), buf, len);
    buf[len] = '\0';

    sPacketsReceived++;

    char src_ip[OT_IP6_ADDRESS_STRING_SIZE];
    otIp6AddressToString(&aInfo->mPeerAddr, src_ip, sizeof(src_ip));

    ESP_LOGI(TAG, "──────────────────────────────────────");
    ESP_LOGI(TAG, "Paquete #%lu recibido", (unsigned long)sPacketsReceived);
    ESP_LOGI(TAG, "   Origen : %s", src_ip);
    ESP_LOGI(TAG, "   Payload: %s", buf);
    ESP_LOGI(TAG, "──────────────────────────────────────");
}

// ── Tarea gateway ─────────────────────────────────────────────────
static void gateway_task(void *arg)
{
    // Aplica dataset MercaldasNet y reinicia Thread si la key era incorrecta
    vTaskDelay(pdMS_TO_TICKS(2000));
    esp_openthread_lock_acquire(portMAX_DELAY);
    bool restarted = apply_mercaldas_dataset();
    esp_openthread_lock_release();

    if (restarted) {
        vTaskDelay(pdMS_TO_TICKS(500));
    }

    /* ── Paso 2: arrancar Thread si está desactivado ─────────────────
     * CONFIG_OPENTHREAD_NETWORK_AUTO_START puede no estar en sdkconfig;
     * garantizamos que Thread esté corriendo antes de BecomeLeader.   */
    esp_openthread_lock_acquire(portMAX_DELAY);
    {
        otInstance *ot = esp_openthread_get_instance();
        if (otThreadGetDeviceRole(ot) == OT_DEVICE_ROLE_DISABLED) {
            ESP_LOGI(TAG, "Iniciando Thread (auto_start no configurado)...");
            otIp6SetEnabled(ot, true);
            otThreadSetEnabled(ot, true);
        }
    }
    esp_openthread_lock_release();

    /* Breve espera para que Thread pase de DISABLED → DETACHED */
    vTaskDelay(pdMS_TO_TICKS(500));

    /* ── Paso 3: forzar rol de lider permanente ──────────────────────
     * Weight=255 gana cualquier eleccion de particion.
     * otThreadBecomeLeader() requiere Thread habilitado (no DISABLED).  */
    esp_openthread_lock_acquire(portMAX_DELAY);
    {
        otInstance *ot = esp_openthread_get_instance();
        otThreadSetLocalLeaderWeight(ot, 255);
        otError le = otThreadBecomeLeader(ot);
        if (le == OT_ERROR_NONE) {
            ESP_LOGI(TAG, "Gateway: lider Thread establecido");
        } else {
            ESP_LOGW(TAG, "BecomeLeader err %d — rol actual: %d",
                     le, (int)otThreadGetDeviceRole(ot));
        }
    }
    esp_openthread_lock_release();

    /* Espera a que liderazgo se estabilice y sensores se unan */
    vTaskDelay(pdMS_TO_TICKS(8000));

    esp_openthread_lock_acquire(portMAX_DELAY);
    otInstance *ot = esp_openthread_get_instance();

    otSockAddr bind;
    memset(&bind, 0, sizeof(bind));
    bind.mPort = GW_PORT;

    otError err = otUdpOpen(ot, &sListenSocket, udp_receive_cb, NULL);
    if (err != OT_ERROR_NONE) {
        ESP_LOGE(TAG, "otUdpOpen error %d", err);
        esp_openthread_lock_release();
        vTaskDelete(NULL);
        return;
    }

    err = otUdpBind(ot, &sListenSocket, &bind, OT_NETIF_UNSPECIFIED);
    if (err != OT_ERROR_NONE) {
        ESP_LOGE(TAG, "otUdpBind error %d", err);
        esp_openthread_lock_release();
        vTaskDelete(NULL);
        return;
    }

    esp_openthread_lock_release();

    ESP_LOGI(TAG, "Gateway escuchando en Thread puerto %d", GW_PORT);
    ESP_LOGI(TAG, "Esperando datos de sensores...");

    while (1) {
        vTaskDelay(pdMS_TO_TICKS(30000));
        ESP_LOGI(TAG, "Total paquetes recibidos: %lu",
                 (unsigned long)sPacketsReceived);
    }
}

// ── app_main ──────────────────────────────────────────────────────
void app_main(void)
{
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

    xTaskCreate(gateway_task, "gateway_task", 4096, NULL, 5, NULL);
}