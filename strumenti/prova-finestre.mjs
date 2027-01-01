// Prova index.html in un browser: finestre, tastiera, colori e larghezze dello schermo. Tutti i dati sono inventati.
//   node strumenti/prova-finestre.mjs [msedge]     (senza «msedge» usa il Chromium di Playwright)
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const b = await chromium.launch(process.argv[2] ? { channel: process.argv[2] } : {});
const ok = t => console.log(`OK  ${t}`);
const p = await b.newPage({ locale: 'it-IT', viewport: { width: 1360, height: 860 } });
const errori = []; p.on('pageerror', e => errori.push(e.message));
await p.route('**/*', r => r.request().url().endsWith('/index.html') ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort());
await p.goto('https://prova.example/index.html');
await p.evaluate(() => {
  wizInit(); Object.assign(U.wiz, { sel: ['Reparto prova'], people: { 'Reparto prova': 'Anna Neri\nLuca Verdi\nSara Blu\nPiero Rosa' }, start: '2026-12-01', step: 4 }); render(); wizFinish(true);
  U.y = 2026; U.m = 11; U.rep = S.reparti[0].id; render();
});
const vai = v => p.evaluate(v => { U.view = v; U.sel = null; render(); document.activeElement.blur(); }, v);
const persone = () => p.evaluate(() => S.persone.length);
const fuoco = () => p.evaluate(() => { const e = document.activeElement; return e.id || e.dataset.act || e.tagName; });
const dialogo = () => p.waitForFunction(() => !document.querySelector('#mback').hidden && document.querySelector('#mback').contains(document.activeElement));
const chiuso = () => p.waitForFunction(() => document.querySelector('#mback').hidden);

// incollare un elenco
await vai('personale');
await p.click('[data-act=pPaste]'); await dialogo();
assert.ok(await p.isVisible('#mArea'), 'casella per incollare');
await p.fill('#mArea', 'Nadia Bianchi\nCarlo Neri, Elsa Verdi'); await p.click('#mOk'); await chiuso();
assert.equal(await persone(), 7);
ok('incolla un elenco');

// conferme: Invio preme il pulsante su cui si è; all'apertura di un'eliminazione si è su «Annulla»
await p.click('[data-act=pDel]'); await dialogo();
assert.equal(await fuoco(), 'mCancel');
assert.ok(!await p.isVisible('#mArea'), 'niente casella nelle conferme');
await p.keyboard.press('Enter'); await chiuso(); assert.equal(await persone(), 7, 'Invio su Annulla');
await p.waitForFunction(() => document.activeElement.dataset.act === 'pDel');
await p.click('[data-act=pDel]'); await dialogo();
for (const atteso of ['mOk', 'mCancel', 'mOk']) { await p.keyboard.press('Tab'); assert.equal(await fuoco(), atteso, 'Tab resta nella finestra'); }
await p.keyboard.press('Enter'); await chiuso(); assert.equal(await persone(), 6, 'Invio su Elimina');
await p.evaluate(() => undoLast()); assert.equal(await persone(), 7);
await vai('codici'); await p.evaluate(() => { U.view = 'rotazioni'; render(); });
const prima = await p.evaluate(() => S.rotazioni.length);
await p.evaluate(() => { ACT.rotNew(); }); await dialogo();
await p.fill('#mInput', 'Prova'); await p.keyboard.press('Enter'); await chiuso();
assert.equal(await p.evaluate(() => S.rotazioni.length), prima + 1, 'Invio nella casella conferma');
await p.evaluate(() => { undoLast(); U.rotId = null; });
ok('conferme e tasto Invio');

// finestre basse: i pulsanti restano in vista
for (const [v, a] of [['personale', 'scheda'], ['turni', 'periodo']]) {
  await p.setViewportSize({ width: 900, height: 400 }); await vai(v);
  await p.evaluate(a => document.querySelector(`#main [data-act=${a}]`).click(), a);
  await p.waitForFunction(() => document.querySelector('#sForm').contains(document.activeElement));
  const [su, pul, alto, campo] = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); return [r('#sForm').top, r('#sForm .row:last-child .btn.pri').bottom, innerHeight, document.activeElement.getBoundingClientRect().bottom <= r('#sForm > .row:last-child').top]; });
  assert.ok(su >= 0 && pul <= alto, `${a}: pulsanti in vista`); assert.ok(campo, `${a}: campo non coperto`);
  await p.keyboard.press('Escape'); assert.ok(await p.evaluate(() => document.querySelector('#sback').hidden));
}
ok('finestre basse');

