// Prueba de la app en navegador (Edge) para la guía de uso.
// Uso: [MODO=gemini|extractivo] [URL=http://localhost:3400/] node e2e-guia.mjs <carpeta-capturas>
// MODO debe coincidir con el modo efectivo de la app: cambia lo que se espera de C09 y C10.
// Desde 2026-12-07 recorre la línea de tiempo rediseñada (skill frontend-design-system, IA-08).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const CAPTURAS = process.argv[2];
const URL = process.env.URL ?? 'http://localhost:3400/';
const GEMINI = (process.env.MODO ?? 'gemini') === 'gemini';
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: 'es-CO' });
const errores = [];
page.on('pageerror', (e) => errores.push(e.message));
page.on('response', (r) => r.status() >= 400 && errores.push(`${r.status()} ${r.url()}`));
const api = [];
page.on('request', (r) => r.url().includes('/api/v1/') && api.push({ url: r.url(), body: r.postData() }));

const casos = [];
function caso(id, descripcion, esperado, obtenido, ok) {
  casos.push({ id, descripcion, esperado, obtenido, ok });
  process.stdout.write(`${ok ? 'OK   ' : 'FALLA'} ${id} | ${obtenido}\n`);
}
const foto = (nombre, completa = true) =>
  page.screenshot({ path: join(CAPTURAS, nombre), fullPage: completa });

async function agregar(alias, fecha, sexo, municipio, codigo) {
  if (await page.getByRole('button', { name: 'Agregar hijo' }).isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'Agregar hijo' }).click();
  }
  await page.getByLabel('Alias (cómo lo llama usted)').fill(alias);
  await page.getByLabel('Fecha de nacimiento').fill(fecha);
  await page.getByLabel(sexo === 'F' ? 'Femenino' : 'Masculino').check();
  await page.getByLabel('Municipio de residencia').fill(municipio);
  await page.getByRole('option').filter({ hasText: codigo }).getByRole('button').click();
  await page.getByRole('button', { name: 'Agregar', exact: true }).click();
  await page.getByRole('heading', { name: 'Línea de tiempo de trámites' }).waitFor();
  await page.waitForTimeout(300);
}
const tramites = async () =>
  (await page.locator('.linea .paso:not(.paso-aqui)').allInnerTexts()).map((t) =>
    t.split('\n').filter((l) => l.trim()).slice(0, 2).join(' '),
  );
const estadoDe = async (texto) => (await tramites()).find((t) => t.includes(texto)) ?? '(no aparece)';

await page.goto(URL);
await page.evaluate(() => localStorage.clear());
await page.reload();
// La bienvenida y el aviso de almacenamiento (2026-12-07) tapan el formulario en la primera visita.
await page.locator('.bienvenida').waitFor();
await page.keyboard.press('Escape');
await page.getByRole('button', { name: 'Entendido' }).click();
await foto('01-inicio.png', false);

// --- Caso 1: hijo de 18 años en Medellín ---
await agregar('Hijo A', '2008-06-01', 'M', 'medellin', '05001');
const militar = await estadoDe('situación militar');
const cedula = await estadoDe('Cédula');
caso('C01', 'Hijo de 18 años (masculino, Medellín): situación militar y cédula', 'Hágalo ahora (ACTUAL) en ambos', `${militar} · ${cedula}`, /Hágalo ahora/.test(militar) && /Hágalo ahora/.test(cedula));
const marcador = page.locator('#hoy');
const textoMarcador = (await marcador.innerText()).replace(/\n/g, ' ');
caso('C23', 'Línea de tiempo: marcador "Usted está aquí" con la edad del motor', 'Marcador con 18 años y aria-current="step"', `${textoMarcador}, aria-current=${await marcador.getAttribute('aria-current')}`, /Usted está aquí/i.test(textoMarcador) && /18 años/.test(textoMarcador) && (await marcador.getAttribute('aria-current')) === 'step');
const liCedula = page.locator('.linea .paso', { hasText: 'Cédula' });
await liCedula.getByLabel('Ya lo hicimos').check();
await page.waitForTimeout(300);
const cedulaHecha = await estadoDe('Cédula');
const hechosGuardados = await page.evaluate(() => localStorage.getItem('siembra-futuro:hechos:v1') ?? '');
const contadorHechos = (await page.locator('.contador-hecho').innerText()).replace(/\n/g, ' ');
caso('C24', 'Marcar la cédula como "Ya lo hicimos"', 'Chulo "Hecho", contador de hechos en 1 y marca solo en localStorage', `${cedulaHecha} · contador: ${contadorHechos} · localStorage: ${hechosGuardados}`, /Hecho/.test(cedulaHecha) && /1 Hechos/.test(contadorHechos) && hechosGuardados.includes('CEDULA'));
await page.locator('section[aria-labelledby="titulo-tramites"]').screenshot({ path: join(CAPTURAS, '11-linea-de-tiempo.png') });
const colegiosA = await page.locator('section', { hasText: 'Colegios por puntaje Saber 11' }).innerText();
caso('C02', 'Hijo de 18 años: colegios fuera de rango', 'Aviso "aplica de 3 a 17 años"', colegiosA.replace(/\n/g, ' '), colegiosA.includes('3 a 17'));
await page.locator('#titulo-programas').waitFor();
await page.locator('table').first().waitFor();
caso('C03', 'Hijo de 18 años: educación superior y Gratuidad visibles', 'Bloques activos', `programas: ${await page.locator('#titulo-programas').isVisible()}, gratuidad: ${await page.locator('#titulo-gratuidad').isVisible()}`, await page.locator('#titulo-gratuidad').isVisible());
await foto('02-hijo-18-medellin.png');

