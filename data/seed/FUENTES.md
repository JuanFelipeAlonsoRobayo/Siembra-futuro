# Origen de los datos semilla

Datos públicos versionados para que el prototipo funcione sin red (ADR-007). Ningún archivo contiene datos personales.

| Archivo | Fuente | Dataset | Fecha de corte | Transformación (ACL) | Cómo regenerarlo |
|---|---|---|---|---|---|
| `municipios.csv` | DANE — DIVIPOLA, publicado en datos.gov.co | [`gdxc-w37w`](https://www.datos.gov.co/resource/gdxc-w37w.json) | 2026-12-05 | Código municipal a 5 dígitos, código de departamento a 2; se omiten latitud, longitud y tipo de municipio | `npm run seed:divipola` |

El catálogo de los 8 trámites no es un CSV: vive en `src/modules/normativa-tramites/domain/catalogo-tramites.ts` (fuente de verdad del motor) y el seed lo copia a la tabla `regla_tramite`.
