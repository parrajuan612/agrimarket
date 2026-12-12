/* Recorrido cognitivo SIMULADO con tres perfiles. No es una prueba con personas.
 * Ejecuta las tareas con toques táctiles en un celular de 390 px, con la letra agrandada según el perfil,
 * y mide: si se completa, toques y textos escritos, botones pequeños, textos cortados y desplazamiento horizontal.
 * Uso: node scripts/simulacion-perfiles.mjs [URL] [carpeta de capturas]   (por defecto un servidor local) */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const URL = process.argv[2] || 'http://localhost:3189';
const CAPTURAS = process.argv[3];
const PERFILES = [
  { id: 'A', nombre: 'Adulto mayor (63), ve poco y es poco ágil con el celular', escala: 2 },
  { id: 'B', nombre: 'Adulta (56), usa bien el celular pero ve poco', escala: 1.5 },
  { id: 'C', nombre: 'Adulta joven (35), nativa digital', escala: 1 },
];
const TOKENS = ['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl'];

/** Multiplica los tamaños de texto reales de los tokens, también en el tema del productor. */
const scriptEscala = (e) => `
  document.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    const reglas = [];
    for (const hoja of document.styleSheets) { let r; try { r = hoja.cssRules; } catch { continue; }
      for (const regla of r) if (regla.style && /^(:root|body\\.tema-productor|\\.tema-productor|\\[data-tema)/.test(regla.selectorText || '')) {
        const dec = [...regla.style].filter((p) => /^--texto-/.test(p)).map((p) => { const v = parseFloat(regla.style.getPropertyValue(p)); return v ? p + ':' + (v * ${e}) + 'px' : ''; }).filter(Boolean).join(';');
        if (dec) reglas.push(regla.selectorText + '{' + dec + '}'); } }
    s.textContent = reglas.join('\\n'); document.head.append(s);
  });`;

function auditoria() {
  const visible = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none'; };
  const etiqueta = (e) => (e.innerText || e.getAttribute('aria-label') || e.id || e.name || e.tagName).trim().slice(0, 40);
  const objetivos = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=button]')].filter(visible);
  const rects = objetivos.map((e) => { const r = (e.closest('label') && e.matches('input[type=radio],input[type=checkbox]') ? e.closest('label') : e).getBoundingClientRect(); return { e, r }; });
  const pequenos = rects.filter(({ r }) => r.height < 44 || r.width < 44).map(({ e, r }) => `${etiqueta(e)} (${Math.round(r.width)}×${Math.round(r.height)})`);
  const cortados = [...document.querySelectorAll('main *, header *, nav *')].filter((e) => visible(e) && e.children.length === 0 && e.textContent.trim()
    && (e.scrollWidth > e.clientWidth + 1 || (getComputedStyle(e).overflow === 'hidden' && e.scrollHeight > e.clientHeight + 1))).map((e) => etiqueta(e));
  let minLetra = 99;
  for (const e of document.querySelectorAll('main *, header *, nav *')) if (visible(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) minLetra = Math.min(minLetra, parseFloat(getComputedStyle(e).fontSize));
  return { desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth, pequenos: [...new Set(pequenos)], cortados: [...new Set(cortados)], minLetra };
}

