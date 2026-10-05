/*
 * DHT sensor driver — compatible con espressif/dht del Component Registry
 * Soporta DHT11, DHT22 (AM2301), SI7021
 */
#pragma once

#include <esp_err.h>
#include <driver/gpio.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef enum {
    DHT_TYPE_DHT11  = 0,
    DHT_TYPE_AM2301,   /* DHT21, DHT22, AM2301, AM2302, AM2321 */
    DHT_TYPE_SI7021
} dht_sensor_type_t;

/**
 * Leer temperatura y humedad (enteros x10). Ej: 256 = 25.6 C
 */
esp_err_t dht_read_data(dht_sensor_type_t sensor_type, gpio_num_t gpio,
                        int16_t *humidity, int16_t *temperature);

/**
 * Leer temperatura y humedad como float. Ej: 25.6 C, 65.3 %
 */
esp_err_t dht_read_float_data(dht_sensor_type_t sensor_type, gpio_num_t gpio,
                              float *humidity, float *temperature);

#ifdef __cplusplus
}
#endif
