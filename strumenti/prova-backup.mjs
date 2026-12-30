// Prova index.html in un browser: scelta della lingua e apertura dei backup, buoni, vecchi e rovinati. Tutti i dati sono inventati.
//   node strumenti/prova-backup.mjs [msedge]     (senza «msedge» usa il Chromium di Playwright)
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const b = await chromium.launch(process.argv[2] ? { channel: process.argv[2] } : {});
const ok = t => console.log(`OK  ${t}`);
async function apri(locale = 'it-IT', memoria = {}) {
  const c = await b.newContext({ locale });
  await c.route('**/*', r => r.request().url().endsWith('/index.html') ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort());
  const p = await c.newPage(); p.errori = [];
  p.on('pageerror', e => p.errori.push(e.message));
  await c.addInitScript(m => { if (!localStorage.length) for (const k in m) localStorage.setItem(k, m[k]); }, memoria);
  await p.goto('https://prova.example/index.html');
  return p;
}

// lingua. Dati senza lingua salvata = InTurno prima della 1.3, solo in italiano: resta in italiano
for (const [nome, locale, memoria, attesa] of [
  ['primo avvio, PC italiano', 'it-IT', {}, 'it'],
  ['primo avvio, PC inglese', 'en-US', {}, 'en'],
  ['primo avvio, PC tedesco', 'de-DE', {}, 'en'],
  ['dati di prima della 1.3, PC inglese', 'en-US', { 'inturno-v1': '{"v":1}' }, 'it'],
  ['scelto inglese, PC italiano', 'it-IT', { 'inturno-lang': 'en', 'inturno-v1': '{"v":1}' }, 'en'],
  ['scelto italiano, PC inglese', 'en-US', { 'inturno-lang': 'it' }, 'it'],
  ['lingua salvata non valida, PC inglese', 'en-US', { 'inturno-lang': 'xx' }, 'en'],
]) {
  const p = await apri(locale, memoria);
  assert.equal(await p.evaluate(() => LANG), attesa, nome);
  await p.context().close();
}
ok('lingua');

const giorno = '2026-12-01';
const base = o => ({ app: 'InTurno', v: 1, org: 'NUOVO', reparti: [{ id: 'r1', nome: 'Reparto prova', minimi: { cm: 1 } }],
  codici: [{ id: 'cm', k: 'M', label: 'Mattino', color: '#fde68a', from: '07:00', to: '14:00', type: 'turno' }, { id: 'cr', k: 'R', label: 'Riposo', color: '#f1f5f9', from: '', to: '', type: 'riposo' }],
  persone: [{ id: 'p1', nome: 'Anna Neri', reparti: ['r1'], ore: 36 }], turni: { p1: { [giorno]: 'cm' } }, rotazioni: [], ...o });
const settimana = ['cm', 'cm', 'cm', 'cm', 'cm', 'cr', 'cr'];
const rot = (v, o) => ({ id: 'x1', nome: 'Rot', rep: 'r1', from: '2026-12-01', to: '', opt: { fixed: true }, fill: [], versions: [{ id: 'v1', dal: '2026-12-01', start: '2026-11-30', weeks: 1, rows: [{ pid: 'p1', fill: true, w: [settimana] }], ...v }], ...o });
async function manda(p, dati) {
  await p.setInputFiles('#fileIn', []);
  await p.setInputFiles('#fileIn', { name: 'prova.json', mimeType: 'application/json', buffer: Buffer.from(typeof dati === 'string' ? dati : JSON.stringify(dati)) });
}
const visibile = p => p.waitForFunction(() => !document.querySelector('#mback').hidden);
const titolo = p => p.evaluate(() => document.querySelector('#mTitle').textContent);
const pagine = ['turni', 'rotazioni', 'statistiche', 'invio', 'saldi', 'personale', 'reparti', 'codici', 'impostazioni'];
async function apreTutto(p, nome) {
  for (const v of pagine) for (const vista of ['larga', 'totali']) await p.evaluate(([v, vista]) => { U.view = v; S.vistaTurni = vista; U.y = 2026; U.m = 11; render(); }, [v, vista]);
  await p.evaluate(() => { U.view = 'turni'; save(true); });
  await p.reload(); await p.waitForSelector('h1');
  assert.deepEqual(p.errori, [], nome);
}

