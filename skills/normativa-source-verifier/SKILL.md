---
name: normativa-source-verifier
description: Verifica que cada regla normativa del motor determinista de Siembra Futuro (catálogo de 8 trámites y criterios de Gratuidad) tenga fuente oficial completa, cita literal en el corpus data/normativa con hash íntegro y valores consistentes con DDD, SDD y los .feature; marca [PENDIENTE_VERIFICACION_OFICIAL] sin corregir reglas.
---

# Skill: Verificador de fuentes normativas (`normativa-source-verifier`)

## Propósito
Detectar la alucinación más peligrosa de este dominio: una edad, un plazo, un criterio o una norma que la IA escribió sin respaldo oficial. La skill traza cada regla del motor determinista hasta su fuente y clasifica qué tan sólida es esa evidencia.

Esta skill es de **dominio normativo / programación** (IA-07). Audita y reporta; nunca modifica reglas ni el corpus.

## Entradas requeridas
1. `src/modules/normativa-tramites/domain/catalogo-tramites.ts` (`CATALOGO_TRAMITES`, `VERSION_CATALOGO_TRAMITES`): `rangoEdad`, `aplicaASexo`, `referenciaNormativa`.
2. `src/modules/oferta-educativa/domain/gratuidad.ts` (`REFERENCIA_GRATUIDAD`, `ARTICULO_GRATUIDAD`, criterios del Art. 11, `LINEAS_INFORMATIVAS`).
3. `data/normativa/*.txt` (corpus descargado) y `data/normativa/manifiesto.json` (`id`, `fechaDescarga`, `hashSha256`).
4. `docs/specs/ddd.md`, `docs/specs/sdd.md` y `docs/specs/features/*.feature` (valores especificados).
5. `skills/revision-humana.md` (hallazgos previos, por ejemplo la verificación de URL del 2026-12-05).

## Procedimiento paso a paso
1. **Integridad del corpus**: recalcular el SHA-256 de cada `data/normativa/<id>.txt` y compararlo con `manifiesto.json`.
   - PowerShell: `Get-FileHash data/normativa/<id>.txt -Algorithm SHA256`
   - Bash: `sha256sum data/normativa/<id>.txt`
   Un hash distinto es hallazgo `CRITICO`: el texto contra el que se citan las reglas fue alterado.
2. **Extraer las reglas**: por cada `ReglaTramite` del catálogo registrar `codigo`, `rangoEdad` (valor y unidad), `aplicaASexo` y `referenciaNormativa`; por Gratuidad, los tres criterios (`IES_PUBLICA`, `SIN_TITULO_PROFESIONAL`, `GRUPO_POBLACIONAL`) con su numeral.
3. **Completitud de la referencia**: `entidad`, `norma`, `urlOficial` (dominio `.gov.co`), `fechaVerificacion` y `metodoVerificacion` presentes y no vacíos.
4. **Cita literal**: si la norma está en el corpus (Decreto 1260/1970, Decreto 64/2020, Ley 1861/2017, Reglamento de Gratuidad v8), buscar el texto que respalda el valor (por ejemplo `ARTÍCULO 109` para 7 y 14 años) y copiar la línea exacta con `archivo:línea`. Búsqueda textual (`grep -n`), no paráfrasis.
5. **Clasificar** cada regla:
   - `VERIFICADO`: cita literal encontrada en el corpus con hash íntegro y valor idéntico.
   - `SOLO_URL`: la norma no está en el corpus; el respaldo es la `urlOficial` con `metodoVerificacion: HTTP_200`.
   - `SOLO_URL_DEBIL`: igual, pero con `metodoVerificacion: INDICE_BUSCADOR` (el sitio bloquea clientes automáticos; la URL salió de un índice).
   - `[PENDIENTE_VERIFICACION_OFICIAL]`: sin referencia completa, sin cita, o la cita no respalda el valor.
6. **Consistencia entre artefactos**: el mismo valor (edad, unidad, sexo, criterio) debe coincidir entre código, `ddd.md`, `sdd.md` y los `.feature`. Cualquier diferencia es hallazgo, aunque el código parezca "más correcto".
7. **Entregar el reporte** con el formato definido.

## Checklist obligatorio
1. Los 8 trámites del catálogo están todos evaluados; ninguno se omite por "obvio".
2. Toda edad o plazo tiene unidad explícita (`DIAS` / `ANIOS`) y coincide con la cita (por ejemplo "siete años" ↔ `minValor: 7, unidad: 'ANIOS'`).
3. `aplicaASexo` distinto de `AMBOS` está respaldado por una cita (Ley 1861 de 2017 para `SITUACION_MILITAR`).
4. Los criterios de Gratuidad citan el numeral del Art. 11 del Reglamento v8 presente en `gratuidad-v8.txt`.
5. Ninguna `urlOficial` fue escrita de memoria: debe constar su verificación (fecha y método) y, si cambió, un registro en `revision-humana.md`.
6. `fechaVerificacion` y `fechaDescarga` no son posteriores a la fecha de la auditoría.
7. Cambiar `VERSION_CATALOGO_TRAMITES` sin cambio de regla, o una regla sin cambiar la versión, se reporta.

## Formato del reporte
1. **Resumen**: fecha, archivos auditados, hashes verificados, totales por clasificación, estado global `PASS` (sin `[PENDIENTE_VERIFICACION_OFICIAL]` ni hash alterado) / `FAIL`.
2. **Tabla de reglas**: `regla | valor en código | norma | cita literal (archivo:línea) | clasificación | discrepancias DDD/SDD/feature`.
3. **Integridad del corpus**: `id | hash manifiesto | hash calculado | coincide`.
4. **Hallazgos**: `regla | archivo:línea | evidencia | acción sugerida` con categoría `ALUCINACION_NORMATIVA` o `PERDIDA_CONTEXTO`.
5. **Siguiente paso**: toda corrección de una regla pasa por `ddd-to-bdd-impact` y `spec-rtm-auditor` con confirmación humana.

## Prueba de validación de la skill
En una copia o rama de prueba, sembrar y confirmar que la skill detecta las tres:
1. Cambiar `TARJETA_IDENTIDAD_RENOVACION` a `minValor: 15, maxValor: 15` → discrepancia con el Art. 109 del Decreto 1260 ("catorce"), con `ddd.md` y con el `.feature`.
2. Agregar una regla con `referenciaNormativa` incompleta (sin `urlOficial`) o con un requisito sin norma → `[PENDIENTE_VERIFICACION_OFICIAL]`.
3. Editar una línea de `data/normativa/gratuidad-v8.txt` → el hash no coincide con `manifiesto.json`.

Registrar el resultado (violaciones sembradas, detección, revisor) en `skills/revision-humana.md`.

## Reglas anti-alucinación
- No inventar normas, artículos, numerales ni URL. Si no hay fuente en el corpus ni URL verificada, la regla queda `[PENDIENTE_VERIFICACION_OFICIAL]`.
- No usar conocimiento previo del modelo como evidencia: solo cuenta el texto de `data/normativa/` o una URL con verificación registrada.
- No parafrasear la cita: copiar la línea literal con `archivo:línea`; si no se encuentra, decirlo.
- No modificar el catálogo, los criterios, el corpus ni el manifiesto; no regenerar hashes para "arreglar" una discrepancia.
- Si no se pudo calcular un hash o leer un archivo, reportar `NO_VERIFICADO` en lugar de asumir `PASS`.
