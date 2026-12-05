// CAL-02: los escenarios Gherkin del E1 (docs/specs/features) se ejecutan sin modificarse.
// Las pasos llaman a los route handlers y casos de uso públicos contra PostgreSQL real
// (`docker compose up -d db`), igual que las pruebas de integración.
process.env.DATABASE_URL ??= 'postgres://siembra:siembra@localhost:54329/siembra';
process.env.LOG_LEVEL ??= 'silent';

const configuracion = {
  paths: ['docs/specs/features/**/*.feature'],
  import: ['tests/bdd/**/*.ts'],
  // NFR-01..NFR-04 (latencia, throughput, disponibilidad, circuit breaker) se verifican con las
  // pruebas de carga y degradación de CAL-07 y CAL-08, no con pasos funcionales.
  tags: 'not @NFR-01 and not @NFR-02 and not @NFR-03 and not @NFR-04',
  format: ['progress', 'summary'],
  strict: true,
};

export default configuracion;
