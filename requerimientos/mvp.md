# MVP — Siembra Futuro (Entregable 2)

> Alcance acordado el 2026-12-05. Este documento es la referencia para decidir qué entra y qué no. Si algo no aparece aquí como parte del MVP, **no se construye** hasta que el MVP esté terminado.

---

## 1. Qué es el MVP

Un prototipo **funcional de punta a punta** que un evaluador levanta con `docker compose up` desde un clon limpio y en el que un padre o acudiente puede, **sin crear cuenta y sin entregar datos de identidad**, ver en una sola pantalla:

1. Los trámites oficiales que le tocan a su hijo según su edad y sexo registrado (vencidos, actuales y futuros).
2. Los colegios de su municipio ordenados por puntaje Saber 11.
3. Los programas de educación superior de su municipio y si podría aplicar a la política de Gratuidad.
4. Una explicación de la norma con la cita literal de la fuente oficial.

Todo con reglas deterministas; la IA solo explica.

---

## 2. Funcionalidades del MVP

| # | El usuario puede… | RF | Escenarios BDD que deben pasar | Requerimientos |
|---|---|---|---|---|
| F1 | Crear el perfil de un hijo (alias, fecha de nacimiento, sexo registrado, municipio). Se guarda solo en su navegador. Se rechazan fechas futuras o de más de 30 años y municipios inexistentes. | RF-01 | `tramites-normativos.feature` @RF-01 (3) | IMP-02, IMP-07 |
| F2 | Ver la línea de tiempo con los **8 trámites** en `VENCIDO` / `ACTUAL` / `FUTURO`, cada uno con su enlace oficial. | RF-02 | @RF-02 (4) | IMP-03, IMP-07 |
| F3 | Ver los colegios del municipio ordenados por puntaje Saber 11 (hijos de 3 a 17 años), con la fecha de corte de los datos. | RF-03 | `colegios-saber11.feature` @RF-03 (3) | IMP-04, IMP-05 |
| F4 | Ver los programas de educación superior del municipio y filtrarlos por sector, nivel y modalidad (desde los 15 años); si no hay universidad presencial, se destacan las alternativas. | RF-04 | `universidades-becas.feature` @RF-04 (3) | IMP-04, IMP-05 |
| F5 | Evaluar la elegibilidad a Gratuidad (`ELEGIBLE` / `NO_ELEGIBLE` / `REQUIERE_VERIFICACION`) con la cita del Reglamento v8, Art. 11, y ver las líneas informativas de ICETEX y la Distinción Andrés Bello. | RF-05 | @RF-05 (3) | IMP-04 |
| F6 | Pulsar **Explicar** en un trámite o en la evaluación y recibir la cita literal de la norma (modo extractivo); con `GEMINI_API_KEY`, además un resumen en lenguaje claro. Si Gemini falla o tarda, se muestra la cita sola. | RF-06 | @RF-06 (2) | IMP-06 |

**Cobertura de datos del MVP**: datos reales (subconjunto de los datasets oficiales) de **3 municipios**:
- `05001` Medellín
- `11001` Bogotá D.C.
- Un municipio sin programas universitarios presenciales (se elige al preparar el seed, a partir de los datos reales de SNIES).

Las demás búsquedas de municipio muestran el municipio pero indican que no hay datos de colegios/programas en el prototipo.

---

## 3. Requerimientos necesarios para que el MVP funcione

En orden de construcción. Estos son los **únicos** requerimientos de código que bloquean el MVP.

| Orden | Requerimiento | Qué aporta al MVP | Estado |
|---|---|---|---|
| 1 | [IMP-01](03-construccion/IMP-01-kernel-compartido.md) Scaffolding y kernel | Proyecto Next.js + TypeScript, pruebas, lint | ✅ |
| 2 | [OPS-01](05-operacion/OPS-01-docker-compose.md) docker-compose | `docker compose up` con `db`, `migrate`, `app` | 🟡 |
| 3 | [OPS-02](05-operacion/OPS-02-env-example.md) `.env.example` | Configuración validada, modo sin clave | 🟡 |
| 4 | [DIS-01](02-diseno/DIS-01-modelo-datos.md) Modelo de datos | Tablas y migraciones | ✅ |
| 5 | [DIS-02](02-diseno/DIS-02-contratos-api.md) Contratos de API | Esquemas `zod` y OpenAPI | ✅ |
| 6 | [IMP-08](03-construccion/IMP-08-errores-y-logs.md) Errores y logs | `requestId`, `problem+json`, logs sin PII | ✅ |
| 7 | [IMP-02](03-construccion/IMP-02-modulo-perfil-familiar.md) perfil-familiar | F1 (API) | ✅ |
| 8 | [IMP-03](03-construccion/IMP-03-modulo-normativa-tramites.md) normativa-tramites | F2 (API) | ✅ |
| 9 | [IMP-05](03-construccion/IMP-05-modulo-fuentes-publicas.md) fuentes-publicas (solo seed) | Datos de F3 y F4 | ✅ (seed) |
| 10 | [IMP-04](03-construccion/IMP-04-modulo-oferta-educativa.md) oferta-educativa | F3, F4, F5 | ✅ |
| 11 | [IMP-06](03-construccion/IMP-06-modulo-asistente-normativo.md) asistente-normativo | F6 (extractivo obligatorio, Gemini después) | ✅ (extractivo; Gemini sin probar con clave) |
| 12 | [IMP-07](03-construccion/IMP-07-interfaz-usuario.md) Interfaz | Todas las funcionalidades en pantalla | ✅ |

