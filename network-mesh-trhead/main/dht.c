/*
 * DHT22 driver ESP-IDF v5.x + OpenThread / ESP32-C6
 *
 * Señal de inicio  → GPIO_MODE_OUTPUT push-pull (fuerza LOW activamente)
 * Detección resp.  → vTaskSuspendAll (~160 µs, radio sigue con ISR)
 * Lectura 40 bits  → portDISABLE_INTERRUPTS (~5 ms)
 *                    OpenThread tolera ventanas de 5 ms (retransmite en MAC)
 *
 * HARDWARE: resistencia 4.7 kΩ entre DATA y 3.3 V
 */
#include <freertos/FreeRTOS.h>
#include <freertos/task.h>
#include <esp_log.h>
#include <esp_rom_sys.h>
#include <driver/gpio.h>
#include "dht.h"

static const char *TAG = "dht";

/* ── Control de pin ──────────────────────────────────────────────── */

static inline void pin_drive_low(gpio_num_t pin)
{
    gpio_set_direction(pin, GPIO_MODE_OUTPUT);   /* push-pull */
    gpio_set_level(pin, 0);
}

static inline void pin_release(gpio_num_t pin)
{
    gpio_set_direction(pin, GPIO_MODE_INPUT);
    gpio_pullup_en(pin);
}

/* Espera nivel con timeout en µs. Retorna µs transcurridos o -1. */
static int await_level(gpio_num_t pin, int level, int timeout_us)
{
    for (int i = 0; i < timeout_us; i++) {
        if (gpio_get_level(pin) == level) return i;
        esp_rom_delay_us(1);
    }
    return -1;
}

/* ── API pública ─────────────────────────────────────────────────── */

esp_err_t dht_read_data(dht_sensor_type_t sensor_type, gpio_num_t gpio,
                        int16_t *humidity, int16_t *temperature)
{
    uint8_t data[5] = {0};

    /* ── 1. Reposo: asegurar línea HIGH ───────────────────────── */
    pin_release(gpio);
    vTaskDelay(pdMS_TO_TICKS(1));          /* 1 tick = ≥ 10 ms — estabiliza */

    /* ── 2. Señal de inicio: push-pull LOW 2 ms ───────────────── */
    pin_drive_low(gpio);
    esp_rom_delay_us(2000);

    /* ── 3. Soltar línea, breve espera ───────────────────────── */
    pin_release(gpio);
    esp_rom_delay_us(40);

    /* ── 4. Detectar respuesta del sensor (~160 µs) ───────────── */
    /* vTaskSuspendAll: sin context switch pero radio ISR activo */
    vTaskSuspendAll();

    if (await_level(gpio, 0, 500) < 0) {          /* sensor tira LOW 80 µs */
        xTaskResumeAll();
        ESP_LOGW(TAG, "Sin respuesta LOW del sensor");
        return ESP_ERR_TIMEOUT;
    }
    if (await_level(gpio, 1, 200) < 0) {          /* sensor sube HIGH 80 µs */
        xTaskResumeAll();
        ESP_LOGW(TAG, "Timeout HIGH de respuesta");
        return ESP_ERR_TIMEOUT;
    }
    if (await_level(gpio, 0, 200) < 0) {          /* fin del HIGH inicial */
        xTaskResumeAll();
        ESP_LOGW(TAG, "Timeout fin HIGH");
        return ESP_ERR_TIMEOUT;
    }

    xTaskResumeAll();

    /* ── 5. Leer 40 bits con interrupciones desactivadas ─────── */
    /*
     * portDISABLE_INTERRUPTS deshabilita TODAS las IRQs (~5 ms).
     * El radio 802.15.4 del ESP32-C6 tiene buffer HW y reintentos MAC;
     * tolera esta ventana ocasional (cada 5 s).
     * El task WDT (timeout 5 s) no se dispara en 5 ms.
     */
    portDISABLE_INTERRUPTS();

    for (int i = 0; i < 40; i++) {
        /* Inicio del bit: flanco LOW→HIGH */
        if (await_level(gpio, 1, 150) < 0) {
            portENABLE_INTERRUPTS();
            ESP_LOGW(TAG, "Timeout bit %d (HIGH)", i);
            return ESP_ERR_TIMEOUT;
        }
        /* Muestrear a 40 µs:
         *   bit 0 = HIGH ~26 µs → ya es LOW → data = 0
         *   bit 1 = HIGH ~70 µs → sigue HIGH → data = 1  */
        esp_rom_delay_us(40);
        data[i / 8] <<= 1;
        if (gpio_get_level(gpio)) data[i / 8] |= 1;

        /* Esperar fin del pulso HIGH */
        if (await_level(gpio, 0, 200) < 0) {
            portENABLE_INTERRUPTS();
            ESP_LOGW(TAG, "Timeout bit %d (LOW)", i);
            return ESP_ERR_TIMEOUT;
        }
    }

    portENABLE_INTERRUPTS();

    /* ── 6. Checksum ─────────────────────────────────────────── */
    uint8_t csum = (data[0] + data[1] + data[2] + data[3]) & 0xFF;
    if (csum != data[4]) {
        ESP_LOGW(TAG, "Checksum: calc=0x%02x recv=0x%02x", csum, data[4]);
        return ESP_ERR_INVALID_CRC;
    }

    /* ── 7. Decodificar ──────────────────────────────────────── */
    if (sensor_type == DHT_TYPE_DHT11) {
        *humidity    = data[0] * 10;
        *temperature = data[2] * 10;
    } else {
        *humidity    = (int16_t)((data[0] << 8) | data[1]);
        *temperature = (int16_t)(((data[2] & 0x7F) << 8) | data[3]);
        if (data[2] & 0x80) *temperature = -*temperature;
    }

    return ESP_OK;
}

esp_err_t dht_read_float_data(dht_sensor_type_t sensor_type, gpio_num_t gpio,
                              float *humidity, float *temperature)
{
    int16_t ihumidity, itemperature;
    esp_err_t ret = dht_read_data(sensor_type, gpio, &ihumidity, &itemperature);
    if (ret != ESP_OK) return ret;
    *humidity    = ihumidity    * 0.1f;
    *temperature = itemperature * 0.1f;
    return ESP_OK;
}
