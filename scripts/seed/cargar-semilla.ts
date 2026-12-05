/**
 * Carga los datos semilla versionados en PostgreSQL (ADR-007, IMP-05). Idempotente: se puede
 * ejecutar varias veces. Lo ejecuta el servicio `migrate` de docker-compose (`npm run db:setup`).
 *
 * Cada archivo cargado queda registrado en `dataset_snapshot` (fuente, fecha de corte, hash); si el
 * mismo archivo ya se cargó (mismo hash), se reutiliza su snapshot.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parse } from 'csv-parse/sync';
import { and, eq, sql } from 'drizzle-orm';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { CATALOGO_TRAMITES, VERSION_CATALOGO_TRAMITES } from '@/modules/normativa-tramites';
import * as schema from '@/db/schema';

type Transaccion = Parameters<Parameters<NodePgDatabase<typeof schema>['transaction']>[0]>[0];

interface Fuente {
  fuente: string;
  datasetId: string;
  fechaCorte: string;
}

const FUENTE_DIVIPOLA: Fuente = {
  fuente: 'DANE DIVIPOLA (datos.gov.co)',
  datasetId: 'gdxc-w37w',
  fechaCorte: '2026-12-05',
};

interface MetadatosOferta {
  colegios: Fuente & { periodo: string };
  programas: Fuente & { periodo: string };
}

const LOTE = 500;

function leerCsv(ruta: string) {
  const contenido = readFileSync(ruta, 'utf8');
  const filas = parse(contenido, { columns: true, skip_empty_lines: true }) as Record<
    string,
    string
  >[];
  return { filas, hash: createHash('sha256').update(contenido).digest('hex') };
}

/** Devuelve el id del snapshot del archivo; lo crea si ese contenido no se había cargado. */
async function registrarSnapshot(tx: Transaccion, fuente: Fuente, hash: string, filas: number) {
  const [existente] = await tx
    .select({ id: schema.datasetSnapshot.id })
    .from(schema.datasetSnapshot)
    .where(
      and(
        eq(schema.datasetSnapshot.datasetId, fuente.datasetId),
        eq(schema.datasetSnapshot.hashSha256, hash),
      ),
    )
    .limit(1);
  if (existente) return existente.id;
  const [nuevo] = await tx
    .insert(schema.datasetSnapshot)
    .values({ ...fuente, hashSha256: hash, filas, estado: 'COMPLETO' })
    .returning({ id: schema.datasetSnapshot.id });
  return nuevo!.id;
}

async function insertarPorLotes<T>(filas: T[], insertar: (lote: T[]) => Promise<unknown>) {
  for (let i = 0; i < filas.length; i += LOTE) await insertar(filas.slice(i, i + LOTE));
}

async function cargarMunicipios(tx: Transaccion) {
  const { filas, hash } = leerCsv('data/seed/municipios.csv');
  await insertarPorLotes(filas, (lote) =>
    tx
      .insert(schema.municipio)
      .values(
        lote.map((f) => ({
          codigoDane: f.codigo_dane!,
          nombre: f.nombre!,
          codigoDepartamento: f.codigo_departamento!,
          departamento: f.departamento!,
        })),
      )
      .onConflictDoUpdate({
        target: schema.municipio.codigoDane,
        set: {
          nombre: sql`excluded.nombre`,
          codigoDepartamento: sql`excluded.codigo_departamento`,
          departamento: sql`excluded.departamento`,
        },
      }),
  );
  await registrarSnapshot(tx, FUENTE_DIVIPOLA, hash, filas.length);
  return filas.length;
}

