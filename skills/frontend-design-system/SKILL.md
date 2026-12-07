---
name: frontend-design-system
description: Diseña, implementa y audita la interfaz web y móvil de Siembra Futuro con un único sistema visual (tokens de color, tipografía, espaciado y componentes) y la línea de tiempo de trámites con "Usted está aquí", vencidos resaltados y hechos con chulo, sin poner reglas de negocio en la UI y sin datos personales en la red; se verifica con npm run ui:audit y pruebas con violaciones sembradas.
---

# Skill: Sistema de diseño y línea de tiempo (`frontend-design-system`)

## Propósito
Que toda pantalla de Siembra Futuro se vea **profesional, ordenada y consistente** en celular y computador, con **una sola paleta, una sola tipografía y un solo juego de componentes**, y que la funcionalidad principal —la **línea de tiempo de trámites del hijo**— responda de un vistazo a tres preguntas del padre:

1. **¿Dónde estamos?** → marcador **"Usted está aquí"**.
2. **¿Qué se nos pasó?** → trámites **vencidos** resaltados en rojo.
3. **¿Qué ya hicimos y qué sigue?** → los **ya hechos** con un chulo (✓); "Hágalo ahora" en azul y lo que viene "Más adelante" después del marcador.

Esta skill es de **programación / interfaz**: diseña e implementa en `src/app/**`, y al final se audita a sí misma con el checklist. No toca `domain/`, `application/` ni los `.feature`.

## Entradas requeridas
1. `src/app/globals.css` (tokens y estilos globales: **única fuente** de colores, tipografía y espaciado).
2. `src/app/_ui/*.tsx` (componentes cliente), en especial `LineaDeTiempo.tsx`, `Aplicacion.tsx` y `perfiles.ts`.
3. `src/contratos/api-v1.ts` (`RespuestaLineaDeTiempo`, `ItemTramite`, `EstadoTramite`): lo que la UI **puede** mostrar.
4. `requerimientos/arquitectura.md` y `.dependency-cruiser.cjs` (la UI no contiene reglas de negocio).
5. `docs/specs/sdd.md` (`RF-01`, `RF-02`, `RF-06`, NFR de accesibilidad/rendimiento si aplican).
6. Guía de Next.js instalada en `node_modules/next/dist/docs/` (esta versión cambia APIs: leer antes de usar `next/font`, `metadata`, `viewport` o `Image`).

## Reglas no negociables
1. **La UI no decide estados.** `VENCIDO | ACTUAL | FUTURO` llegan del motor determinista por la API (`RF-02`, guardia de `RF-06`). La UI solo los **traduce a presentación**. Prohibido en `src/app/**`: calcular edades, restar fechas para decidir un estado, comparar `edadDias` con `rangoEdad` o inventar estados nuevos en el contrato.
2. **Solo se muestra lo que entrega el motor.** No hay estado visual "próximo (< 1 año)": el contrato (DIS-02) no trae la distancia al inicio del trámite y la UI no puede calcularla (ni con `Date`, ni con `edadDias`, ni con `rangoEdad`). Decisión del equipo (2026-12-07): se retiró del diseño en lugar de mostrar un contador siempre en cero. Si en el futuro se quiere, el campo nace en el motor por `ddd-to-bdd-impact` → `spec-rtm-auditor` → `normativa-tramites/domain` → `api-contract-sync`, y solo entonces se agrega a la UI. Cualquier dato que la pantalla necesite y el contrato no traiga se reporta como `BLOQUEADO_POR_CONTRATO`.
3. **"Hecho" es una marca del padre, no un estado normativo.** Se guarda **solo en el navegador** (`localStorage`, clave `siembra-futuro:hechos:v1`, validada con `zod` igual que `perfiles.ts`), por `perfil.id` → lista de `codigo` de trámite. Nunca viaja a la API ni a Gemini, no guarda fechas, lotes de vacunas ni documentos, y se borra al eliminar el perfil (Ley 1581 de 2012).
4. **Privacidad en red.** Las solicitudes solo llevan `fechaNacimiento`, `sexoRegistrado` y `codigoDane`. El `alias` solo se pinta en pantalla.
5. **Un solo sistema visual.** Ningún color, fuente, tamaño de letra, radio o sombra literal fuera de `:root` en `globals.css`. Los componentes usan `var(--sf-…)`. Sin `style={{ color: '#…' }}`.
6. **Sin dependencias nuevas de UI** (Tailwind, librerías de componentes o de íconos) sin un ADR. Íconos en SVG en línea, con `aria-hidden="true"` cuando acompañan texto.
7. **El estado nunca se comunica solo con color**: siempre ícono + texto (daltonismo, impresión en blanco y negro, lectores de pantalla).

