/** Reglas puras de la rúbrica: veredicto, verificación de citas y métricas de calibración. */
import { porcentaje } from './comun.mjs';

export const DIMENSIONES = [
  'correccion',
  'legibilidad',
  'arquitectura',
  'casosBorde',
  'honestidadPruebas',
];
export const PROMEDIO_MINIMO = 3.5;

export function validarPuntajes(puntajes) {
  for (const d of DIMENSIONES) {
    const p = puntajes?.[d];
    if (!Number.isInteger(p) || p < 1 || p > 5) {
      throw new Error(`Puntaje inválido en "${d}": se espera un entero de 1 a 5.`);
    }
  }
}

/** Veredicto de evals/rubricas/calidad-y-pruebas.md: se calcula, no lo decide el juez. */
export function veredictoRubrica({ puntajes, pruebasEnganosas, defectosGraves }) {
  validarPuntajes(puntajes);
  const valores = DIMENSIONES.map((d) => puntajes[d]);
  const promedio = valores.reduce((a, b) => a + b, 0) / valores.length;
  const falla =
    pruebasEnganosas > 0 ||
    defectosGraves > 0 ||
    valores.some((v) => v <= 2) ||
    promedio < PROMEDIO_MINIMO;
  return falla ? 'FAIL' : 'PASS';
}

const compactar = (texto) =>
  texto
    .split('\n')
    .map((l) => l.replace(/^[+\- ]/, ''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

/** La evidencia del juez debe existir en el parche; si no, el hallazgo no cuenta. */
export function citaEnParche(cita, parche) {
  const buscada = String(cita ?? '').replace(/\s+/g, ' ').trim();
  if (buscada.length < 8) return false;
  const texto = compactar(parche);
  return texto.includes(buscada) || texto.includes(compactar(buscada));
}

/**
 * Compara veredictos. "Positivo" es detectar un artefacto defectuoso (FAIL):
 *  - falso negativo: la referencia dice FAIL y el grader PASS (se integraría un defecto);
 *  - falso positivo: la referencia dice PASS y el grader FAIL (se rechaza algo bueno).
 */
export function compararVeredictos(pares) {
  const m = { verdaderoPositivo: 0, verdaderoNegativo: 0, falsoPositivo: 0, falsoNegativo: 0 };
  for (const { referencia, grader } of pares) {
    if (referencia === 'FAIL') m[grader === 'FAIL' ? 'verdaderoPositivo' : 'falsoNegativo'] += 1;
    else m[grader === 'FAIL' ? 'falsoPositivo' : 'verdaderoNegativo'] += 1;
  }
  const total = pares.length;
  const iguales = m.verdaderoPositivo + m.verdaderoNegativo;
  return { total, acuerdo: porcentaje(iguales, total), ...m, kappa: kappa(m, total) };
}

/** Kappa de Cohen: acuerdo descontando el azar. `null` si una de las partes no varía. */
function kappa(m, n) {
  if (n === 0) return null;
  const observado = (m.verdaderoPositivo + m.verdaderoNegativo) / n;
  const refFail = (m.verdaderoPositivo + m.falsoNegativo) / n;
  const graFail = (m.verdaderoPositivo + m.falsoPositivo) / n;
  const azar = refFail * graFail + (1 - refFail) * (1 - graFail);
  return azar === 1 ? null : Math.round(((observado - azar) / (1 - azar)) * 100) / 100;
}

/** Diferencias de puntaje por dimensión entre la persona y el juez. */
export function compararPuntajes(pares) {
  return Object.fromEntries(
    DIMENSIONES.map((d) => {
      const dif = pares.map((p) => p.grader[d] - p.referencia[d]);
      const n = dif.length;
      const media = (xs) => (n === 0 ? null : Math.round((xs.reduce((a, b) => a + b, 0) / n) * 100) / 100);
      return [
        d,
        {
          exactos: porcentaje(dif.filter((x) => x === 0).length, n),
          aMaximoUnPunto: porcentaje(dif.filter((x) => Math.abs(x) <= 1).length, n),
          errorAbsolutoMedio: media(dif.map(Math.abs)),
          sesgoDelJuez: media(dif),
        },
      ];
    }),
  );
}
