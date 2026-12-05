/**
 * Descarga los textos normativos oficiales del índice RAG (IMP-06, ADR-005) y los guarda como
 * texto plano versionado en data/normativa/. Se ejecuta manualmente (`npm run rag:descargar`);
 * el índice (`npm run rag:index`) se construye después sin red.
 *
 * Requisitos: red y, para el PDF de MinEducación, `pdftotext` (poppler-utils) en el PATH.
 * Solo se incluyen documentos cuyo texto se obtuvo de un dominio oficial (.gov.co); los trámites sin
 * texto descargable quedan con su enlace oficial y sin cita (requerimientos/mvp.md §7).
 * Se ejecuta con `--use-system-ca`: el Gestor Normativo no envía la cadena de certificados completa.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DOCUMENTOS_NORMATIVOS } from '@/modules/asistente-normativo';

const HOY = new Date().toISOString().slice(0, 10);

const ENTIDADES: Readonly<Record<string, string>> = {
  nbsp: ' ',
  amp: '&',
  quot: '"',
  lt: '<',
  gt: '>',
  apos: "'",
  iexcl: '¡',
  iquest: '¿',
  ordm: 'º',
  ordf: 'ª',
  deg: '°',
  laquo: '«',
  raquo: '»',
  ldquo: '“',
  rdquo: '”',
  lsquo: '‘',
  rsquo: '’',
  ndash: '–',
  mdash: '—',
  middot: '·',
  hellip: '…',
  sect: '§',
  bull: '•',
};

/** Marcas diacríticas combinables (se componen con NFC: "I" + acento agudo → "Í"). */
const DIACRITICOS: Readonly<Record<string, string>> = {
  acute: '́',
  grave: '̀',
  tilde: '̃',
  uml: '̈',
  circ: '̂',
};

/** Decodifica entidades HTML numéricas y con nombre (&Iacute;, &ntilde;, &ordm;…). */
function decodificarEntidades(texto: string): string {
  return texto
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(Number.parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&([A-Za-z])(acute|grave|tilde|uml|circ);/g, (_, letra: string, marca: string) =>
      `${letra}${DIACRITICOS[marca]}`.normalize('NFC'),
    )
    .replace(/&([a-z]+);/gi, (m, n: string) => ENTIDADES[n.toLowerCase()] ?? m);
}

/** Página del Gestor Normativo → texto de la norma (sin menús ni pie del portal). */
function htmlATexto(html: string): string {
  const texto = decodificarEntidades(
    html
      .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>|<\/p>|<\/div>|<\/li>|<\/h\d>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  );
  const fin = texto.search(/^\s*Volver Atrás\s*$/m);
  return fin > 0 ? texto.slice(0, fin) : texto;
}

/** Quita encabezados y pies de página repetidos y la tabla de contenido del PDF de MinEducación. */
function limpiarPdfMinEducacion(texto: string): string {
  const lineas = texto.split('\n');
  // Tabla de contenido: en el modo `-raw` sus entradas ("ARTÍCULO 11. REQUISITOS…") no llevan
  // puntos guía y el fragmentador las tomaría como artículos. Se descarta desde "TABLA DE
  // CONTENIDO" hasta la primera línea que abre un artículo real ("Artículo 1.").
  const inicioTabla = lineas.findIndex((l) => l.trim() === 'TABLA DE CONTENIDO');
  const primerArticulo = lineas.findIndex((l) => /^Artículo 1\.\s/.test(l.trim()));
  if (inicioTabla >= 0 && primerArticulo > inicioTabla) {
    lineas.splice(inicioTabla, primerArticulo - inicioTabla);
  }
  return lineas
    .filter(
      (l) =>
        !/^Ministerio de Educación Nacional\s+Página/.test(l.trim()) &&
        // Encabezado de cada página en el modo `-raw`: aparece solo en su línea y corta párrafos.
        l.trim() !== 'Ministerio de Educación Nacional' &&
        !/^Página \| \d+$/.test(l.trim()) &&
        !/^(Dirección: Calle 43|Conmutador:|Línea Gratuita:)/.test(l.trim()) &&
        !/^_{5,}$/.test(l.trim()) &&
        !/\.{5,}\s*\d+\s*$/.test(l),
    )
    .join('\n');
}

/** Saltos de línea de Windows y saltos de página del PDF → `\n`. */
const unificarSaltos = (texto: string) => texto.replace(/\r\n?/g, '\n').replace(/\f/g, '\n');

async function descargar(url: string): Promise<Buffer> {
  const respuesta = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 (siembra-futuro; indice normativo)' },
    signal: AbortSignal.timeout(90_000),
  });
  if (!respuesta.ok) throw new Error(`${url} respondió ${respuesta.status}`);
  return Buffer.from(await respuesta.arrayBuffer());
}

async function main() {
  const temporal = mkdtempSync(join(tmpdir(), 'normativa-'));
  const manifiesto = [];
  for (const doc of DOCUMENTOS_NORMATIVOS) {
    const contenido = await descargar(doc.urlOficial);
    let texto: string;
    if (doc.formato === 'pdf') {
      const ruta = join(temporal, `${doc.id}.pdf`);
      writeFileSync(ruta, contenido);
      const crudo = execFileSync('pdftotext', ['-raw', '-enc', 'UTF-8', ruta, '-'], {
        encoding: 'utf8',
      });
      texto = limpiarPdfMinEducacion(unificarSaltos(crudo));
    } else {
      texto = htmlATexto(unificarSaltos(contenido.toString('utf8')));
    }
    texto = `${texto
      .replace(/[ \t ]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .replace(/\n{2,}/g, '\n')
      .trim()}\n`;
    writeFileSync(`data/normativa/${doc.id}.txt`, texto, 'utf8');
    manifiesto.push({
      id: doc.id,
      fechaDescarga: HOY,
      hashSha256: createHash('sha256').update(texto).digest('hex'),
    });
    console.warn(`${doc.id}: ${texto.length} caracteres`);
  }
  writeFileSync(
    'data/normativa/manifiesto.json',
    `${JSON.stringify(manifiesto, null, 2)}\n`,
    'utf8',
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