// --- Gratuidad ---
const evaluar = async ({ sector, titulo = '', sisben = '', estrato = '', priorizado = '' }) => {
  await page.getByLabel('Sector de la institución a la que aspira').selectOption(sector);
  await page.getByLabel('¿Ya tiene título profesional universitario?').selectOption(titulo);
  await page.getByLabel('Grupo del Sisbén IV del hogar').selectOption(sisben);
  await page.getByLabel('Estrato de la vivienda').selectOption(estrato);
  await page.locator('[id$="-priorizado"]').selectOption(priorizado);
  await page.getByRole('button', { name: 'Evaluar' }).click();
  await page.locator('.resultado-gratuidad').waitFor();
  await page.waitForTimeout(500);
  return (await page.locator('.resultado-gratuidad .estado').first().innerText()).trim();
};
const g = [
  ['C04', 'Oficial, sin título, Sisbén B', { sector: 'OFICIAL', titulo: 'no', sisben: 'B' }, 'ELEGIBLE'],
  ['C05', 'Institución privada', { sector: 'PRIVADO', titulo: 'no', sisben: 'B' }, 'NO ELEGIBLE'],
  ['C06', 'Oficial, sin responder lo demás', { sector: 'OFICIAL' }, 'REQUIERE VERIFICACION'],
  ['C07', 'Oficial, sin título, Sisbén D y estrato 2 (Art. 11 v8, numeral 3)', { sector: 'OFICIAL', titulo: 'no', sisben: 'D', estrato: '2' }, 'ELEGIBLE'],
  ['C08', 'Oficial, sin título, Sisbén D, estrato 4, no priorizado', { sector: 'OFICIAL', titulo: 'no', sisben: 'D', estrato: '4', priorizado: 'no' }, 'NO ELEGIBLE'],
];
const norm = (s) => s.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/_/g, ' ');
for (const [id, d, entrada, esperado] of g) {
  const obtenido = await evaluar(entrada);
  caso(id, `Gratuidad — ${d}`, esperado, obtenido, norm(obtenido) === esperado);
  if (id === 'C07') {
    await page.locator('#titulo-gratuidad').scrollIntoViewIfNeeded();
    await foto('03-gratuidad-estrato.png');
  }
}

// --- Explicar con Gemini ---
async function explicar(contenedor, nombre) {
  const boton = contenedor.getByRole('button', { name: /^Explicar/ });
  const inicio = Date.now();
  await boton.click();
  await contenedor.locator('.explicacion blockquote, .explicacion .aviso').first().waitFor({ timeout: 15000 });
  const ms = Date.now() - inicio;
  const texto = await contenedor.locator('.explicacion').innerText();
  return { ms, texto, conResumen: texto.includes('Resumen en lenguaje claro'), nombre };
}
await evaluar({ sector: 'OFICIAL' });
const resGratuidad = page.locator('.resultado-gratuidad');
const eg = await explicar(resGratuidad, 'Gratuidad');
// Modo extractivo: sin resumen, pero con la cita del artículo y sin aviso de degradación.
const resumenEsperado = (e) => (GEMINI ? e.conResumen : !e.conResumen && !/El resumen automático/.test(e.texto));
const citaGratuidadLimpia = /Art[ií]culo 11\. Requisitos de acceso/.test(eg.texto) && !/__|REQUISITOS DE ACCESO/.test(eg.texto);
caso('C09', `Explicar Gratuidad (REQUIERE VERIFICACION), modo ${GEMINI ? 'Gemini' : 'extractivo'}`, `${GEMINI ? 'Resumen + ' : ''}cita literal limpia del Art. 11 + estado intacto`, `${eg.conResumen ? 'con resumen' : 'sin resumen'}, ${eg.ms} ms, cita limpia: ${citaGratuidadLimpia}, estado: ${/REQUIERE VERIFICACION/.test(eg.texto)}`, resumenEsperado(eg) && citaGratuidadLimpia && /REQUIERE VERIFICACION/.test(eg.texto));
await resGratuidad.scrollIntoViewIfNeeded();
await foto('04-explicacion-gratuidad.png');

