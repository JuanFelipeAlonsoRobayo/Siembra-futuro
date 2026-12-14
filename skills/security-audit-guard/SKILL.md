---
name: security-audit-guard
description: Audita la seguridad de Siembra Futuro contra docs/entregable-3/modelado-amenazas.md (STRIDE / OWASP Top 10) - secretos, inyección, entradas sin validar, PII de menores en logs, cabeceras, puertos, dependencias y guardia RF-06 - y entrega un reporte PASS/FAIL con evidencia ejecutada, sin corregir sin confirmación.
---

# Skill: Guardián de Auditoría de Seguridad (`security-audit-guard`)

## Propósito
Comprobar que los controles del modelado de amenazas **existen en el código, se ejecutan y tienen una prueba que falla si se quitan**. Un control que solo está escrito en un documento cuenta como ausente.

Esta skill es de **seguridad**. No repite lo que ya hacen otras: las capas las audita `layer-boundary-guard`; los contratos, `api-contract-sync`; la honestidad de las pruebas, `test-quality-eval`.

## Cuándo usarla
Antes de integrar cambios en `src/app/api/**`, `src/shared/infrastructure/**`, `next.config.ts`, `docker-compose.yml`, `Dockerfile` o `package*.json`, y antes de publicar una versión.

## Entradas requeridas
1. `docs/entregable-3/modelado-amenazas.md` (vectores y controles declarados).
2. `src/**`, `next.config.ts`, `docker-compose.yml`, `Dockerfile`, `.env.example`.
3. `tests/security/seguridad.test.ts` y `tests/unit/infrastructure/`.
4. Las fichas de seguridad de `evals/golden-dataset.json`: describen defectos conocidos que pueden seguir abiertos en `src/`.

## Procedimiento paso a paso
1. **Búsqueda estática.** Cada comando debe devolver cero líneas; si no, se revisa cada una y se justifica o se reporta.
   ```bash
   # Secretos versionados (solo puede aparecer .env.example)
   git ls-files | grep -E '(^|/)\.env|\.pem$|\.key$' | grep -v '\.env\.example$'
   git grep -nE 'AIza[0-9A-Za-z_-]{35}|^-----BEGIN [A-Z ]*PRIVATE KEY'
   # SQL sin parametrizar y HTML sin escapar
   git grep -nE 'sql\.raw|dangerouslySetInnerHTML' -- src
   # Cuerpos leídos sin pasar por leerCuerpo (límite, Content-Type y rechazo de PII)
   git grep -nE 'req\.(json|text|formData)\(' -- src
   # Registro de la solicitud o del perfil
   git grep -nE 'logger\.(debug|info|warn|error)\(.*(cuerpo|texto|perfil|solicitud|criterios)' -- src
   ```
2. **App levantada en un proyecto de Compose aislado.** Nunca contra el volumen de trabajo: la suite envía `DROP TABLE`.
   ```bash
   APP_HOST_PORT=3410 DB_HOST_PORT=54331 docker compose -p sf-e3-security up -d --build --wait
   BASE_URL=http://localhost:3410 npm run test:security
   npm audit
   docker compose -p sf-e3-security ps
   ```
   `SECURITY_COMPOSE_PROJECT` debe ser el mismo proyecto de `-p` (por defecto, `sf-e3-security`).
3. **Checklist manual** (abajo).
4. **Contraste con el modelado.** Por cada vector: control → archivo:línea → prueba que lo cubre. Si falta alguno de los tres, es un hallazgo.
5. **Reporte.** Proponer la corrección mínima y esperar confirmación.

## Checklist obligatorio
1. **Entradas.** Todo `POST` usa `leerCuerpo`; el límite se mide en bytes y deja de leer al superarlo. Todo parámetro de ruta o consulta pasa por zod o por un VO del dominio.
2. **Guardia `RF-06`.** Ningún endpoint acepta un `estado` del cliente; el servidor lo recalcula. A Gemini solo llegan tema, estado y texto normativo.
3. **PII (Ley 1581 de 2012).** La redacción del logger cubre la **profundidad real** de los objetos del contrato (hoy `contexto.perfil`). Los errores informan nombres de campo, nunca valores.
4. **Errores.** Un 500 no revela mensaje, ruta ni traza.
5. **Superficie expuesta.** PostgreSQL solo se publica en `127.0.0.1`; el contenedor de la app no corre como root; `X-Powered-By` desactivado.
6. **Cabeceras.** Se verifica el **valor**, no la presencia: una CSP `default-src *` existe y no protege.
7. **Dependencias.** Toda vulnerabilidad alta o crítica es bloqueante. Una moderada sin corrección compatible se documenta con su alcance (producción o desarrollo). No usar `npm audit fix --force`.

## Severidad
| Nivel | Criterio | Efecto |
|---|---|---|
| **BLOQUEANTE** | Fuga de PII o secretos, inyección, estado alterable, dependencia alta o crítica | `FAIL` |
| **ALTO** | Control declarado que no existe o que ninguna prueba protege | `FAIL` |
| **OBSERVACIÓN** | Endurecimiento recomendable o riesgo aceptado y documentado | No bloquea |

## Formato del reporte
1. **Resumen:** comandos ejecutados, totales y estado global `PASS` / `FAIL` / `NO_VERIFICADO`.
2. **Hallazgos:** `severidad | OWASP / STRIDE | archivo:línea | evidencia | corrección mínima | prueba que lo impediría`.
3. **Vectores:** `vector | control | archivo:línea | prueba | estado`.
4. **Riesgos aceptados** y quién los aceptó.

Los defectos que introdujo la IA se registran en `skills/revision-humana.md`.

## Prueba de validación de la skill
En una copia del proyecto, nunca en la rama de entrega, debe detectar:
1. `logger.info({ solicitud }, 'x')` en un Route Handler.
2. `await req.json()` en lugar de `leerCuerpo`.
3. `sql.raw(...)` con un parámetro del usuario.

## Reglas anti-alucinación
- No inventar CVE, avisos, severidades ni porcentajes: solo lo que imprime `npm audit` o una prueba ejecutada.
- Si la app no está levantada, la parte dinámica queda `NO_VERIFICADO`, nunca `PASS`.
- No afirmar cumplimiento legal de la Ley 1581: la skill verifica controles técnicos.
- No imprimir valores de `.env` ni secretos encontrados; solo archivo y línea.
