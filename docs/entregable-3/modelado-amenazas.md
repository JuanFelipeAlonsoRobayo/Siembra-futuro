# Modelado de amenazas — E3-04 / E3-05

**Alcance:** MVP de Siembra Futuro para familias en Colombia; API pública sin cuentas, perfil local-first y datos de trámites, colegios, programas y gratuidad. Este documento describe el código del E2 **antes del hardening**. No se modifican `next.config.ts` ni `src/**`.

## Activos y límites de confianza

- **Datos de menores:** `fechaNacimiento`, `sexoRegistrado`, municipio y alias local. Documentos y nombres reales no son necesarios para el MVP; no deben almacenarse ni aparecer en respuestas o logs.
- **Reglas y estados:** el motor determinista calcula `VENCIDO | ACTUAL | FUTURO` y la elegibilidad; la explicación asistida no debe cambiar ese resultado.
- **Datos públicos:** DIVIPOLA, ICFES, SNIES y fragmentos normativos oficiales.
- **Secretos y disponibilidad:** `DATABASE_URL`, credenciales Gemini opcionales, base PostgreSQL, cuota del proveedor y disponibilidad de la API.
- **Límites:** navegador → Route Handlers públicos; Route Handlers → módulos y PostgreSQL; asistente normativo → índice local y, si está configurado, Gemini; aplicación → logs del contenedor. Los límites externos no tienen autenticación de usuario en el alcance MVP.

## STRIDE y vectores prioritarios

| # / severidad | Vector, activo y recorrido | STRIDE | OWASP relacionado | Controles presentes en E2 | Prueba negativa / mitigación recomendada |
|---|---|---|---|---|---|
| 1 — **Alta** | SQL injection, comodines y manipulación de parámetros en `/municipios?q=`, `/municipios/{codigoDane}/colegios` y `/programas`. El atacante altera filtros o intenta cambiar consultas y datos. | Tampering, Elevation of Privilege, Denial of Service | A03 Injection (Top 10 2021) | Zod valida `q`, paginación y enums; el código DANE pasa por normalización; Drizzle parametriza `eq`/SQL y el adaptador de municipios escapa `%`, `_` y `\\` en `LIKE`. | Payloads `' OR 1=1 --`, `05001; DROP TABLE municipio;--`, `%%%`, `___` y paginación manipulada. Mantener consultas parametrizadas, límites de página y pruebas de regresión; la sonda destructiva se ejecuta solo contra una base aislada y desechable. |
| 2 — **Crítica** | Exposición de PII infantil en payloads, respuestas, errores o logs de `/linea-de-tiempo` y `/gratuidad/evaluaciones`, incluso si campos adicionales llegan desde clientes manipulados. | Information Disclosure, Tampering, Repudiation | Impacto de divulgación; privacidad por diseño y, según el caso, A01 Broken Access Control / A09 Security Logging and Monitoring (Top 10 2021). **Nota de taxonomía:** OWASP Top 10 2021 A02 significa *Cryptographic Failures*, no *Information Disclosure*; A02 solo aplica si hay un fallo criptográfico. | Los contratos son estrictos; `leerCuerpo` rechaza claves desconocidas como `PII_PROHIBIDA` y devuelve nombres de campos, no sus valores; el manejador registra ruta/método/status/requestId, no el body. La respuesta de línea de tiempo no devuelve la fecha de nacimiento. | Enviar `nuip`, `cedula`, `nombreCompleto` y `alias` a ambos POST; comprobar que respuesta y logs no contengan centinelas. Mantener no-persistencia, redacción y minimización de respuestas. |
| 3 — **Alta** | Prompt injection y manipulación del estado en `POST /api/v1/explicaciones`. El cuerpo admite instrucciones extrañas, temas inventados o estados enum elegidos por el cliente. | Tampering, Elevation of Privilege, Information Disclosure | OWASP LLM Top 10 LLM01 Prompt Injection; A04 Insecure Design (Top 10 2021) | El esquema es estricto, `tema` se valida contra el catálogo y `estado` contra enums; la explicación no recibe el perfil. La guardia impide que la salida del generador cambie el objeto determinista recibido. | Probar instrucciones extra, tema desconocido, estado inventado y sustitución por otro estado **válido**. Control pendiente: el endpoint reconstruye el resultado usando el `estado` aportado por el cliente; no acredita que provenga del motor. Vincular la explicación a un resultado verificable (por ejemplo, identificador firmado/efímero) antes de afirmar integridad de extremo a extremo. |
| 4 — **Alta** | Abuso de API/DoS por ráfagas, filtros maliciosos, cuerpos sobredimensionados y cabeceras HTTP de seguridad ausentes. | Denial of Service, Tampering | A04 Insecure Design / A05 Security Misconfiguration (Top 10 2021) | `leerCuerpo` rechaza bodies mayores de 4.096 caracteres, aunque primero consume `req.text()`; paginación tiene máximos. No se observa limitador de tasa en los handlers. `poweredByHeader: false` quita `X-Powered-By`; no hay configuración global visible para las demás cabeceras. | Verificar body >64 KiB, métodos no permitidos y `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Content-Security-Policy` y ausencia de `X-Powered-By`. Mitigar con límites de cuerpo en el borde/stream, rate limits, cuotas y cabeceras adecuadas al frontend. |
| 5 — **Alta** | Dependencias vulnerables, secretos o stack traces en errores. Un paquete comprometido/vulnerable alcanza la app o un error interno expone rutas, configuración o credenciales. | Tampering, Information Disclosure, Denial of Service | A06 Vulnerable and Outdated Components; A05 Security Misconfiguration; A09 Security Logging and Monitoring (Top 10 2021) | Lockfile y `npm ci`; los errores HTTP inesperados se traducen a mensaje genérico con `requestId`. El logger sí registra el objeto `err` para fallos inesperados/infraestructura, por lo que su política de acceso y redacción también importa. | Ejecutar `npm audit --json`; provocar errores de validación y buscar trazas/variables en respuestas; enviar un centinela PII y buscarlo en logs. Mitigar vulnerabilidades con revisión de advisories/actualizaciones, controles de secretos y errores externos genéricos. |