async function ejecutar(browser, perfil) {
  const resultado = { perfil: perfil.id, nombre: perfil.nombre, escala: perfil.escala, tareas: [] };
  const abrir = async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-CO', timezoneId: 'America/Bogota' });
    if (perfil.escala !== 1) await ctx.addInitScript(scriptEscala(perfil.escala));
    return ctx.newPage();
  };
  let cuenta;
  const tocar = async (loc) => { cuenta.toques++; await loc.tap({ timeout: 8000 }); };
  const marcar = async (loc) => { cuenta.toques++; await loc.check({ timeout: 8000 }); };
  const escribir = async (loc, texto) => { cuenta.textos += String(texto).length; await loc.fill(String(texto)); };
  const ingresar = async (page, celular) => {
    await page.goto(`${URL}/login.html`);
    await escribir(page.locator('#celular'), celular);
    await tocar(page.locator('#form-celular [type=submit]'));
    await page.locator('#form-otp').waitFor();
    for (const [i, n] of [...'1234'].entries()) await escribir(page.locator(`#otp-${i + 1}`), n);
    await tocar(page.locator('#form-otp [type=submit]'));
    await page.waitForURL(/(productor|consumidor)\/panel/);
  };
  const tarea = async (id, texto, page, cuerpo) => {
    cuenta = { toques: 0, textos: 0 };
    const r = { id, texto, exito: true, error: null };
    const auditorias = [];
    const antes = Date.now();
    try { await cuerpo((n) => page.evaluate(auditoria).then((a) => auditorias.push({ pantalla: n, ...a }))); }
    catch (e) { r.exito = false; r.error = e.message.split('\n').find((l) => l.trim()).slice(0, 200); }
    Object.assign(r, cuenta, { auditorias, ms: Date.now() - antes });
    resultado.tareas.push(r);
    return r;
  };
  const foto = async (page, nombre) => { if (CAPTURAS) await page.screenshot({ path: `${CAPTURAS}/sim-${perfil.id}-${nombre}.png`, fullPage: true }); };

  await fetch(`${URL}/api/demo/reiniciar`, { method: 'POST' });
  const c = await abrir();
  const p = await abrir();

  await tarea('T1', 'Ingresar como comprador con el celular y el código', c, async (aud) => {
    await ingresar(c, '3105551234'); await aud('panel del comprador'); await foto(c, 'panel');
  });
  await tarea('T2', 'Encontrar un viaje y abrir su detalle', c, async (aud) => {
    await c.goto(`${URL}/consumidor/viajes.html`); await aud('viajes');
    await tocar(c.getByRole('link', { name: /Fusagasugá/ }).first()); await c.locator('#st-papa').waitFor(); await aud('detalle del viaje'); await foto(c, 'detalle');
  });
  await tarea('T3', 'Reservar 3 kg de papa y obtener el código', c, async (aud) => {
    await escribir(c.locator('#st-papa'), 3); await c.locator('#st-papa').blur();
    await tocar(c.locator('[data-agregar="papa"]')); await c.goto(`${URL}/consumidor/carrito.html`); await aud('carrito');
    await c.goto(`${URL}/consumidor/checkout.html`); await marcar(c.locator('input[value="norte"]')); await marcar(c.locator('input[value="contra-entrega"]')); await aud('checkout'); await foto(c, 'checkout');
    await tocar(c.locator('#confirmar')); await c.getByRole('heading', { name: '¡Reserva confirmada!' }).waitFor({ timeout: 8000 }); await aud('confirmación'); await foto(c, 'confirmacion');
  });
  await tarea('T4', 'Encontrar la reserva en "Mis reservas"', c, async (aud) => {
    await c.goto(`${URL}/consumidor/panel.html`); await tocar(c.getByRole('link', { name: /Mis reservas/ }).first());
    await c.waitForURL(/reservas/); await c.locator('[data-cancelar]').first().waitFor({ timeout: 8000 }); await aud('mis reservas'); await foto(c, 'reservas');
  });
  await tarea('T5', 'Pedir más kilos de los que quedan y entender el aviso', c, async (aud) => {
    const o = await (await fetch(`${URL}/api/auth/solicitar-codigo`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ destino: '3105550201' }) })).json();
    const { token } = await (await fetch(`${URL}/api/auth/ingresar`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ destino: '3105550201', codigo: '1234' }) })).json();
    await c.goto(`${URL}/consumidor/viaje-detalle.html?id=1`); await escribir(c.locator('#st-papa'), 60); await c.locator('#st-papa').blur();
    await tocar(c.locator('[data-agregar="papa"]'));
    await fetch(`${URL}/api/reservas`, { method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ viaje_id: 1, items: [{ viaje_producto_id: 1, kg: 60 }], metodo_pago: 'contra_entrega', entrega: { tipo: 'punto', punto: 'norte' } }) });
    await c.goto(`${URL}/consumidor/checkout.html`); await marcar(c.locator('input[value="norte"]')); await marcar(c.locator('input[value="contra-entrega"]'));
    await tocar(c.locator('#confirmar')); await c.getByText(/Solo quedan/).waitFor({ timeout: 8000 }); await aud('aviso de kilos'); await foto(c, 'error-kg'); void o;
  });
  await tarea('T6', 'Productor: ingresar y publicar un viaje', p, async (aud) => {
    await ingresar(p, '3105550101'); await aud('panel del productor'); await foto(p, 'panel-productor');
    await p.goto(`${URL}/productor/nuevo-viaje.html`); await aud('nuevo viaje, paso 1');
    await tocar(p.locator('label.producto-selector', { hasText: 'Aguacate' })); await tocar(p.locator('#btn-siguiente')); await aud('paso 2'); await foto(p, 'nuevo-viaje');
    await tocar(p.locator('#btn-siguiente')); await escribir(p.locator('#origen'), 'Choachí'); await tocar(p.locator('#btn-siguiente'));
    await p.getByText('¡Tu viaje fue publicado!').waitFor({ timeout: 8000 }); await aud('viaje publicado');
  });
  await tarea('T7', 'Productor: marcar la llegada y activar una liquidación', p, async (aud) => {
    await p.goto(`${URL}/productor/mis-viajes.html`); await aud('mis viajes');
    await p.goto(`${URL}/productor/liquidar.html`);
    const ya = p.getByRole('button', { name: /Ya llegué/ }); if (await ya.count()) { await tocar(ya); const si = p.getByRole('button', { name: /^Sí/ }); await si.waitFor({ timeout: 5000 }).catch(() => {}); if (await si.count()) await tocar(si); }
    await p.locator('#activar').waitFor({ timeout: 8000 }); await aud('liquidar'); await foto(p, 'liquidar');
    await tocar(p.locator('#activar')); await tocar(p.getByRole('button', { name: 'Sí, activar' }));
    await p.getByRole('heading', { name: '¡Liquidación activada!' }).waitFor({ timeout: 8000 }); await aud('liquidación activada');
  });
  await c.context().close(); await p.context().close();
  return resultado;
}

const b = await chromium.launch({ channel: 'chrome' });
if (CAPTURAS) mkdirSync(CAPTURAS, { recursive: true });
const todos = [];
for (const perfil of PERFILES) todos.push(await ejecutar(b, perfil));
await b.close();
await fetch(`${URL}/api/demo/reiniciar`, { method: 'POST' });
writeFileSync(process.argv[4] || 'simulacion-perfiles.json', JSON.stringify(todos, null, 1));
for (const r of todos) {
  console.log(`\nPerfil ${r.perfil} · letra ×${r.escala} · ${r.nombre}`);
  for (const t of r.tareas) {
    const a = t.auditorias;
    console.log(`  ${t.id} ${t.exito ? 'OK ' : 'FALLA'} toques=${t.toques} letras=${t.textos} desborde=${Math.max(0, ...a.map((x) => x.desborde))} pequeños=${new Set(a.flatMap((x) => x.pequenos)).size} cortados=${new Set(a.flatMap((x) => x.cortados)).size} letraMin=${Math.min(...a.map((x) => x.minLetra))}px${t.error ? ' · ' + t.error : ''}`);
  }
}
