#!/usr/bin/env node
/* eslint-disable no-console -- script CLI */
/**
 * Calibración humano vs. graders (E3-10). Lee las calificaciones reales del equipo en
 * evals/calibracion/calificaciones-<nombre>.json y las compara con los reportes de los graders.
 * Sin calificaciones humanas, la comparación queda PENDIENTE: nunca se completa con datos supuestos.
 */
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { CASOS, escribirJson, EVALS, leerJson, porcentaje, REPORTES } from './lib/comun.mjs';
import { compararPuntajes, compararVeredictos, veredictoRubrica } from './lib/rubrica.mjs';

const opcional = (ruta) => (existsSync(ruta) ? leerJson(ruta) : null);
const porCaso = (reporte) => new Map((reporte?.resultados ?? []).map((r) => [r.caso, r]));

const determinista = opcional(path.join(REPORTES, 'determinista-casos.json'));
const juez = opcional(path.join(REPORTES, 'juez-casos.json'));
if (!determinista || !juez) {
  throw new Error('Faltan reportes: ejecute antes evals:determinista y evals:juez.');
}
const origen = leerJson(path.join(CASOS, 'origen.json'));
const CALIBRACION = path.join(EVALS, 'calibracion');
/** Una fila por persona y caso: con varios calificadores, cada opinión se compara por separado. */
const humanas = readdirSync(CALIBRACION)
  .filter((a) => /^calificaciones-.+\.json$/.test(a))
  .flatMap((a) => {
    const { calificador, calificaciones } = leerJson(path.join(CALIBRACION, a));
    return calificaciones.map((c) => ({ ...c, calificador }));
  });

const det = porCaso(determinista);
const llm = porCaso(juez);
/** Pipeline completo: se integra solo lo que aprueban los dos graders. */
const combinado = (id) => {
  const v = [det.get(id)?.veredicto, llm.get(id)?.veredicto];
  if (v.includes('FAIL')) return 'FAIL';
  return v.every((x) => x === 'PASS') ? 'PASS' : 'NO_EJECUTADO';
};
const graders = {
  determinista: (id) => det.get(id)?.veredicto,
  juezLlm: (id) => llm.get(id)?.veredicto,
  combinado,
};

const tasa = (ids, grader) => {
  const v = ids.map(grader).filter((x) => x === 'PASS' || x === 'FAIL');
  const aprobados = v.filter((x) => x === 'PASS').length;
  return { aprobados, evaluados: v.length, tasa: porcentaje(aprobados, v.length) };
};
const comparar = (referencias, grader) =>
  compararVeredictos(
    referencias
      .map(({ caso, veredicto }) => ({ caso, referencia: veredicto, grader: grader(caso) }))
      .filter((p) => p.grader === 'PASS' || p.grader === 'FAIL'),
  );
const paraCadaGrader = (fn) => Object.fromEntries(Object.entries(graders).map(([k, g]) => [k, fn(g)]));

const ids = Object.keys(origen.casos).sort();
const generados = ids.filter((id) => origen.casos[id].origen === 'IA');
const sembrados = ids.filter((id) => origen.casos[id].origen === 'SEMBRADO');

const referencias = humanas.map((h) => ({
  ...h,
  veredicto: veredictoRubrica({
    puntajes: h.puntajes,
    pruebasEnganosas: h.pruebaEnganosa ? 1 : 0,
    defectosGraves: h.defectoGrave ? 1 : 0,
  }),
}));
const conJuez = referencias.filter((h) => llm.get(h.caso)?.puntajes);