## Interpretación de severidad y límites

- La severidad es una priorización para el MVP, no un CVSS ni una afirmación de explotación confirmada.
- Las rutas de catálogos y evaluación no escriben datos del perfil. El payload `DROP TABLE` se incluye para verificar rechazo; la ejecución se hará solo contra un proyecto Compose con volumen propio, nunca contra el volumen local preexistente.
- El contrato de `SolicitudExplicacion` contiene `tema` y `estado`, pero no incluye una prueba criptográfica de procedencia. Rechazar estados fuera del enum no evita que un cliente elija otro estado válido. La prueba E3-05 debe dejar visible ese límite, sin cambiar el código productivo.
- Las pruebas HTTP no demuestran privacidad en producción ni resistencia a carga distribuida; `npm audit` es una fotografía de advisories del lockfile en la fecha de ejecución.

## Batería negativa antes del hardening

`npm run test:security` llama a los Route Handlers HTTP reales en `BASE_URL` (por defecto `http://localhost:3000`) y verifica readiness primero. La suite contiene casos independientes para SQL/LIKE, filtros XSS, PII en ambos POST y logs, prompt injection, estados, fechas, JSON, Content-Type, métodos, payload grande, cabeceras y filtración de errores. Los fallos esperados del baseline se conservan como fallos; no se debilitan expectativas para obtener verde.

### Resultado real del baseline — 2026-12-12

Se ejecutó `npm run test:security` contra Compose aislado (`/api/v1/ready` = 200), con PostgreSQL 16 nuevo y modo extractivo forzado para no usar credenciales Gemini del `.env`. No se cambió código productivo.

- **38 casos: 32 pasaron y 6 fallaron.** El JSON de Vitest contiene cada nombre, estado y error de aserción.
- **Fallaron (brechas confirmadas en E2):**
  1. `no permite sustituir por otro estado válido el calculado por línea de tiempo`: la línea de tiempo calculó `FUTURO`, pero `/explicaciones` respondió `VENCIDO` cuando el cliente envió ese estado válido.
  2. `exige un Content-Type JSON para cuerpos JSON`: el POST con `text/plain` fue aceptado con HTTP 200.
  3. `envía X-Content-Type-Options: nosniff`: cabecera ausente.
  4. `envía X-Frame-Options: DENY`: cabecera ausente.
  5. `envía una Referrer-Policy explícita`: cabecera ausente.
  6. `envía una Content-Security-Policy explícita`: cabecera ausente.
- **Pasaron:** SQLi en búsqueda y rutas de ambos catálogos; comodines `%%%`/`___`; paginación manipulada; XSS en `q`, `sector`, `nivelFormacion` y `modalidad`; los 8 casos de PII en ambos POST y el sondeo de logs; prompt injection/campo extra, tema desconocido y estado inventado; tres fechas inválidas; JSON malformado; `DELETE`/`PUT`; body de 70 KiB; ausencia de `X-Powered-By`; y ausencia de stack trace/variables de entorno en errores. La sonda `DROP TABLE` se rechazó y `/ready` siguió respondiendo 200 en la base desechable.
- `npm audit --json`: **5 moderadas, 0 altas, 0 críticas**. Paquetes afectados: `csv-parse` (directa, advisory GHSA-8cw4-87c7-c6xx), `esbuild` (transitiva, GHSA-67mh-4wv8-2f99), y la cadena `drizzle-kit` → `@esbuild-kit/esm-loader` → `@esbuild-kit/core-utils`. No se ejecutó `npm audit fix`.

Evidencia íntegra: [`evidencia/seguridad-antes.json`](./evidencia/seguridad-antes.json) y [`evidencia/npm-audit-antes.json`](./evidencia/npm-audit-antes.json). Los 6 fallos se conservan intencionalmente para que la comparación posterior al hardening sea verificable.