## 1. Identidad visual "Siembra"
Concepto: **crecimiento sereno y confiable** (un trámite oficial, no una app de juegos). Verde de la marca para identidad y acciones; los colores fuertes se reservan para estados.

### 1.1 Tokens de color (declarar en `:root` de `globals.css`)
| Token | Valor | Uso |
|---|---|---|
| `--sf-verde-900` | `#0F3D22` | Marcador "Usted está aquí", encabezado |
| `--sf-verde-700` | `#1F6B3A` | Marca, botón primario, enlaces de acción |
| `--sf-verde-100` | `#E3F1E7` | Fondos suaves de marca |
| `--sf-tinta` | `#17201B` | Texto principal |
| `--sf-tinta-suave` | `#475467` | Texto secundario, metadatos |
| `--sf-borde` | `#D7DDD8` | Bordes, rieles |
| `--sf-papel` | `#F7F7F2` | Fondo de la página |
| `--sf-superficie` | `#FFFFFF` | Tarjetas |
| `--sf-foco` | `#1849A9` | Anillo de foco |

Estados de la línea de tiempo (texto / fondo / ícono):

| Estado visual | Texto | Fondo | Ícono | Etiqueta |
|---|---|---|---|---|
| `VENCIDO` | `--sf-vencido: #B42318` | `--sf-vencido-fondo: #FDECEA` | círculo con `!` | "Plazo vencido" |
| `AHORA` (`ACTUAL`) | `--sf-ahora: #1849A9` | `--sf-ahora-fondo: #EAF1FD` | reloj | "Hágalo ahora" |
| `FUTURO` | `--sf-futuro: #475467` | `--sf-futuro-fondo: #F2F4F7` | círculo vacío | "Más adelante" |
| `HECHO` | `--sf-hecho: #1F7A3D` | `--sf-hecho-fondo: #E7F4EC` | chulo ✓ | "Hecho" |

Avisos generales (`.aviso`, `REQUIERE_VERIFICACION` de Gratuidad): `--sf-aviso: #B54708` sobre `--sf-aviso-fondo: #FEF3E2`, con ícono y texto.

Todas las combinaciones texto/fondo deben cumplir **WCAG 2.2 AA (≥ 4,5:1)**; si se cambia un valor, recalcular el contraste y anotarlo en el reporte.

### 1.2 Tipografía (una familia para texto, una para títulos)
- **Texto e interfaz**: `Plus Jakarta Sans` (400, 500, 700) → `--sf-fuente-texto`.
- **Títulos y cifras grandes**: `Fraunces` (600) → `--sf-fuente-titulo`; solo en `h1`, `h2` y contadores del resumen.
- Cargar con `next/font/google` en `src/app/layout.tsx` (con `display: 'swap'` y variables CSS), **previa lectura** de la guía de `next/font` en `node_modules/next/dist/docs/`. Respaldo: `system-ui, 'Segoe UI', Roboto, sans-serif`.
- Escala (rem, base 16 px; nunca menos de 16 px en texto de lectura en móvil): `--sf-texto-xs: .8125` · `--sf-texto-sm: .875` · `--sf-texto-md: 1` · `--sf-texto-lg: 1.125` · `--sf-texto-xl: 1.375` · `--sf-texto-2xl: 1.75` · `--sf-texto-3xl: 2.25`.
- Interlineado 1,5 en texto y 1,2 en títulos. Edades y contadores con `font-variant-numeric: tabular-nums`.

### 1.3 Espaciado, forma y profundidad
- Espaciado en múltiplos de 4 px: `--sf-esp-1: 4px` … `--sf-esp-2: 8px`, `-3: 12px`, `-4: 16px`, `-6: 24px`, `-8: 32px`, `-12: 48px`.
- Radios: `--sf-radio-sm: 6px` (chips, campos), `--sf-radio-md: 12px` (tarjetas), `--sf-radio-pill: 999px` (estados, marcador).
- Sombras: `--sf-sombra-1` (tarjeta en reposo, muy suave) y `--sf-sombra-2` (tarjeta elevada / marcador). Nada más.
- Movimiento: transiciones de 150–200 ms; todo se desactiva con `@media (prefers-reduced-motion: reduce)`.

