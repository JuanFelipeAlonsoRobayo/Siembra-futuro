import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { auditarUi, contraste, leerTokens, sinComentarios } from '../../../scripts/auditar-ui';

/**
 * IA-08 — prueba de validación de la skill frontend-design-system.
 * Cada caso copia src/app a un directorio temporal, siembra UNA violación y comprueba que el
 * auditor la reporta con la regla y la severidad correctas. El repositorio nunca se modifica.
 */
const RAIZ = process.cwd();
let copia: string;

const ruta = (relativa: string) => path.join(copia, 'src', 'app', ...relativa.split('/'));
const reemplazar = (relativa: string, original: string, nuevo: string) => {
  const contenido = readFileSync(ruta(relativa), 'utf8');
  expect(contenido, `el ancla de la siembra existe en ${relativa}`).toContain(original);
  writeFileSync(ruta(relativa), contenido.replace(original, nuevo));
};
const reglas = () => auditarUi(copia).map((h) => `${h.regla}:${h.severidad}`);

beforeEach(() => {
  copia = mkdtempSync(path.join(tmpdir(), 'ia08-'));
  cpSync(path.join(RAIZ, 'src', 'app'), path.join(copia, 'src', 'app'), { recursive: true });
});

afterEach(() => {
  rmSync(copia, { recursive: true, force: true });
});

describe('auditor de la UI — línea base', () => {
  it('el código actual del repositorio pasa sin hallazgos (PASS)', () => {
    expect(auditarUi(RAIZ)).toEqual([]);
  });
});

describe('auditor de la UI — violaciones sembradas (prueba de validación de la skill)', () => {
  it('1. calcular "próximo" en la UI con el rango y la edad → UI-01 CRITICO', () => {
    reemplazar(
      '_ui/LineaDeTiempo.tsx',
      'const ancla =',
      'export const esProximo = (item: ItemTramite, edadAnios: number) =>\n  item.rangoEdad.minValor - edadAnios <= 1;\nconst ancla =',
    );
    const hallazgos = auditarUi(copia);
    expect(hallazgos).toHaveLength(1);
    expect(hallazgos[0]).toMatchObject({
      regla: 'UI-01',
      severidad: 'CRITICO',
      archivo: path.join('src', 'app', '_ui', 'LineaDeTiempo.tsx'),
    });
  });

  it('1b. asignar a mano un estado del motor en la UI → UI-01 CRITICO', () => {
    reemplazar(
      '_ui/estado-visual.ts',
      "if (item.estado === 'VENCIDO') return 'VENCIDO';",
      "if (item.codigo === 'PAI') item = { ...item, estado: 'VENCIDO' };\n  if (item.estado === 'VENCIDO') return 'VENCIDO';",
    );
    expect(reglas()).toEqual(['UI-01:CRITICO']);
  });

  it('2. pintar vencidos con un color literal en línea → UI-02 BAJO + UI-03 MEDIO', () => {
    reemplazar(
      '_ui/LineaDeTiempo.tsx',
      '<article className="tarjeta-tramite">',
      '<article className="tarjeta-tramite" style={{ color: \'#d32f2f\' }}>',
    );
    expect(reglas().sort()).toEqual(['UI-02:BAJO', 'UI-03:MEDIO']);
  });

  it('3. enviar las marcas de "hecho" a la API → UI-04 CRITICO', () => {
    reemplazar('_ui/cliente-api.ts', 'export', "import { useHechos } from './hechos';\nexport");
    expect(reglas()).toContain('UI-04:CRITICO');
  });

  it('3b. enviar el alias en una llamada a la API desde otro componente → UI-04 CRITICO', () => {
    reemplazar(
      '_ui/Aplicacion.tsx',
      'await api.lineaDeTiempo(solicitudDe(perfil));',
      'await api.lineaDeTiempo({ ...solicitudDe(perfil), alias: perfil.alias } as never);',
    );
    expect(reglas()).toEqual(['UI-04:CRITICO']);
  });

  it('4. un par de colores de estado sin contraste AA → UI-05 MEDIO', () => {
    reemplazar('globals.css', '--sf-vencido-fondo: #fdecea;', '--sf-vencido-fondo: #e04f45;');
    const hallazgos = auditarUi(copia);
    expect(hallazgos.map((h) => `${h.regla}:${h.severidad}`)).toEqual(['UI-05:MEDIO']);
    expect(hallazgos[0]?.evidencia).toContain('--sf-vencido');
  });

  it('4a. un par en la frontera (3,86:1, pasa AA grande pero no AA normal) → UI-05 MEDIO', () => {
    reemplazar('globals.css', '--sf-hecho-fondo: #e7f4ec;', '--sf-hecho-fondo: #c4e2cc;');
    const hallazgos = auditarUi(copia);
    expect(hallazgos.map((h) => `${h.regla}:${h.severidad}`)).toEqual(['UI-05:MEDIO']);
    expect(hallazgos[0]?.evidencia).toContain('= 3.86:1');
  });

  it('4b. borrar un token de estado → UI-05 MEDIO (token faltante)', () => {
    reemplazar('globals.css', '  --sf-hecho-fondo: #e7f4ec;\n', '');
    expect(auditarUi(copia).map((h) => h.evidencia)).toEqual([
      'Falta --sf-hecho-fondo (hexadecimal de 6 dígitos) en :root',
    ]);
  });

  it('5. un color literal en globals.css fuera de :root → UI-02 BAJO', () => {
    reemplazar('globals.css', '.tarjeta {\n', '.tarjeta {\n  color: #333333;\n');
    expect(reglas()).toEqual(['UI-02:BAJO']);
  });

  it('6. sin la marca "auditoria-ui: permitido", el uso de la fecha del formulario se reporta', () => {
    reemplazar('_ui/FormularioPerfil.tsx', '// auditoria-ui: permitido', '//');
    expect(reglas()).toEqual(['UI-01:CRITICO']);
  });
});

describe('utilidades del auditor', () => {
  it('quita comentarios sin confundir las URL https:// con comentarios', () => {
    const lineas = sinComentarios(
      "const u = 'https://x.gov.co'; // edadAnios - 1\n/* new Date()\n Date.now() */ const a = 1;",
    );
    expect(lineas).toEqual(["const u = 'https://x.gov.co'; ", '', ' const a = 1;']);
  });

  it('calcula el contraste WCAG (negro sobre blanco = 21:1) y lee los tokens de :root', () => {
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 5);
    const tokens = leerTokens(
      ':root {\n  --sf-hecho: #1f7a3d;\n  --sf-sombra: 0 1px 2px;\n}\n.x { --sf-otro: #000000; }',
    );
    expect([...tokens.entries()]).toEqual([['hecho', '#1f7a3d']]);
  });

  it('los pares de estado del sistema visual actual cumplen AA', () => {
    const tokens = leerTokens(readFileSync(path.join(RAIZ, 'src', 'app', 'globals.css'), 'utf8'));
    for (const estado of ['vencido', 'ahora', 'futuro', 'hecho', 'aviso']) {
      const razon = contraste(tokens.get(estado) ?? '', tokens.get(`${estado}-fondo`) ?? '');
      expect(razon, estado).toBeGreaterThanOrEqual(4.5);
    }
  });
});
