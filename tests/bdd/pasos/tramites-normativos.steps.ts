import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { RespuestaExplicacion } from '@/contratos/api-v1';
import {
  FUENTES_POR_TEMA,
  GeneradorFake,
  serviciosAsistenteNormativo,
  type GeneradorExplicacion,
} from '@/modules/asistente-normativo';
import { FECHA_REFERENCIA, edadEnAnios, type Mundo } from '../soporte/mundo';

// ---------- RF-01: registro mínimo del Hijo (PerfilFamiliar) ----------

function ingresar(
  mundo: Mundo,
  alias: string,
  fechaNacimiento: string,
  sexoRegistrado: string,
  codigoDane: string,
  fechaReferencia = FECHA_REFERENCIA,
) {
  mundo.alias = alias;
  mundo.perfil = { fechaNacimiento, sexoRegistrado, codigoDane, fechaReferencia };
}

Given(
  'que un padre ingresa un Alias {string}, FechaNacimiento {string}, SexoRegistrado {string} y Municipio con codigoDane {string}',
  function (this: Mundo, alias: string, fecha: string, sexo: string, dane: string) {
    ingresar(this, alias, fecha, sexo, dane);
  },
);

Given(
  'que un padre ingresa un Alias {string}, FechaNacimiento {string}, SexoRegistrado {string} y Municipio con codigoDane {string} en la fecha de referencia {string}',
  function (this: Mundo, alias: string, fecha: string, sexo: string, dane: string, ref: string) {
    ingresar(this, alias, fecha, sexo, dane, ref);
  },
);

When('solicita generar la LineaDeTiempo del Hijo', async function (this: Mundo) {
  await this.solicitarLineaDeTiempo();
});

Then(
  'el sistema normaliza el Municipio a codigoDane {string} de 5 dígitos y opera sin solicitar ni almacenar documento de identidad en servidor',
  async function (this: Mundo, codigoDane: string) {
    assert.equal(this.respuesta?.status, 200, this.respuesta?.texto);
    assert.equal(this.lineaDeTiempo!.perfil.municipio.codigoDane, codigoDane);
    assert.match(codigoDane, /^[0-9]{5}$/);
    // Lo enviado son solo los tres datos normativos y la fecha de referencia: ni alias ni documento.
    assert.deepEqual(Object.keys(JSON.parse(this.enviados[0]!)).sort(), [
      'codigoDane',
      'fechaNacimiento',
      'fechaReferencia',
      'sexoRegistrado',
    ]);
    assert.ok(!this.enviados.some((e) => e.includes(this.alias!)), 'el alias salió del cliente');
    // La respuesta no devuelve los datos del perfil.
    assert.ok(!this.respuesta!.texto.includes(this.perfil.fechaNacimiento));
    // Un documento de identidad se rechaza: el servidor no lo recibe ni lo procesa.
    const conDocumento = await this.solicitarLineaDeTiempo({ nuip: '1023456789' });
    assert.equal(conDocumento.status, 400);
    assert.equal(this.codigosDeError()[0], 'PII_PROHIBIDA');
    assert.ok(!conDocumento.texto.includes('1023456789'));
  },
);

Then('retorna la edad calculada a la fecha de referencia', function (this: Mundo) {
  const { perfil } = this.lineaDeTiempo!;
  assert.equal(perfil.fechaReferencia, this.perfil.fechaReferencia);
  assert.equal(
    perfil.edadAnios,
    edadEnAnios(this.perfil.fechaNacimiento, this.perfil.fechaReferencia),
  );
});

Then(
  'el sistema rechaza el registro con un error de validación indicando fecha futura y código DANE inválido',
  function (this: Mundo) {
    assert.equal(this.respuesta?.status, 400, this.respuesta?.texto);
    const codigos = this.codigosDeError();
    assert.ok(codigos.includes('FECHA_NACIMIENTO_FUTURA'), codigos.join());
    assert.ok(codigos.includes('MUNICIPIO_INEXISTENTE'), codigos.join());
  },
);

