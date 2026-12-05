import { and, asc, desc, eq, max } from 'drizzle-orm';
import { colegioSaber11, datasetSnapshot, programaSuperior } from '@/db/schema';
import type { BaseDatos } from '@/shared/infrastructure/db';
import type { CatalogoEducativo, DatosConFuente } from '../application/puertos';
import type { ColegioSaber11, FuenteDatos, ProgramaSuperior } from '../domain/tipos';

/** Adaptador PostgreSQL del catálogo educativo (índices de NFR-02 en DIS-01). */
export class CatalogoEducativoDrizzle implements CatalogoEducativo {
  constructor(private readonly db: BaseDatos) {}

  private async fuente(snapshotId: number | null): Promise<FuenteDatos | null> {
    if (snapshotId === null) return null;
    const [fila] = await this.db
      .select({
        nombre: datasetSnapshot.fuente,
        datasetId: datasetSnapshot.datasetId,
        fechaCorte: datasetSnapshot.fechaCorte,
      })
      .from(datasetSnapshot)
      .where(eq(datasetSnapshot.id, snapshotId))
      .limit(1);
    return fila ?? null;
  }

  async colegiosDelMunicipio(codigoDane: string): Promise<DatosConFuente<ColegioSaber11>> {
    const [reciente] = await this.db
      .select({ periodo: max(colegioSaber11.periodoIcfes) })
      .from(colegioSaber11)
      .where(eq(colegioSaber11.codigoDaneMunicipio, codigoDane));
    if (!reciente?.periodo) return { items: [], fuente: null };
    const filas = await this.db
      .select({
        codigoDaneSede: colegioSaber11.codigoDaneSede,
        nombre: colegioSaber11.nombre,
        sector: colegioSaber11.sector,
        puntajeGlobal: colegioSaber11.puntajeGlobal,
        periodoIcfes: colegioSaber11.periodoIcfes,
        numeroEvaluados: colegioSaber11.numeroEvaluados,
        snapshotId: colegioSaber11.datasetSnapshotId,
      })
      .from(colegioSaber11)
      .where(
        and(
          eq(colegioSaber11.codigoDaneMunicipio, codigoDane),
          eq(colegioSaber11.periodoIcfes, reciente.periodo),
        ),
      )
      .orderBy(desc(colegioSaber11.puntajeGlobal), asc(colegioSaber11.codigoDaneSede));
    return {
      items: filas.map(({ snapshotId, ...colegio }) => colegio),
      fuente: await this.fuente(filas[0]?.snapshotId ?? null),
    };
  }

  async programasDelMunicipio(codigoDane: string): Promise<DatosConFuente<ProgramaSuperior>> {
    const filas = await this.db
      .select({
        codigoSnies: programaSuperior.codigoSnies,
        institucion: programaSuperior.institucion,
        nombrePrograma: programaSuperior.nombrePrograma,
        nivelFormacion: programaSuperior.nivelFormacion,
        modalidad: programaSuperior.modalidad,
        sector: programaSuperior.sector,
        snapshotId: programaSuperior.datasetSnapshotId,
      })
      .from(programaSuperior)
      .where(eq(programaSuperior.codigoDaneMunicipio, codigoDane));
    return {
      items: filas.map(({ snapshotId, ...programa }) => programa),
      fuente: await this.fuente(filas[0]?.snapshotId ?? null),
    };
  }
}
