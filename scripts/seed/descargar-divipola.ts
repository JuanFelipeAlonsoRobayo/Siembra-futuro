/**
 * Descarga el catálogo DIVIPOLA (DANE) desde datos.gov.co y lo guarda en data/seed/municipios.csv.
 * Se ejecuta manualmente (`npm run seed:divipola`); el CSV resultante se versiona en git para que
 * el prototipo funcione sin red (ADR-007). Se omiten latitud y longitud (geolocalización fuera del MVP).
 */
import { writeFileSync } from 'node:fs';
import { stringify } from 'csv-stringify/sync';

const DATASET = 'gdxc-w37w';
const URL_DATASET = `https://www.datos.gov.co/resource/${DATASET}.json?$limit=5000&$order=cod_mpio`;

interface FilaDivipola {
  cod_dpto: string;
  dpto: string;
  cod_mpio: string;
  nom_mpio: string;
}

async function main() {
  const respuesta = await fetch(URL_DATASET, { signal: AbortSignal.timeout(30_000) });
  if (!respuesta.ok) throw new Error(`datos.gov.co respondió ${respuesta.status}`);
  const filas = (await respuesta.json()) as FilaDivipola[];

  const registros = filas.map((f) => {
    // ACL (ADR-002): normalización a 5 dígitos con cero inicial.
    const codigoDane = f.cod_mpio.trim().padStart(5, '0');
    const codigoDepartamento = f.cod_dpto.trim().padStart(2, '0');
    if (!/^\d{5}$/.test(codigoDane) || codigoDane.slice(0, 2) !== codigoDepartamento) {
      throw new Error(`Fila DIVIPOLA inconsistente: ${JSON.stringify(f)}`);
    }
    return [codigoDane, f.nom_mpio.trim(), codigoDepartamento, f.dpto.trim()];
  });

  const csv = stringify(registros, {
    header: true,
    columns: ['codigo_dane', 'nombre', 'codigo_departamento', 'departamento'],
  });
  writeFileSync('data/seed/municipios.csv', csv, 'utf8');
  console.warn(
    `DIVIPOLA ${DATASET}: ${registros.length} municipios escritos en data/seed/municipios.csv`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