Then(
  'el sistema rechaza el registro por superar el límite máximo de 30 años del dominio PerfilFamiliar',
  function (this: Mundo) {
    assert.equal(this.respuesta?.status, 400, this.respuesta?.texto);
    assert.ok(this.codigosDeError().includes('FECHA_NACIMIENTO_FUERA_DE_RANGO'));
  },
);

// ---------- RF-02: LineaDeTiempo (NormativaYTramites) ----------

Given(
  'un Hijo con FechaNacimiento {string} y SexoRegistrado {string} en la fecha de referencia {string}',
  function (this: Mundo, fecha: string, sexo: string, referencia: string) {
    this.perfil = { ...this.perfil, fechaNacimiento: fecha, sexoRegistrado: sexo };
    this.perfil.fechaReferencia = referencia;
  },
);

Given(
  'un Hijo con FechaNacimiento {string} y SexoRegistrado {string}',
  function (this: Mundo, fecha: string, sexo: string) {
    this.perfil = { ...this.perfil, fechaNacimiento: fecha, sexoRegistrado: sexo };
  },
);

When('consulta la LineaDeTiempo en el contexto NormativaYTramites', async function (this: Mundo) {
  await this.lineaDeTiempoValida();
});

When(
  'consulta la LineaDeTiempo en la fecha de referencia {string}',
  async function (this: Mundo, referencia: string) {
    this.perfil.fechaReferencia = referencia;
    await this.lineaDeTiempoValida();
  },
);

function verificarEstado(mundo: Mundo, nombre: string, estado: string) {
  const tramite = mundo.tramitePorNombre(nombre);
  assert.ok(tramite, `"${nombre}" no aparece en la LineaDeTiempo`);
  assert.equal(tramite.estado, estado, `estado de "${nombre}"`);
  return tramite;
}