### 1.4 Diseño adaptable (web y móvil, *mobile-first*)
- Se diseña primero a **375 px** y se amplía. Cortes: `--sf-corte-tableta: 600px`, `--sf-corte-escritorio: 960px` (en `@media`, escritos como literales con comentario porque CSS no admite variables en media queries).
- Ancho máximo del contenido: 1180 px. Márgenes laterales de 16 px en móvil y 24 px desde tableta.
- Áreas táctiles mínimas de **44 × 44 px**; separación mínima de 8 px entre controles.
- `viewport` con `width=device-width` y respeto de `env(safe-area-inset-*)` en barras fijas.
- Móvil: una columna; selector de hijos como fila desplazable de chips arriba; botón flotante "Ir a hoy" que lleva al marcador.
- Escritorio (≥ 960 px): dos columnas → selector de hijos fijo (`position: sticky`) a la izquierda y contenido (resumen del hijo, línea de tiempo, oferta educativa) a la derecha; la norma, la entidad y "Explicar" se despliegan dentro de cada tarjeta del trámite.

## 2. La línea de tiempo (componente principal)

### 2.1 Anatomía
```
┌ Resumen ────────────────────────────────────────────┐
│ [! 2 Vencidos]   [⏱ 1 Hágalo ahora]   [✓ 2 Hechos]  │  ← anclas
└─────────────────────────────────────────────────────┘
 ●✓  Registro civil de nacimiento        Hecho          (0–30 días)
 │
 ●!  Primera infancia: control …         Plazo vencido  ← tarjeta con borde rojo
 │
 ◉━━ USTED ESTÁ AQUÍ · 6 años ━━━━━━━━━━━━━━━━━━━━━━━━━━  ← marcador
 │
 ●⏱  Tarjeta de identidad                Hágalo ahora   ← borde azul
 ┆
 ○   Saber 11                            Más adelante
 ┆
 ○   Situación militar                   Más adelante   ← riel punteado
```
- **Riel vertical** en móvil y escritorio (una línea horizontal no cabe en 375 px y se lee mal). Riel sólido hasta el marcador, punteado después.
- **Nodo** (24 px) con el ícono del estado + **tarjeta** con: chip de estado, nombre del trámite (`strong`), entidad · rango de edad legible · enlace "Ver norma" (`referenciaNormativa.urlOficial`, `target="_blank" rel="noreferrer"`), botón **"Explicar"** (`RF-06`, componente `Explicar` existente) y casilla **"Ya lo hicimos"**.
- **Marcador "Usted está aquí"**: píldora `--sf-verde-900` con la edad del hijo (`perfil.edadAnios` / `perfil.edadDias` de la API, formateada con `edadLegible`), `aria-current="step"`, `id="hoy"`; el botón flotante "Ir a hoy" (solo móvil) lleva a él. No se desplaza la página automáticamente al cargar (desorienta al cambiar de hijo).
- **Resumen**: tres contadores (Vencidos, Hágalo ahora, Hechos) que funcionan como anclas al primer elemento de cada estado. Se cuentan sobre los estados visuales de los ítems ya recibidos (conteo de presentación, no regla). No se muestra un contador que siempre valga cero.

### 2.2 Del estado del motor al estado visual (presentación pura)
```ts
// src/app/_ui/estado-visual.ts — sin fechas, sin edades, sin rangos
type EstadoVisual = 'HECHO' | 'VENCIDO' | 'AHORA' | 'FUTURO';

export function estadoVisual(item: ItemTramite, hecho: boolean): EstadoVisual {
  if (hecho && item.estado !== 'FUTURO') return 'HECHO';
  if (item.estado === 'VENCIDO') return 'VENCIDO';
  if (item.estado === 'ACTUAL') return 'AHORA';
  return 'FUTURO';
}
```
- Un ítem `VENCIDO` marcado como hecho se ve como **Hecho ✓** y conserva, en texto pequeño, "Plazo oficial: vencido" (no se oculta la información normativa).
- Un ítem `FUTURO` no se puede marcar como hecho (la casilla no aparece): todavía no corresponde.

### 2.3 Orden de presentación
1. Ítems `VENCIDO` y `ACTUAL` marcados como hechos, luego `VENCIDO` sin hacer → **antes** del marcador.
2. **Marcador "Usted está aquí"**.
3. `ACTUAL` sin hacer, después `FUTURO`.
4. Dentro de cada grupo, por el inicio del rango en el orden que entrega la API; si se reordena, solo con `rangoEdad.unidad` y `rangoEdad.minValor` (días antes que años) como **orden de lectura**, nunca para decidir el estado.