const liMilitar = page.locator('.linea .paso', { hasText: 'situación militar' });
const em = await explicar(liMilitar, 'Situación militar');
const afirmaCumplimiento = /cumple con|está al día|ya (definió|realizó)/i.test(em.texto);
caso('C10', `Explicar situación militar (ACTUAL), modo ${GEMINI ? 'Gemini' : 'extractivo'}`, `${GEMINI ? 'Resumen sin afirmar que ya se cumplió + ' : ''}cita Ley 1861 Art. 11`, `${em.conResumen ? 'con resumen' : 'sin resumen'}, ${em.ms} ms, afirma cumplimiento: ${afirmaCumplimiento}`, resumenEsperado(em) && !afirmaCumplimiento && /Ley 1861/.test(em.texto));
await liMilitar.scrollIntoViewIfNeeded();
await foto('05-explicacion-militar.png', false);
// Repetición: cerrar y volver a abrir (debe salir de la caché del servidor)
await liMilitar.getByRole('button', { name: /Ocultar explicación/ }).click();
const em2 = await explicar(liMilitar, 'Situación militar (repetida)');
caso('C11', 'Repetir la explicación de situación militar', 'Mismo resumen, desde la caché', `${em2.ms} ms (antes ${em.ms} ms), mismo texto: ${em2.texto === em.texto}`, em2.texto === em.texto && em2.ms <= em.ms);

const liPai = page.locator('.linea .paso', { hasText: 'vacunación' });
const ep = await explicar(liPai, 'PAI');
caso('C12', 'Explicar vacunación PAI (sin texto normativo indexado)', 'Aviso + enlace oficial, sin resumen', ep.texto.replace(/\n/g, ' ').slice(0, 140), !ep.conResumen && /No hay texto normativo descargado/.test(ep.texto));

// --- Hija de 18 años ---
await agregar('Hija B', '2008-06-01', 'F', 'medellin', '05001');
caso('C13', 'Hija de 18 años (femenino): situación militar', 'No aparece', await estadoDe('situación militar'), (await estadoDe('situación militar')) === '(no aparece)');

// --- Bebé: registro civil dentro y fuera de los 30 días ---
const haceDias = (n) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(Date.now() - n * 86_400_000);
await agregar('Bebé C', haceDias(27), 'F', 'bogota', '11001');
const rc27 = await estadoDe('Registro civil');
await foto('06-bebe-27-dias.png');
await page.getByRole('button', { name: 'Editar' }).click();
await page.getByLabel('Fecha de nacimiento').fill(haceDias(32));
await page.getByRole('button', { name: 'Guardar cambios' }).click();
await page.getByRole('heading', { name: 'Línea de tiempo de trámites' }).waitFor();
await page.waitForTimeout(500);
const rc32 = await estadoDe('Registro civil');
caso('C14', 'Bebé: registro civil dentro y fuera de los 30 días', 'Hágalo ahora (ACTUAL) → Plazo vencido (VENCIDO)', `${rc27} → ${rc32}`, /Hágalo ahora/.test(rc27) && /Plazo vencido/.test(rc32));

// --- Hijo de 10 años en Bogotá ---
await agregar('Hijo D', '2016-03-15', 'M', '11001', '11001');
await page.locator('#titulo-colegios').waitFor();
await page.locator('table tbody tr').first().waitFor();
const filas = (await page.locator('section:has(#titulo-colegios) tbody tr').allInnerTexts()).map((t) => t.split('\t'));
const puntajes = filas.map((f) => Number(f[3]));
const ordenado = puntajes.every((p, i) => i === 0 || puntajes[i - 1] >= p);
const avisoD = await page.locator('section:has(#titulo-colegios) .aviso').innerText();
caso('C15', 'Hijo de 10 años en Bogotá: colegios', 'Ordenados por puntaje + aviso de dataset histórico', `${filas.length} en la página, ordenados: ${ordenado}, primero: ${filas[0]?.[1]} (${filas[0]?.[3]})`, ordenado && /kgxf-xxbe/.test(avisoD));
const superiorD = await page.locator('section', { hasText: 'Educación superior, Gratuidad' }).innerText();
caso('C16', 'Hijo de 10 años: educación superior', 'Etapa futura (desde los 15 años)', superiorD.replace(/\n/g, ' '), /desde los 15 años/.test(superiorD));
await foto('07-hijo-10-bogota.png');

