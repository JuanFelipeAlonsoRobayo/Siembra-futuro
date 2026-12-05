# Origen de los datos semilla

Datos públicos versionados para que el prototipo funcione sin red (ADR-007, IMP-05). Ningún archivo contiene datos personales: los resultados ICFES se publican agregados por sede.

| Archivo | Fuente | Dataset | Fecha de corte | Transformación (ACL) | Cómo regenerarlo |
|---|---|---|---|---|---|
| `municipios.csv` | DANE — DIVIPOLA, publicado en datos.gov.co | [`gdxc-w37w`](https://www.datos.gov.co/resource/gdxc-w37w.json) | 2026-12-05 | Código municipal a 5 dígitos, código de departamento a 2; se omiten latitud, longitud y tipo de municipio | `npm run seed:divipola` |
| `colegios_saber11.csv` | ICFES — Resultados únicos Saber 11, datos.gov.co | [`kgxf-xxbe`](https://www.datos.gov.co/resource/kgxf-xxbe.json) | 2023-08-23 (última actualización de filas en el portal) | Periodo `20224` (el más reciente del dataset). Solo `estu_estudiante = ESTUDIANTE`. Agregado por `cole_cod_dane_sede`: promedio de `punt_global` (redondeado a 2 decimales) y número de evaluados. `cole_naturaleza` OFICIAL / NO OFICIAL → `OFICIAL` / `PRIVADO`. Se descarta una sede si su naturaleza no es única o el puntaje está fuera de 0–500 (0 descartadas) | `npm run seed:oferta` |
| `programas_superior.csv` | MEN — Matrícula estadística de educación superior, datos.gov.co | [`5wck-szir`](https://www.datos.gov.co/resource/5wck-szir.json) | 2025-10-28 (última actualización de filas); datos del año 2021 | Programas de pregrado (`id_nivel = 1`) con matrícula > 0 en 2021, por municipio de oferta. Códigos SNIES: sector 1/2 → `OFICIAL`/`PRIVADO`; nivel 4/5/6 → `TECNICO`/`TECNOLOGICO`/`UNIVERSITARIO`; metodología 1/2/3 → `PRESENCIAL`/`DISTANCIA`/`VIRTUAL`. Codificación verificada contra `2p93-tnnf`, que publica código y nombre en la misma fila. Se descartan metodologías combinadas sin etiqueta verificada (4, 5, 7, 9) y programas con atributos inconsistentes (1 descartado en 11001) | `npm run seed:oferta` |
| `oferta-metadatos.json` | Metadatos de los dos anteriores (fuente, dataset, periodo, fecha de corte) | — | — | Lo escribe `seed:oferta` y lo lee `db:seed` para registrar `dataset_snapshot` | `npm run seed:oferta` |

**Municipios con datos de colegios y programas** (requerimientos/mvp.md §2): `05001` Medellín (348 sedes, 860 programas), `11001` Bogotá D.C. (1 143 sedes, 1 977 programas) y `95001` San José del Guaviare (20 sedes, 64 programas). San José del Guaviare se eligió con los datos de `5wck-szir` (2021): es capital de departamento, tiene oferta técnica y tecnológica presencial y programas virtuales y a distancia, y **ningún programa universitario presencial**. Los demás municipios muestran un aviso de "sin datos en el prototipo".

**Limitaciones conocidas**
- Los resultados ICFES 2024 (periodo que el sistema considera vigente, `20242`) se publican como archivos del portal del ICFES, no en datos.gov.co; el prototipo usa el dataset histórico `kgxf-xxbe` y lo declara en cada respuesta (`usaRespaldo: true`, fuente y fecha de corte), como pide el escenario 3 de @RF-03.
- El dataset nacional de programas con nivel y metodología más reciente en datos.gov.co es la matrícula 2021. `2p93-tnnf` (el citado en el E1) solo cubre IES de la región Caribe.
- El `fuente` de cada snapshot se acortó a 60 caracteres (columna `varchar(60)`).

El catálogo de los 8 trámites no es un CSV: vive en `src/modules/normativa-tramites/domain/catalogo-tramites.ts` (fuente de verdad del motor) y el seed lo copia a la tabla `regla_tramite`.

## Textos normativos del índice RAG (`data/normativa/`)

Texto plano descargado de dominios oficiales (`npm run rag:descargar`, requiere `pdftotext`) e indexado por artículos con `npm run rag:index` (parte de `db:setup`). `manifiesto.json` guarda la fecha de descarga y el SHA-256 de cada texto.

| Archivo | Norma | URL oficial (HTTP 200 y título verificados el 2026-12-05) | Temas que explica |
|---|---|---|---|
| `decreto-1260-1970.txt` | Decreto Ley 1260 de 1970 (Estatuto del Registro del Estado Civil) | https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=8256 | Registro civil (art. 48), tarjeta de identidad primera vez y renovación (art. 109) |
| `decreto-64-2020.txt` | Decreto 64 de 2020 | https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=105112 | Afiliación del recién nacido (art. 2.1.3.11 del Decreto 780 de 2016, modificado) |
| `ley-1861-2017.txt` | Ley 1861 de 2017 | https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=82973 | Situación militar (art. 11) |
| `gratuidad-v8.txt` | Reglamento Operativo versión 8, Política de Gratuidad en la Matrícula (MinEducación, agosto de 2026) | https://www.mineducacion.gov.co/1780/articles-419531_recurso_8.pdf | Evaluación de Gratuidad (art. 11) |

Sin texto indexado (la explicación muestra solo la `ReferenciaNormativa` oficial con `degradado: true`): esquema PAI, inscripción Saber 11 y cédula por primera vez.