// griglia con la sola tastiera
await p.setViewportSize({ width: 1360, height: 860 }); await vai('turni');
await p.focus('#cerca'); await p.keyboard.press('Tab');
const sel = () => p.evaluate(() => { const t = document.activeElement; return t.matches('td.c.sel') ? [S.persone.findIndex(x => x.id === t.dataset.p), +t.dataset.k.slice(8)] : null; });
const [r0, g0] = await sel();
await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown');
assert.deepEqual(await sel(), [r0 + 1, g0 + 1]);
await p.keyboard.press('Enter'); assert.equal(await fuoco(), 'pick');
await p.keyboard.press('ArrowRight'); await p.keyboard.press('Escape');
assert.deepEqual(await sel(), [r0 + 1, g0 + 1], 'Esc torna alla cella');
await p.keyboard.press('Enter'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter');
assert.deepEqual(await sel(), [r0 + 1, g0 + 1], 'dopo la scelta si resta sulla cella');
assert.equal(await p.evaluate(() => cell(U.sel.pid, U.sel.k) === S.codici[1].id), true, 'codice scelto');
await p.keyboard.press('n'); assert.deepEqual(await sel(), [r0 + 1, g0 + 2], 'la sigla passa al giorno dopo');
await p.keyboard.press('Shift+Tab'); assert.equal(await fuoco(), 'cerca');
await p.focus('[data-act=mNext]'); await p.keyboard.press('Enter'); assert.equal(await fuoco(), 'mNext', 'il fuoco resta sul pulsante');
await p.focus('[data-act=rotGrid]'); await p.keyboard.press('Enter'); assert.ok(await p.evaluate(() => document.querySelector('#pop').contains(document.activeElement)), 'menu');
await p.keyboard.press('Escape'); assert.equal(await fuoco(), 'rotGrid');
// col mouse resta come prima: clic, sigla, sigla
await p.evaluate(() => { U.y = 2026; U.m = 11; U.sel = null; render(); });
await p.click('.g td.c >> nth=0'); await p.keyboard.press('n'); await p.keyboard.press('p');
assert.equal(await p.evaluate(() => [1, 2].map(g => codeById(cell(S.persone[0].id, ymd(2026, 11, g))).k).join('')), 'NP');
assert.ok(await p.evaluate(() => document.querySelector('#tip').hidden), 'niente suggerimento mentre si scrive');
// gomma e ricerca
await vai('turni'); await p.click('[data-act=erase]'); await p.focus('#cerca'); await p.keyboard.press('Tab'); await p.keyboard.press('Enter');
assert.equal(await p.evaluate(() => cell(U.sel.pid, U.sel.k)), null, 'gomma con Invio'); await p.keyboard.press('Escape');
await vai('turni'); await p.fill('#cerca', 'luca'); await p.keyboard.press('Tab');
assert.equal((await sel())[0], 1, 'con la ricerca si entra nella riga che si vede'); await p.evaluate(() => { U.cerca = ''; });
// rotazioni
await vai('rotazioni'); await p.focus('td.rc[tabindex="0"]'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter');
assert.equal(await p.evaluate(() => { const t = document.activeElement; return t.dataset.i + curVer(curRot()).rows[0].w[0][1]; }), '1' + await p.evaluate(() => restCode().id));
ok('tastiera');

// sabato, Smonto e Riposo si distinguono, e le sigle si leggono
for (const schema of ['light', 'dark']) {
  await p.emulateMedia({ colorScheme: schema }); await vai('turni');
  const c = await p.evaluate(() => {
    const x = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    const lum = c => { x.fillStyle = c; x.fillRect(0, 0, 1, 1); const f = [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
    const cr = (a, b) => { const [m, n] = [lum(a), lum(b)].sort((p, q) => q - p); return (m + .05) / (n + .05); };
    const st = (css, k) => { const s = document.createElement('span'); s.style.cssText = css; document.body.append(s); const v = getComputedStyle(s)[k]; s.remove(); return v; };
    const v = n => st(`color:var(${n})`, 'color'), chip = c => [st(chipStyle(c), 'backgroundColor'), st(chipStyle(c), 'color')], riposi = S.codici.filter(c => c.type === 'riposo').map(c => chip(c)[0]);
    return { sigle: Math.min(...S.codici.map(c => cr(...chip(c)))), riposi: cr(...riposi), sabato: cr(v('--we'), v('--panel')), testata: cr(v('--muted'), v('--we')), fuoco: cr(v('--fuoco'), v('--panel')) };
  });
  console.log('   ', schema, JSON.stringify(c));
  assert.ok(c.sigle >= 4.5 && c.riposi >= 1.25 && c.sabato >= 1.25 && c.testata >= 4.5 && c.fuoco >= 3, schema);
}
ok('colori');

// larghezze: barra su una riga, o due nelle finestre strette, e niente scorrimento della pagina
await p.emulateMedia({ colorScheme: 'light' });
for (const w of [1440, 1280, 1181, 1180, 1024, 768, 480]) {
  await p.setViewportSize({ width: w, height: 800 }); await vai('turni');
  const [alta, oltre] = await p.evaluate(() => [document.querySelector('.head').offsetHeight, document.documentElement.scrollWidth - innerWidth]);
  console.log('   ', w, alta); assert.ok(alta <= (w > 1000 ? 75 : 120) && oltre <= 0, `larghezza ${w}: barra ${alta}`);
}
await p.click('.piu'); await p.click('#pop [data-f=erase]'); assert.ok(await p.isVisible('.head [data-act=erase]'), 'la gomma attiva resta in vista');
ok('larghezze');
assert.deepEqual(errori, []);
await b.close();