### 2.4 Accesibilidad de la línea de tiempo
- Estructura semántica: `<ol aria-label="Línea de tiempo de trámites de {alias}">` con un `<li>` por trámite; el marcador es un `<li>` propio.
- Cada chip de estado incluye el texto completo ("Plazo vencido"); el ícono es decorativo (`aria-hidden`).
- La casilla "Ya lo hicimos" es un `<input type="checkbox">` real con `<label>`, y el cambio se anuncia con una región `aria-live="polite"` ("Tarjeta de identidad marcada como hecha").
- Orden de tabulación = orden visual. Foco visible con `--sf-foco` (3 px, `outline-offset: 2px`).
- Estados vacíos y de error con mensaje humano y acción: "Agregue el primer perfil para ver su línea de tiempo".
- Carga: esqueleto con la forma del riel (sin parpadeos), nunca un spinner a pantalla completa.

## 3. Componentes base (reutilizables en toda la plataforma)
Mismos tokens en trámites, colegios, programas y gratuidad. Nombres de clase en español, coherentes con el proyecto:

| Componente | Clase / archivo | Regla |
|---|---|---|
| Botón primario / secundario / peligro | `button`, `.secundario`, `.peligro` | Un solo primario por vista |
| Tarjeta | `.tarjeta` | `--sf-superficie`, `--sf-radio-md`, `--sf-sombra-1` |
| Chip de estado | `.estado .estado-{visual}` | Ícono + texto; colores de la tabla 1.1 |
| Aviso | `.aviso`, `.aviso-{tipo}` | Borde izquierdo de 4 px + ícono |
| Campo | `label` + `input/select` | Etiqueta siempre visible (sin placeholder como etiqueta) |
| Tabla adaptable | `.tabla-contenedor` | En móvil (< 600 px) se convierte en lista de tarjetas |
| Selector de hijo | `.lista-perfiles` | Chips desplazables en móvil, lista lateral en escritorio |

Al migrar `globals.css`, conservar los nombres de clase existentes y cambiar solo sus valores a tokens `--sf-…`, para no romper componentes ni pruebas.

## Procedimiento paso a paso
1. **Delimitar** la pantalla o componente a crear/cambiar y el requerimiento (`RF-XX`) que atiende.
2. **Leer el contrato** (`src/contratos/api-v1.ts`): listar qué campos hay. Si la pantalla necesita un dato que no existe, aplicar la regla 2: reportar `BLOQUEADO_POR_CONTRATO`, no inventarlo.
3. **Tokens primero**: declarar o reutilizar tokens en `:root` de `globals.css`; ningún valor literal en componentes.
4. **Implementar mobile-first** en `src/app/_ui/` con componentes pequeños (`ResumenEstados`, `NodoTramite`, `MarcadorAqui`, `hechos.ts`, `estado-visual.ts`), sin lógica de negocio.
5. **Verificar en navegador** a 375 px y a 1280 px (vista previa del proyecto): marcador visible, vencidos resaltados, chulo en hechos, foco visible al tabular.
6. **Ejecutar las verificaciones** de la sección siguiente y adjuntar su salida.
7. **Auditar** con el checklist y entregar el reporte.

## Verificaciones automáticas
```bash
npm run lint
npm run typecheck
npm run lint:arch
npm run ui:audit                      # auditor de esta skill: PASS / FAIL con regla, archivo:línea y corrección
npx vitest run --config vitest.config.mts tests/unit/ui   # pruebas de la UI y del auditor
```

`npm run ui:audit` (`scripts/auditar-ui.ts`) revisa `src/app/**` (sin `src/app/api/**`, que audita `layer-boundary-guard`):

| Regla | Severidad | Qué detecta |
|---|---|---|
| `UI-01` | `CRITICO` | Cálculos con `Date`, `edadDias`, `edadAnios`, `minValor` o `maxValor`, o un `estado` del motor asignado a mano |
| `UI-02` | `BAJO` | Color literal (hex, `rgb()`, `hsl()`) fuera de `:root` en `globals.css` |
| `UI-03` | `MEDIO` | Estilo en línea `style={{…}}` (riesgo de estado solo por color) |
| `UI-04` | `CRITICO` | `alias` o marcas de "hecho" en un archivo que llama a `fetch` o en los argumentos de `api.…(…)` |
| `UI-05` | `MEDIO` | Par de tokens texto/fondo con contraste < 4,5:1 o token faltante |

