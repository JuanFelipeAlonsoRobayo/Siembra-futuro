import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { obtenerPool } from '@/shared/infrastructure/db';
import { FECHA_REFERENCIA, type Mundo } from '../soporte/mundo';

// ---------- NFR-05: determinismo y cero PII (Ley 1581 de 2012) ----------

Given(
  /^un mismo perfil de Hijo \(FechaNacimiento, SexoRegistrado, Municipio\) y una misma fecha de referencia$/,
  function (this: Mundo) {
    this.perfil = {
      fechaNacimiento: '2008-06-01',
      sexoRegistrado: 'MASCULINO',
      codigoDane: '05001',
      fechaReferencia: FECHA_REFERENCIA,
    };
  },
);

When(
  'se evalúa la LineaDeTiempo {int} veces consecutivas',
  async function (this: Mundo, n: number) {
    this.respuestasRepetidas = [];
    for (let i = 0; i < n; i++) {
      const r = await this.solicitarLineaDeTiempo();
      assert.equal(r.status, 200, r.texto);
      this.respuestasRepetidas.push(r.texto);
    }
  },
);

Then(
  'el {int}% de las respuestas son idénticas byte a byte en reglas y estados',
  function (this: Mundo, porcentaje: number) {
    const [primera] = this.respuestasRepetidas;
    const identicas = this.respuestasRepetidas.filter((r) => r === primera).length;
    assert.equal((identicas / this.respuestasRepetidas.length) * 100, porcentaje);
    assert.equal(this.lineaDeTiempo!.tramites.items.length, 8);
  },
);

/** Mismo criterio que tests/integration/esquema-sin-pii.test.ts (CAL-05). */
const COLUMNA_DE_IDENTIDAD =
  /(nuip|cedula|c[eé]dula|tarjeta_identidad|documento|nombre_completo|nombre_legal|apellido)/i;
// Revisada: llave foránea a documento_normativo (una ley o decreto), no un documento de identidad.
const EXCEPCIONES_REVISADAS = new Set(['fragmento_normativo.documento_id']);

Then(
  'el esquema de persistencia almacena {int} campos de documento de identidad o nombre legal real',
  async function (this: Mundo, esperado: number) {
    const { rows } = await obtenerPool().query<{ tabla: string; columna: string }>(
      "SELECT table_name AS tabla, column_name AS columna FROM information_schema.columns WHERE table_schema = 'public'",
    );
    assert.ok(rows.length > 0);
    const prohibidas = rows
      .map((r) => `${r.tabla}.${r.columna}`)
      .filter(
        (c) => COLUMNA_DE_IDENTIDAD.test(c.split('.')[1] ?? '') && !EXCEPCIONES_REVISADAS.has(c),
      );
    assert.equal(prohibidas.length, esperado, prohibidas.join(', '));
  },
);