### Pruebas que demuestran que el MVP funciona

| Requerimiento | Qué demuestra |
|---|---|
| [CAL-01](04-calidad/CAL-01-pruebas-unitarias.md) Unitarias | Las reglas de dominio son correctas (≥ 90 % de cobertura en `domain/`) |
| [CAL-02](04-calidad/CAL-02-bdd-cucumber.md) BDD | Los 20 escenarios `@RF-*` pasan: los 18 del E1 sin modificarse y 2 agregados a `@RF-05` con `ddd-to-bdd-impact` |
| [CAL-03](04-calidad/CAL-03-contrato-guardia-determinista.md) Guardia determinista | La IA no puede cambiar un estado |
| [CAL-04](04-calidad/CAL-04-integracion-api.md) Integración | Cada endpoint funciona contra PostgreSQL real |
| [CAL-05](04-calidad/CAL-05-esquema-sin-pii.md) Sin PII | Ni la BD ni los logs guardan datos del hijo |
| [CAL-06](04-calidad/CAL-06-determinismo.md) Determinismo | Misma entrada ⇒ misma salida |

### Requerimientos de la entrega (no bloquean que el MVP funcione, sí la nota)

| Grupo | Requerimientos |
|---|---|
| Control de IA | IA-01, IA-02 (skills), IA-04 (bitácora), IA-05 (revisión humana), IA-06 (AGENTS/CLAUDE.md) |
| Documentación | OPS-03 (README), DIS-03 (eventos), DIS-04 (secuencias), DOC-02 (informe), DOC-03 (limitaciones) |
| Arquitectura pendiente | ARQ-01..04 (se cumplen al construir; se verifican con `lint:arch`), ARQ-06 (columna *Medido*) |

### Después del MVP (solo si sobra tiempo)
CAL-07 (k6, corrida corta), CAL-08 (degradación), CAL-09 (CI), NFR-06, DOC-01, IA-03, ingesta en vivo (IMP-05), servidor MCP (IMP-06).

---

## 4. Fuera del alcance del MVP

- Login, cuentas o perfiles guardados en el servidor.
- Cualquier dato de identidad (NUIP, TI, CC, nombre completo) o de salud.
- Notificaciones, geolocalización, tarifas de trámites, predicciones.
- Trámites distintos de los 8 de `docs/specs/sdd.md`.
- Cobertura de todos los municipios del país.
- Ingesta en vivo desde los portales y servidores MCP.
- Diseño visual elaborado (la UI es funcional, accesible y responsive, sin más).

---

## 5. Definición de terminado del MVP

- [ ] Desde un clon limpio: `cp .env.example .env && docker compose up` → `http://localhost:3000` funciona sin clave de Gemini.
- [ ] `GET /api/v1/ready` responde 200.
- [ ] Las funcionalidades F1–F6 se pueden recorrer en el navegador con los 3 municipios del seed.
- [ ] Con `GEMINI_API_KEY` configurada, F6 muestra un resumen en lenguaje claro; sin ella, la cita literal.
- [ ] `npm test`, `npm run test:integration` y `npm run test:bdd` en verde.
- [ ] `npm run lint`, `npm run typecheck` y `npm run lint:arch` sin errores.
- [ ] Ninguna tabla ni log contiene datos del hijo (CAL-05).

---

## 6. Guion de demostración (≈ 5 minutos)

1. `docker compose up` y abrir `http://localhost:3000`.
2. Crear "Hijo A": varón de 18 años en Medellín → ver cédula y situación militar `ACTUAL`; colegios ocultos; programas y Gratuidad visibles.
3. Crear "Hija B": mujer de 18 años → la situación militar no aparece.
4. Crear "Bebé C": 27 días → Registro civil `ACTUAL`; cambiar la fecha a 32 días → `VENCIDO`.
5. "Hijo D" de 10 años en Bogotá → colegios ordenados por Saber 11.
6. Gratuidad: institución oficial + Sisbén → `ELEGIBLE`; privada → `NO_ELEGIBLE`; sin Sisbén → `REQUIERE_VERIFICACION`.
7. Pulsar **Explicar** con y sin `GEMINI_API_KEY`.
8. Mostrar los logs (`docker compose logs app`): hay `requestId`, no hay fechas de nacimiento.

---

## 7. Riesgos del MVP

| Riesgo | Mitigación |
|---|---|
| Los datasets oficiales no se descargan o cambian de formato | Se fija el seed en CSV versionado con su fecha de corte; se documenta el origen |
| Textos normativos no disponibles para el índice RAG | Solo se indexa texto descargado de fuentes oficiales; lo que falte queda como enlace oficial sin cita |
| Cuota de Gemini agotada | El modo extractivo responde siempre |
| Primeras construcciones de Docker lentas en Windows | Imagen multi-stage con caché de dependencias |