// --- San José del Guaviare, 16 años ---
await agregar('Hija E', '2010-02-01', 'F', 'guaviare', '95001');
await page.locator('.destacados').waitFor();
const dest = (await page.locator('.destacados').innerText())
  .split('\n')
  .filter((l) => /Técnicos y tecnológicos|Virtuales y a distancia/.test(l))
  .join(' | ');
caso('C17', 'Hija de 16 años en San José del Guaviare: oferta destacada', 'Técnicos/tecnológicos y virtuales/a distancia', dest, /Técnicos y tecnológicos en el municipio \(\d+\)/.test(dest) && /Virtuales y a distancia \(\d+\)/.test(dest));
await page.getByLabel('Sector', { exact: true }).selectOption('OFICIAL');
await page.waitForTimeout(800);
const sectores = [...new Set(await page.locator('section:has(#titulo-programas) > .tabla-contenedor tbody tr td:nth-child(5)').allInnerTexts())];
caso('C18', 'Filtro por sector Oficial', 'Solo programas oficiales', sectores.join(', '), sectores.length === 1 && sectores[0] === 'Oficial');
await foto('08-guaviare-destacados.png');

// --- Validación ---
await page.getByRole('button', { name: 'Agregar hijo' }).click();
await page.getByLabel('Alias (cómo lo llama usted)').fill('Futuro');
await page.getByLabel('Fecha de nacimiento').fill('2030-01-01');
await page.getByLabel('Femenino').check();
await page.getByLabel('Municipio de residencia').fill('medellin');
await page.getByRole('option').filter({ hasText: '05001' }).getByRole('button').click();
await page.getByRole('button', { name: 'Agregar', exact: true }).click();
await page.locator('.contenido p.error').first().waitFor();
const errorFecha = (await page.locator('.contenido .error').allInnerTexts()).join(' ');
caso('C19', 'Fecha de nacimiento futura', 'Error de validación, no se guarda', errorFecha, /posterior a la fecha de referencia/.test(errorFecha));
await foto('09-validacion-fecha-futura.png', false);

// --- Persistencia local ---
await page.getByRole('button', { name: 'Cancelar' }).click();
await page.reload();
await page.getByRole('heading', { name: 'Sus hijos' }).waitFor();
const guardados = await page.evaluate(() => JSON.parse(localStorage.getItem('siembra-futuro:perfiles:v1') ?? '[]').length);
caso('C20', 'Recargar la página', 'Los 5 perfiles siguen en el navegador', `${guardados} perfiles`, guardados === 5);
const hechosTrasRecarga = await page.evaluate(() => localStorage.getItem('siembra-futuro:hechos:v1') ?? '');
caso('C25', 'Recargar la página: marcas "Ya lo hicimos"', 'La marca de la cédula sigue en el navegador', hechosTrasRecarga, hechosTrasRecarga.includes('CEDULA'));

// --- Móvil ---
await page.setViewportSize({ width: 390, height: 844 });
await page.locator('#hoy').scrollIntoViewIfNeeded();
await page.evaluate(() => window.scrollBy(0, -220));
const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
caso('C26', 'Móvil (390 px): línea de tiempo', 'Sin desplazamiento horizontal', `${desborde} px de desborde`, desborde <= 0);
await foto('10-movil.png', false);

// --- Privacidad ---
const conAlias = api.filter((r) => /Hijo A|Hija B|Bebé C|Hijo D|Hija E|Futuro|alias|hechos/.test(decodeURIComponent(r.url) + (r.body ?? '')));
caso('C21', 'Privacidad: peticiones al servidor', '0 peticiones con el alias ni con marcas de "hecho"', `${api.length} peticiones, ${conAlias.length} con alias o marcas`, conAlias.length === 0);
const inesperados = errores.filter((e) => !/^400 .*linea-de-tiempo/.test(e));
caso('C22', 'Errores en el navegador', 'Solo el 400 esperado de la fecha futura', inesperados.length ? inesperados.join('; ') : 'ninguno inesperado', inesperados.length === 0);

writeFileSync(join(CAPTURAS, '..', 'resultados-e2e.json'), JSON.stringify({ fecha: new Date().toISOString(), casos }, null, 2));
process.stdout.write(`\n${casos.filter((c) => c.ok).length}/${casos.length} casos OK\n`);
await browser.close();