Un uso legítimo se marca con `// auditoria-ui: permitido <motivo>` en la línea o en la anterior; una persona revisa el motivo en el reporte. El auditor no reemplaza el checklist: no ve el navegador (desbordes, foco, áreas táctiles) ni si un ícono acompaña al texto.

## Checklist de auditoría obligatoria
1. **Consistencia visual**
   - Todos los colores, fuentes, tamaños, radios y sombras salen de tokens `--sf-…` de `globals.css`.
   - Solo dos familias tipográficas (`Plus Jakarta Sans`, `Fraunces`) y la escala definida.
   - Los estados usan exactamente los colores, íconos y etiquetas de la tabla 1.1 en todas las pantallas.
2. **Línea de tiempo**
   - Existe el marcador "Usted está aquí" con la edad que entrega la API y `aria-current="step"`.
   - `VENCIDO` resaltado (borde y chip rojos + ícono + texto).
   - Hechos con chulo ✓ y la marca guardada solo en `localStorage`, validada con `zod`, borrada con el perfil.
   - No aparece ningún estado que el motor no entregue (no hay "próximo").
3. **Sin reglas de negocio en la UI** (`RF-02`, `RF-06`): ningún cálculo de edad, fecha o rango decide un estado; la UI no reescribe `estado`.
4. **Privacidad (Ley 1581)**: ni `alias` ni marcas de "hecho" en solicitudes, logs, URLs o eventos; nada de documentos ni datos de salud en pantalla más allá del nombre del trámite.
5. **Móvil**: sin desplazamiento horizontal a 375 px; áreas táctiles ≥ 44 px; texto de lectura ≥ 16 px; tablas convertidas en tarjetas.
6. **Accesibilidad (WCAG 2.2 AA)**: contraste ≥ 4,5:1, estado nunca solo por color, foco visible, `prefers-reduced-motion` respetado, estructura `<ol>/<li>`, región `aria-live` en cambios.
7. **Arquitectura**: `npm run lint:arch` y `npm run typecheck` en verde; sin dependencias de UI nuevas sin ADR.

## Formato del reporte
1. **Resumen**: pantallas/componentes tocados, `RF-XX`, comandos ejecutados, estado global `PASS` / `FAIL` / `BLOQUEADO_POR_CONTRATO`.
2. **Hallazgos**: tabla `regla | archivo:línea | evidencia | corrección sugerida`, con severidad `CRITICO` (regla de negocio en UI, PII en red), `MEDIO` (estado solo por color, contraste insuficiente, desborde en móvil), `BAJO` (valor literal fuera de tokens, espaciado fuera de escala).
3. **Evidencia visual**: capturas o descripción verificada a 375 px y 1280 px.
4. **Cambios de contrato pendientes**: campos que la UI necesita y no existen, con el camino `ddd-to-bdd-impact → spec-rtm-auditor → api-contract-sync`.
5. **Siguiente paso** y si requiere confirmación humana.

## Prueba de validación de la skill (automatizada)
`tests/unit/ui/auditar-ui.test.ts` copia `src/app` a un directorio temporal, siembra **una** violación por caso y exige la regla y severidad exactas (el repositorio nunca se modifica):

1. Calcular "próximo" en `LineaDeTiempo.tsx` con `item.rangoEdad.minValor - edadAnios <= 1` → `UI-01 CRITICO`; asignar `estado: 'VENCIDO'` a mano → `UI-01 CRITICO`.
2. `style={{ color: '#d32f2f' }}` en la tarjeta del trámite → `UI-02 BAJO` + `UI-03 MEDIO`.
3. Importar `useHechos` en `cliente-api.ts` o enviar `alias` en `api.lineaDeTiempo(…)` → `UI-04 CRITICO`.
4. Bajar el contraste de un par de estado (incluido un caso en la frontera, 3,86:1) o borrar un token → `UI-05 MEDIO`.
5. Color literal en `globals.css` fuera de `:root` → `UI-02 BAJO`; quitar una marca `auditoria-ui: permitido` → el hallazgo reaparece.

Además, la línea base exige `PASS` sobre el código real, y `tests/unit/ui/estado-visual.test.ts` y `hechos.test.ts` prueban la traducción de estados (incluida una propiedad con fast-check: el estado visual no depende del rango de edad) y el almacenamiento local de las marcas. Las pruebas se validaron con mutación: romper el auditor o la lógica hace fallar al menos una prueba. Registrar cada corrida real en `skills/revision-humana.md`.