const reporte = {
  fecha: new Date().toISOString(),
  aprobacionDeArtefactosGeneradosPorIA: paraCadaGrader((g) => tasa(generados, g)),
  deteccionDeDefectosSembrados: {
    porGrader: paraCadaGrader((g) => {
      const detectados = sembrados.filter((id) => g(id) === 'FAIL').length;
      return { detectados, total: sembrados.length, tasa: porcentaje(detectados, sembrados.length) };
    }),
    detalle: sembrados.map((id) => ({
      caso: id,
      defecto: origen.casos[id].defecto,
      ...paraCadaGrader((g) => g(id)),
    })),
  },
  humanoVsGraders:
    referencias.length === 0
      ? {
          estado: 'PENDIENTE',
          motivo: 'Todavía no hay calificaciones-<nombre>.json en evals/calibracion.',
        }
      : {
          estado: 'COMPLETA',
          calificadores: [...new Set(humanas.map((h) => h.calificador))],
          casosCalificados: new Set(humanas.map((h) => h.caso)).size,
          veredictos: paraCadaGrader((g) => comparar(referencias, g)),
          puntajesDelJuez: compararPuntajes(
            conJuez.map((h) => ({ referencia: h.puntajes, grader: llm.get(h.caso).puntajes })),
          ),
          desacuerdos: referencias
            .filter((h) => llm.get(h.caso)?.veredicto !== h.veredicto)
            .map((h) => ({
              caso: h.caso,
              calificador: h.calificador,
              humano: h.veredicto,
              juezLlm: llm.get(h.caso)?.veredicto,
              comentario: h.comentario,
            })),
        },
};
escribirJson(path.join(REPORTES, 'calibracion.json'), reporte);

/** Tabla de resultados para el informe. */
const pct = (v) => (v === null ? '—' : `${String(v).replace('.', ',')} %`);
const NOMBRES = { determinista: 'Determinista', juezLlm: 'Juez LLM', combinado: 'Los dos' };
const hg = reporte.humanoVsGraders;
const filasGrader = Object.entries(NOMBRES).map(([k, nombre]) => {
  const a = reporte.aprobacionDeArtefactosGeneradosPorIA[k];
  const d = reporte.deteccionDeDefectosSembrados.porGrader[k];
  const h = hg.veredictos?.[k];
  const humano = h
    ? [pct(h.acuerdo), h.falsoPositivo, h.falsoNegativo, h.kappa === null ? '—' : String(h.kappa).replace('.', ',')]
    : Array(4).fill('PENDIENTE');
  return [nombre, `${a.aprobados}/${a.evaluados} (${pct(a.tasa)})`, `${d.detectados}/${d.total} (${pct(d.tasa)})`, ...humano];
});
const filasCaso = ids.map((id) => {
  const { tarea, origen: de, defecto } = origen.casos[id];
  const j = llm.get(id);
  const promedio = j?.puntajes
    ? (Object.values(j.puntajes).reduce((a, b) => a + b, 0) / 5).toFixed(1).replace('.', ',')
    : '—';
  const personas = referencias.filter((h) => h.caso === id).map((h) => h.veredicto).join(', ') || '—';
  return [id, tarea, de === 'IA' ? 'IA' : `Sembrado: ${defecto}`, det.get(id)?.veredicto, `${j?.veredicto}${j?.estable === false ? ' (inestable)' : ''}`, promedio, personas];
});
const tabla = (titulos, filas) =>
  [titulos, titulos.map(() => '---'), ...filas].map((f) => `| ${f.join(' | ')} |`).join('\n');
writeFileSync(
  path.join(REPORTES, 'resultados.md'),
  `# Resultados de la evaluación

Generado por \`npm run evals:calibrar\`. **No lo abra antes de calificar a ciegas.** Juez: \`${juez.modelo}\`, ${juez.repeticiones} corridas por caso, mismo veredicto en ${pct(juez.resumen.estables ?? null)} de los casos; cuenta el de la primera.

${tabla(['Grader', 'Aprobación de artefactos de la IA', 'Defectos sembrados detectados', 'Acuerdo con humanos', 'Falsos positivos', 'Falsos negativos', 'Kappa'], filasGrader)}

${tabla(['Caso', 'Tarea', 'Origen', 'Determinista', 'Juez LLM', 'Promedio del juez', 'Humano'], filasCaso)}
`,
);

const mostrar = (o) => Object.entries(o).forEach(([k, v]) => console.log(`  ${k}: ${JSON.stringify(v)}`));
console.log('Aprobación de artefactos generados por la IA');
mostrar(reporte.aprobacionDeArtefactosGeneradosPorIA);
console.log('Detección de defectos sembrados');
mostrar(reporte.deteccionDeDefectosSembrados.porGrader);
console.log(`Humano vs. graders: ${reporte.humanoVsGraders.estado}`);
if (reporte.humanoVsGraders.veredictos) mostrar(reporte.humanoVsGraders.veredictos);