Then(
  'el TramiteNormativo {string} aparece con EstadoTramite {string} y fuente {string}',
  function (this: Mundo, nombre: string, estado: string, fuente: string) {
    const tramite = verificarEstado(this, nombre, estado);
    assert.ok(
      tramite.referenciaNormativa.norma.includes(fuente),
      tramite.referenciaNormativa.norma,
    );
    assert.match(tramite.referenciaNormativa.urlOficial, /^https:\/\//);
  },
);

Then(
  'el TramiteNormativo {string} aparece con EstadoTramite {string}',
  function (this: Mundo, nombre: string, estado: string) {
    verificarEstado(this, nombre, estado);
  },
);

Then(
  'los trámites {string} y {string} aparecen con EstadoTramite {string}',
  function (this: Mundo, primero: string, segundo: string, estado: string) {
    verificarEstado(this, primero, estado);
    verificarEstado(this, segundo, estado);
  },
);

Then(
  'el TramiteNormativo {string} no aparece como trámite obligatorio',
  function (this: Mundo, nombre: string) {
    assert.equal(this.tramitePorNombre(nombre), undefined);
    // El catálogo completo tiene 8 trámites; para FEMENINO la línea de tiempo muestra 7.
    assert.equal(this.lineaDeTiempo!.tramites.items.length, 7);
  },
);

// ---------- RF-06: ExplicacionNormativa con guardia determinista ----------

function resultadoDelTramite(mundo: Mundo) {
  const t = mundo.tramite!;
  return {
    tema: t.codigo,
    nombreTema: t.nombre,
    estado: t.estado,
    referenciaNormativa: t.referenciaNormativa,
  };
}

Given(
  'el motor determinista clasificó el TramiteNormativo {string} con EstadoTramite {string}',
  async function (this: Mundo, nombre: string, estado: string) {
    await this.lineaDeTiempoValida();
    this.tramite = verificarEstado(this, nombre, estado);
  },
);

When(
  'el padre solicita la ExplicacionNormativa del trámite asistida por RAG y MCP',
  async function (this: Mundo) {
    // Generador configurado (Gemini) si existe; si no, el doble público del módulo. La
    // recuperación usa el índice normativo real en PostgreSQL y la guardia de cita literal.
    const configurado = serviciosAsistenteNormativo();
    const servicio =
      configurado.modo === 'gemini'
        ? configurado
        : serviciosAsistenteNormativo({ generador: new GeneradorFake() });
    this.explicaciones = [await servicio.explicar(resultadoDelTramite(this))];
  },
);

Then(
  'el sistema entrega una ExplicacionNormativa con resumenClaro y citaLiteral de la {string}',
  function (this: Mundo, norma: string) {
    const e = RespuestaExplicacion.parse(this.explicaciones[0]);
    assert.equal(e.degradado, false, e.motivoDegradacion);
    assert.ok(e.resumenClaro && e.resumenClaro.length > 0);
    assert.ok(e.citaLiteral && e.citaLiteral.length >= 20);
    assert.equal(e.documento?.norma, norma);
    assert.equal(e.referenciaNormativa.norma, this.tramite!.referenciaNormativa.norma);
  },
);

Then('el EstadoTramite permanece inmutable en {string}', function (this: Mundo, estado: string) {
  for (const e of this.explicaciones) assert.equal(RespuestaExplicacion.parse(e).estado, estado);
  assert.equal(this.tramite!.estado, estado);
  assert.ok(Object.isFrozen(this.explicaciones[0]), 'la explicación debe ser inmutable');
});

Given(
  'un TramiteNormativo con EstadoTramite {string} calculado por el motor determinista',
  async function (this: Mundo, estado: string) {
    // Hijo de 18 años: tiene trámites ACTUAL con texto normativo indexado (p. ej. Ley 1861).
    this.perfil = { ...this.perfil, fechaNacimiento: '2008-06-01', sexoRegistrado: 'MASCULINO' };
    const linea = await this.lineaDeTiempoValida();
    this.tramite = linea.tramites.items.find(
      (t) => t.estado === estado && t.codigo in FUENTES_POR_TEMA,
    );
    assert.ok(this.tramite, `no hay trámite ${estado} con texto indexado`);
  },
);

/** Generador que solo termina cuando se aborta, como el SDK real al vencer el tiempo. */
const generadorLento: GeneradorExplicacion = {
  modo: 'gemini',
  generar: (_entrada, senal) =>
    new Promise((_resolver, rechazar) => {
      senal.addEventListener('abort', () => rechazar(new Error('abortado')));
    }),
};

/** Generador que devuelve una cita que no está en los fragmentos oficiales. */
const generadorQueInventa: GeneradorExplicacion = {
  modo: 'gemini',
  generar: async () => ({
    resumenClaro: 'Resumen cualquiera.',
    citaLiteral: 'Esta frase no aparece en ninguna norma oficial colombiana indexada.',
  }),
};

Given(
  'el servicio de generación RAG supera el tiempo límite o no encuentra fragmento literal',
  function (this: Mundo) {
    this.generadoresFallidos = [
      { nombre: 'tiempo límite', generador: generadorLento, motivo: 'TIEMPO_AGOTADO' },
      {
        nombre: 'sin fragmento literal',
        generador: generadorQueInventa,
        motivo: 'CITA_NO_VERIFICADA',
      },
    ];
  },
);

When('el padre consulta el detalle del TramiteNormativo', async function (this: Mundo) {
  this.explicaciones = [];
  for (const { generador } of this.generadoresFallidos) {
    const servicio = serviciosAsistenteNormativo({ generador, timeoutMs: 100 });
    this.explicaciones.push(await servicio.explicar(resultadoDelTramite(this)));
  }
});

Then(
  'el sistema mantiene el EstadoTramite {string} y muestra directamente la ReferenciaNormativa oficial verificada',
  function (this: Mundo, estado: string) {
    assert.equal(this.explicaciones.length, this.generadoresFallidos.length);
    this.explicaciones.forEach((crudo, i) => {
      const { nombre, motivo } = this.generadoresFallidos[i]!;
      const e = RespuestaExplicacion.parse(crudo);
      assert.equal(e.estado, estado, nombre);
      assert.equal(e.degradado, true, nombre);
      assert.equal(e.motivoDegradacion, motivo, nombre);
      assert.deepEqual(e.referenciaNormativa, this.tramite!.referenciaNormativa, nombre);
      assert.match(e.referenciaNormativa.urlOficial, /^https:\/\//);
      assert.ok(!e.citaLiteral?.includes('no aparece en ninguna norma'), 'cita inventada');
    });
  },
);
