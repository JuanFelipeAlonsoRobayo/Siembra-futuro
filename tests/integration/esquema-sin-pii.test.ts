import { Pool } from 'pg';
import { afterAll, describe, expect, it } from 'vitest';

/** CAL-05 / NFR-05 / Ley 1581 de 2012: el esquema no guarda ningún dato de personas. */
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const COLUMNA_PROHIBIDA =
  /(nuip|cedula|c[eé]dula|tarjeta_identidad|documento|nombre_completo|apellido|alias|fecha_nacimiento|sexo|historia_clinica|diagnostico|email|correo|telefono|direccion)/i;
/**
 * Excepciones revisadas: columnas cuyo nombre coincide con el patrón pero describen una REGLA,
 * no a una persona. Agregar una excepción exige justificarla aquí.
 */
const EXCEPCIONES_REVISADAS = new Set([
  // Filtro de la regla (AMBOS | MASCULINO | FEMENINO): a quién aplica el trámite, Ley 1861 de 2017.
  'regla_tramite.aplica_a_sexo',
  // Llave foránea a documento_normativo (una ley o decreto), no a un documento de identidad.
  'fragmento_normativo.documento_id',
]);

const TABLA_PROHIBIDA =
  /^(usuario|usuarios|hijo|hijos|perfil|perfiles|persona|personas|padre|padres)$/i;

describe('Esquema sin PII (CAL-05)', () => {
  afterAll(async () => {
    await pool.end();
  });

  it('las tablas del esquema público son solo catálogos públicos', async () => {
    const { rows } = await pool.query<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY 1",
    );
    const tablas = rows.map((r) => r.table_name).filter((t) => !t.startsWith('__drizzle'));
    expect(tablas).toEqual([
      'colegio_saber11',
      'dataset_snapshot',
      'documento_normativo',
      'fragmento_normativo',
      'municipio',
      'programa_superior',
      'regla_tramite',
    ]);
    expect(tablas.filter((t) => TABLA_PROHIBIDA.test(t))).toEqual([]);
  });

  it('ninguna columna tiene nombre de dato personal (0 campos prohibidos)', async () => {
    const { rows } = await pool.query<{ tabla: string; columna: string }>(
      "SELECT table_name AS tabla, column_name AS columna FROM information_schema.columns WHERE table_schema = 'public'",
    );
    const prohibidas = rows.filter(
      (r) =>
        COLUMNA_PROHIBIDA.test(r.columna) && !EXCEPCIONES_REVISADAS.has(`${r.tabla}.${r.columna}`),
    );
    expect(prohibidas).toEqual([]);
    expect(rows.length).toBeGreaterThan(40); // la consulta sí ve el esquema
  });
});
