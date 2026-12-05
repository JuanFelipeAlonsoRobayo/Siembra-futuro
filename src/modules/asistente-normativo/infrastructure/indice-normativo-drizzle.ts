import { and, asc, desc, eq, or, sql } from 'drizzle-orm';
import { documentoNormativo, fragmentoNormativo } from '@/db/schema';
import type { BaseDatos } from '@/shared/infrastructure/db';
import type { FragmentoRecuperado, IndiceNormativo } from '../application/puertos';
import type { FuenteDeTema } from '../domain/corpus';

/**
 * Modo extractivo (ADR-005): búsqueda de texto completo de PostgreSQL (`tsvector`, diccionario
 * `spanish`) restringida al documento oficial del tema. Prioriza el artículo que fundamenta la regla
 * y después el ranking de la consulta; el orden es determinista.
 */
export class IndiceNormativoDrizzle implements IndiceNormativo {
  constructor(private readonly db: BaseDatos) {}

  async recuperar(fuente: FuenteDeTema): Promise<readonly FragmentoRecuperado[]> {
    const consulta = sql`websearch_to_tsquery('spanish', ${fuente.consulta})`;
    const esArticulo = eq(fragmentoNormativo.articulo, fuente.articulo);
    const filas = await this.db
      .select({
        articulo: fragmentoNormativo.articulo,
        texto: fragmentoNormativo.texto,
        orden: fragmentoNormativo.orden,
        titulo: documentoNormativo.titulo,
        norma: documentoNormativo.norma,
        urlOficial: documentoNormativo.urlOficial,
      })
      .from(fragmentoNormativo)
      .innerJoin(documentoNormativo, eq(documentoNormativo.id, fragmentoNormativo.documentoId))
      .where(
        and(
          eq(fragmentoNormativo.documentoId, fuente.documentoId),
          or(esArticulo, sql`${fragmentoNormativo.tsv} @@ ${consulta}`),
        ),
      )
      .orderBy(
        desc(sql`(${esArticulo})`),
        desc(sql`ts_rank(${fragmentoNormativo.tsv}, ${consulta})`),
        asc(fragmentoNormativo.orden),
      )
      .limit(4);
    return filas.map(({ titulo, norma, urlOficial, ...f }) => ({
      ...f,
      documento: { titulo, norma, urlOficial },
    }));
  }
}
