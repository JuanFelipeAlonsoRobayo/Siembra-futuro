import { asc, eq, sql } from 'drizzle-orm';
import { municipio } from '@/db/schema';
import type { BaseDatos } from '@/shared/infrastructure/db';
import type { CatalogoMunicipios, Municipio } from '../application/puertos';

const columnas = {
  codigoDane: municipio.codigoDane,
  nombre: municipio.nombre,
  departamento: municipio.departamento,
};

/** Adaptador PostgreSQL del catálogo DIVIPOLA. */
export class CatalogoMunicipiosDrizzle implements CatalogoMunicipios {
  constructor(private readonly db: BaseDatos) {}

  async buscarPorCodigo(codigoDane: string): Promise<Municipio | null> {
    const [fila] = await this.db
      .select(columnas)
      .from(municipio)
      .where(eq(municipio.codigoDane, codigoDane))
      .limit(1);
    return fila ?? null;
  }

  async buscarPorNombre(texto: string, limite: number): Promise<readonly Municipio[]> {
    // Búsqueda sin tildes ni mayúsculas: "bogota" encuentra "BOGOTÁ, D.C.".
    // Se escapan los comodines de LIKE para que el texto del usuario se busque literalmente.
    const patron = `%${texto.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    return this.db
      .select(columnas)
      .from(municipio)
      .where(
        sql`translate(lower(${municipio.nombre}), 'áéíóúüñ', 'aeiouun') LIKE translate(lower(${patron}), 'áéíóúüñ', 'aeiouun')`,
      )
      .orderBy(asc(municipio.nombre))
      .limit(limite);
  }
}
