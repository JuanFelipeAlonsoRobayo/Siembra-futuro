import { customType, pgEnum } from 'drizzle-orm/pg-core';

/** Enumeraciones compartidas del lenguaje ubicuo (docs/specs/ddd.md). */
export const sectorEnum = pgEnum('sector', ['OFICIAL', 'PRIVADO']);
export const nivelFormacionEnum = pgEnum('nivel_formacion', [
  'TECNICO',
  'TECNOLOGICO',
  'UNIVERSITARIO',
]);
export const modalidadEnum = pgEnum('modalidad', ['PRESENCIAL', 'VIRTUAL', 'DISTANCIA']);
export const unidadEdadEnum = pgEnum('unidad_edad', ['DIAS', 'ANIOS']);
export const aplicaASexoEnum = pgEnum('aplica_a_sexo', ['AMBOS', 'MASCULINO', 'FEMENINO']);
export const estadoSnapshotEnum = pgEnum('estado_snapshot', ['COMPLETO', 'FALLIDO']);

/** `tsvector` de PostgreSQL (búsqueda de texto en español, modo extractivo — ADR-005). */
export const tsvector = customType<{ data: string }>({
  dataType: () => 'tsvector',
});