for (const [nome, dati, controllo] of [
  ['di oggi', base({ rotazioni: [rot()] }), () => S.rotazioni.length === 1 && S.turni.p1['2026-12-01'] === 'cm'],
  ['1.0, rotazione a sequenza', base({ rotazioni: [{ id: 'x0', nome: 'Rotazione base', seq: ['cm', 'cm', 'cr'] }], festNo: undefined }), () => S.rotazioni[0].versions[0].rows.length === 1],
  ['senza i campi arrivati dopo', base({ rotazioni: undefined, reparti: [{ id: 'r1', nome: 'A' }], persone: [{ id: 'p1', nome: 'Anna' }], turni: {} }), () => S.persone.length === 1],
  ['con codici e persone eliminati', base({ turni: { p1: { [giorno]: 'tolto' }, tolta: { [giorno]: 'cm' } } }), () => S.org === 'NUOVO'],
  ['con la rotazione di un reparto eliminato', base({ rotazioni: [rot({}, { rep: 'tolto' })] }), () => S.rotazioni.length === 0],
  ['con numeri scritti come testo', base({ persone: [{ id: 'p1', nome: 'Anna', reparti: ['r1'], ore: '38', ferieIni: '' }] }), () => S.persone[0].ore === 38],
  ['senza versione', base({ v: 0 }), () => S.v === 1],
]) {
  const p = await apri();
  await manda(p, dati); await p.waitForFunction(() => S.setupDone);
  assert.ok(await p.evaluate(controllo), nome);
  await apreTutto(p, nome);
  assert.ok(await p.evaluate(controllo), `${nome}, dopo la riapertura`);
  await p.context().close(); ok(`backup ${nome}`);
}

const p = await apri();
await manda(p, base({ org: 'BUONO' })); await p.waitForFunction(() => S.setupDone);
const salvato = await p.evaluate(() => localStorage.getItem('inturno-v1'));
const intatto = async nome => {
  assert.equal(await p.evaluate(() => localStorage.getItem('inturno-v1')), salvato, nome);
  assert.equal(await p.evaluate(() => JSON.stringify(S)), salvato, nome);
  assert.equal(await p.evaluate(() => UNDO.length), 0, nome);
};
const p1 = { id: 'p1', nome: 'Anna', reparti: ['r1'] };
for (const [nome, dati] of [
  ['non JSON', 'ciao'], ['null', 'null'], ['altro file', { a: 1 }],
  ['turni null', base({ turni: null })], ['turni elenco', base({ turni: [] })],
  ['persona null', base({ persone: [null] })], ['persona senza nome', base({ persone: [{ id: 'p1' }] })],
  ['persone doppie', base({ persone: [p1, p1] })], ['ore non numeriche', base({ persone: [{ ...p1, ore: 'tante' }] })],
  ['data di servizio', base({ persone: [{ ...p1, dal: 'ieri' }] })], ['codice senza sigla', base({ codici: [{ id: 'cm', type: 'turno' }] })],
  ['tipo di codice', base({ codici: [{ id: 'cm', k: 'M', type: 'boh' }] })], ['giorno inesistente', base({ turni: { p1: { '2026-13-01': 'cm' } } })],
  ['turno che non è un codice', base({ turni: { p1: { [giorno]: { a: 1 } } } })],
  ['script nell\'id', base({ persone: [{ ...p1, id: 'p1"><img src=x onerror=window.BUCO=1>' }] })], ['id __proto__', base({ persone: [{ ...p1, id: '__proto__' }] })],
  ['settimane mancanti', base({ rotazioni: [rot({ weeks: 3 })] })], ['troppe settimane', base({ rotazioni: [rot({ weeks: 1e9 })] })],
  ['settimana corta', base({ rotazioni: [rot({ rows: [{ pid: 'p1', w: [['cm']] }] })] })], ['rotazione senza versioni', base({ rotazioni: [rot({}, { versions: [] })] })],
  ['versione futura', base({ v: 2 })],
]) {
  await manda(p, dati); await visibile(p);
  assert.equal(await titolo(p), 'Backup non aperto', nome);
  await p.click('#mOk'); await intatto(nome);
}
assert.equal(await p.evaluate(() => !!window.BUCO), false);
ok('backup rovinati rifiutati, dati di prima intatti');

// spazio finito: si torna ai dati di prima
await p.evaluate(() => { const v = Storage.prototype.setItem; Storage.prototype.setItem = function (k, t) { if (k === 'inturno-v1' && t.includes('NUOVO')) throw new Error('pieno'); return v.call(this, k, t); }; });
await manda(p, base()); await visibile(p); await p.click('#mOk');
await p.waitForFunction(() => document.querySelector('#mTitle').textContent === 'Backup non aperto' && !document.querySelector('#mback').hidden);
await p.click('#mOk'); await intatto('spazio finito');
assert.ok(await p.evaluate(() => saveOk));
ok('spazio finito: dati di prima intatti');

// sostituzione e «Annulla ultima modifica»
await p.reload(); await manda(p, base()); await visibile(p); await p.click('#mOk');
await p.waitForFunction(() => S.org === 'NUOVO'); await p.evaluate(() => undoLast());
assert.equal(await p.evaluate(() => S.org), 'BUONO');
assert.deepEqual(p.errori, []);
ok('sostituzione e annullamento');
await b.close();
