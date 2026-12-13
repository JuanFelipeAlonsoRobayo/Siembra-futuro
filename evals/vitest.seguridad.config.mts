import base from '../vitest.security.config.mts';

/**
 * Mismas pruebas negativas de seguridad, con el reporte en evals/reportes. La configuración base fija
 * su salida en docs/entregable-3/evidencia, que es la evidencia versionada de E3-06.
 */
const config = {
  ...base,
  test: {
    ...base.test,
    reporters: ['default', ['json', { outputFile: 'evals/reportes/seguridad-vitest.json' }]],
  },
};

export default config;