async function cargarReglasTramite(tx: Transaccion) {
  await tx.delete(schema.reglaTramite);
  await tx.insert(schema.reglaTramite).values(
    CATALOGO_TRAMITES.map((r) => ({
      codigo: r.codigo,
      orden: r.orden,
      nombre: r.nombre,
      entidad: r.entidad,
      rangoMin: r.rangoEdad.minValor,
      rangoMax: r.rangoEdad.maxValor,
      unidad: r.rangoEdad.unidad,
      aplicaASexo: r.aplicaASexo,
      norma: r.referenciaNormativa.norma,
      urlOficial: r.referenciaNormativa.urlOficial,
      versionCatalogo: VERSION_CATALOGO_TRAMITES,
      fechaVerificacion: r.referenciaNormativa.fechaVerificacion,
    })),
  );
}

async function cargarColegios(tx: Transaccion, fuente: MetadatosOferta['colegios']) {
  const { filas, hash } = leerCsv('data/seed/colegios_saber11.csv');
  const snapshotId = await registrarSnapshot(tx, fuente, hash, filas.length);
  await tx.delete(schema.colegioSaber11);
  await insertarPorLotes(filas, (lote) =>
    tx.insert(schema.colegioSaber11).values(
      lote.map((f) => ({
        codigoDaneSede: f.codigo_dane_sede!,
        periodoIcfes: f.periodo_icfes!,
        codigoDaneMunicipio: f.codigo_dane_municipio!,
        nombre: f.nombre!,
        sector: f.sector as 'OFICIAL' | 'PRIVADO',
        puntajeGlobal: Number(f.puntaje_global),
        numeroEvaluados: Number(f.numero_evaluados),
        fuente: `${fuente.fuente} ${fuente.datasetId}`,
        datasetSnapshotId: snapshotId,
      })),
    ),
  );
  return filas.length;
}

async function cargarProgramas(tx: Transaccion, fuente: MetadatosOferta['programas']) {
  const { filas, hash } = leerCsv('data/seed/programas_superior.csv');
  const snapshotId = await registrarSnapshot(tx, fuente, hash, filas.length);
  await tx.delete(schema.programaSuperior);
  await insertarPorLotes(filas, (lote) =>
    tx.insert(schema.programaSuperior).values(
      lote.map((f) => ({
        codigoSnies: f.codigo_snies!,
        codigoDaneMunicipio: f.codigo_dane_municipio!,
        institucion: f.institucion!,
        nombrePrograma: f.nombre_programa!,
        nivelFormacion: f.nivel_formacion as 'TECNICO' | 'TECNOLOGICO' | 'UNIVERSITARIO',
        modalidad: f.modalidad as 'PRESENCIAL' | 'VIRTUAL' | 'DISTANCIA',
        sector: f.sector as 'OFICIAL' | 'PRIVADO',
        fuente: `${fuente.fuente} ${fuente.datasetId}`,
        datasetSnapshotId: snapshotId,
      })),
    ),
  );
  return filas.length;
}

export async function cargarSemilla(url: string): Promise<void> {
  const pool = new Pool({ connectionString: url });
  const db = drizzle({ client: pool, schema });
  const metadatos = JSON.parse(
    readFileSync('data/seed/oferta-metadatos.json', 'utf8'),
  ) as MetadatosOferta;
  try {
    const conteos = await db.transaction(async (tx) => {
      const municipios = await cargarMunicipios(tx);
      await cargarReglasTramite(tx);
      const colegios = await cargarColegios(tx, metadatos.colegios);
      const programas = await cargarProgramas(tx, metadatos.programas);
      return { municipios, colegios, programas };
    });
    console.warn(
      `Semilla cargada: ${conteos.municipios} municipios, ${CATALOGO_TRAMITES.length} reglas de trámite (${VERSION_CATALOGO_TRAMITES}), ` +
        `${conteos.colegios} colegios, ${conteos.programas} programas.`,
    );
  } finally {
    await pool.end();
  }
}

// Ejecución directa (`npm run db:seed`); al importarlo desde las pruebas no se ejecuta.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const url = process.env.DATABASE_URL ?? 'postgres://siembra:siembra@localhost:54329/siembra';
  cargarSemilla(url).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
