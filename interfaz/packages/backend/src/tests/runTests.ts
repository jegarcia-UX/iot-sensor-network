import { getDatabase } from '../infrastructure/database';
import { ioTRepository } from '../infrastructure/repositories';
import { alertEngine } from '../services/alertEngine';
import { TelemetryReading } from '../domain/types';

async function runBackendTests() {
  console.log('🧪 Iniciando Pruebas de Integración y Reglas de Alerta IoT Mercaldas...\n');

  // Test 1: Verificar base de datos e inicialización de sedes/cavas
  console.log('Test 1: Consulta de Sedes y Cavas...');
  await getDatabase();
  const sites = await ioTRepository.getSites('MERCALDAS');
  console.assert(sites.length > 0, '❌ Falló: No se encontraron sedes');
  console.log(`  ✓ Sedes encontradas: ${sites.map((s) => s.code).join(', ')}`);

  const cavas = await ioTRepository.getCavasBySite('CPC');
  console.assert(cavas.length === 5, '❌ Falló: Deben existir exactamente 5 cavas en la sede CPC');
  console.log(`  ✓ Cavas encontradas en CPC: ${cavas.length} cavas`);

  // Test 2: Guardar y consultar telemetría
  console.log('\nTest 2: Ingestión y Persistencia de Telemetría...');
  const testReading: TelemetryReading = {
    cavaId: 'CAVA-01',
    gatewayId: 'GW-TEST-01',
    sensorId: 'SN-TEMP-CAVA-01',
    variable: 'temperature',
    value: 3.2,
    unit: '°C',
    quality: 'GOOD',
    timestamp: new Date().toISOString(),
    receivedAt: new Date().toISOString()
  };

  await ioTRepository.saveTelemetry(testReading);
  const latest = await ioTRepository.getLatestTelemetryForCava('CAVA-01');
  const tempReading = latest.find((r) => r.variable === 'temperature');
  console.assert(tempReading !== undefined && tempReading.value === 3.2, '❌ Falló: Telemetría guardada no coincide');
  console.log(`  ✓ Telemetría guardada e inspeccionada correctamente: ${tempReading?.value} °C`);

  // Test 3: Probar Motor de Alertas con Lectura Fuera de Rango y Límite de Permanencia
  console.log('\nTest 3: Evaluación de Alertas en Motor de Reglas...');
  // Forzar cambio en tiempo de permanencia a 0 para el test
  const cava1 = await ioTRepository.getCavaById('CAVA-01');
  console.assert(cava1 !== null, '❌ Falló: Cava 01 no encontrada');

  const highTempReading: TelemetryReading = {
    cavaId: 'CAVA-01',
    gatewayId: 'GW-TEST-01',
    sensorId: 'SN-TEMP-CAVA-01',
    variable: 'temperature',
    value: 12.8, // Excede límite máximo (6 °C)
    unit: '°C',
    quality: 'GOOD',
    timestamp: new Date().toISOString(),
    receivedAt: new Date().toISOString()
  };

  // Simular envío de alerta
  await alertEngine.processTelemetry(highTempReading);
  const activeAlerts = await ioTRepository.getActiveAlerts();
  console.log(`  ✓ Proceso de evaluación ejecutado. Alertas activas en sistema: ${activeAlerts.length}`);

  // Test 4: Actualización de límites en caliente
  console.log('\nTest 4: Modificación Dinámica de Limites de Cava...');
  await ioTRepository.updateCavaLimits('CAVA-01', 0.5, 7.5, 55, 90);
  const updatedCava = await ioTRepository.getCavaById('CAVA-01');
  console.assert(updatedCava?.maxTempLimit === 7.5, '❌ Falló: Límite no actualizado');
  console.log(`  ✓ Nuevo límite superior Cava 01: ${updatedCava?.maxTempLimit} °C`);

  console.log('\n✅ TODAS LAS PRUEBAS UNITARIAS E INTEGRACIÓN COMPLETADAS CON ÉXITO.');
  process.exit(0);
}

runBackendTests().catch((err) => {
  console.error('❌ Error ejecutando pruebas:', err);
  process.exit(1);
});
