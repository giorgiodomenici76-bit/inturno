// Prova dell'app Windows installata: la avvia dal menu Start, la usa, la chiude e controlla che i dati ci siano ancora.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const { FAMIGLIA, FOTO } = process.env;
const dormi = ms => new Promise(r => setTimeout(r, ms));
const ps = c => execFileSync('powershell', ['-NoProfile', '-Command', c], { encoding: 'utf8' }).trim();
const aperta = () => ps('@(Get-Process InTurno -ErrorAction SilentlyContinue).Count') !== '0';
async function finoA(cosa, f, sec = 40) {
  for (let i = 0; i < sec * 2; i++) { const v = await f(); if (v) return v; await dormi(500); }
  throw new Error(`tempo scaduto: ${cosa}`);
}
const schermo = nome => ps(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[Windows.Forms.SystemInformation]::VirtualScreen; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; $g=[Drawing.Graphics]::FromImage($i); $g.CopyFromScreen($b.Location,[Drawing.Point]::Empty,$b.Size); $i.Save('${join(FOTO, nome)}')`);
const avviaDalMenu = () => { try { execFileSync('explorer.exe', [`shell:AppsFolder\\${FAMIGLIA}!App`]); } catch { /* explorer esce sempre con 1 */ } };
async function apri() {
  avviaDalMenu();
  const b = await finoA('avvio', () => chromium.connectOverCDP('http://127.0.0.1:9222').catch(() => null), 25).catch(e => {
    schermo('errore.png'); // per capire che cosa è successo
    console.log(ps("Get-CimInstance Win32_Process | Where-Object Name -match 'InTurno|msedgewebview2' | ForEach-Object { $_.Name + ' ' + $_.CommandLine }; Get-WinEvent -FilterHashtable @{LogName='Application';Level=2} -MaxEvents 4 -ErrorAction SilentlyContinue | ForEach-Object Message"));
    throw e;
  });
  // Playwright devia i file scaricati in una sua cartella: si torna al comportamento normale
  await (await b.newBrowserCDPSession()).send('Browser.setDownloadBehavior', { behavior: 'default' });
  const p = await finoA('pagina', () => b.contexts()[0].pages().find(x => x.url().includes('inturno.example')));
  await p.waitForSelector('h1');
  return { b, p };
}
async function chiudi(b) {
  ps('(Get-Process InTurno | Where-Object MainWindowHandle -ne 0 | Select-Object -First 1).CloseMainWindow()');
  await finoA('chiusura', () => !aperta());
  await b.close().catch(() => {});
  await dormi(1500);
}
const ok = t => console.log(`OK  ${t}`);

let { b, p } = await apri();
const richieste = [];
p.on('request', r => richieste.push(r.url()));
assert.equal(new URL(p.url()).host, 'inturno.example');
assert.equal(await p.evaluate(() => fetch('https://github.com', { mode: 'no-cors' }).then(() => 'rete', () => 'niente')), 'niente');
ok('aperta dal pacchetto, con Internet bloccato');
richieste.length = 0;
assert.equal(await p.locator('a[href$="?sposta"]').count(), 1);
await dormi(1500); schermo('1-primo-avvio.png');
ok('primo avvio con il recupero dei turni di prima');

// un backup di prova, aperto con il pulsante dell'app
const dati = await p.evaluate(() => {
  const codici = ABS.concat(MODELS[0].keys).map(mkCode), r = { id: 'r1', nome: 'Reparto prova', min: {} };
  const persone = ['Anna Neri', 'Luca Verdi', 'Sara Blu'].map((nome, i) => ({ id: 'p' + i, nome, rep: 'r1', cell: '3331234567', email: 'prova@example.com' }));
  return JSON.stringify(Object.assign({ app: 'InTurno' }, blank(), { reparti: [r], persone, codici }));
});
await p.setInputFiles('#fileIn', { name: 'prova.json', mimeType: 'application/json', buffer: Buffer.from(dati) });
await p.getByText('Anna Neri').first().waitFor();
await p.getByText('Luca Verdi').first().waitFor();
await dormi(1500); schermo('2-turni.png');
ok('backup aperto');

const scaricati = join(homedir(), 'Downloads');
const jsonScaricati = () => (existsSync(scaricati) ? readdirSync(scaricati) : []).filter(f => /^InTurno backup.*\.json$/.test(f));
jsonScaricati().forEach(f => rmSync(join(scaricati, f)));
await p.evaluate(() => ACT.backup());
const [file] = await finoA('backup scaricato', () => { const f = jsonScaricati(); return f.length && f; });
assert.equal(JSON.parse(readFileSync(join(scaricati, file), 'utf8')).persone.length, 3);
ok(`backup salvato in Download: ${file}`);

// modifica e chiusura immediata, senza lasciare il quarto di secondo del salvataggio normale
await p.evaluate(() => { S.org = 'Chiusa subito'; save(); });
await chiudi(b);
ok('chiusa subito dopo una modifica');
({ b, p } = await apri());
assert.equal(await p.evaluate(() => S.org), 'Chiusa subito');
assert.equal(await p.evaluate(() => S.persone.length), 3);
ok('riaperta: i dati ci sono tutti');
const cartella = join(process.env.LOCALAPPDATA, 'Packages', FAMIGLIA, 'LocalState');
assert.ok(existsSync(join(cartella, 'WebView2')), 'dati fuori dalla cartella dell\'app');
ok(`dati in ${cartella}`);

// copia automatica: si sceglie la cartella dalla finestra di Windows (Documenti è già selezionata), poi un file solo sempre sovrascritto
const documenti = ps("[Environment]::GetFolderPath('MyDocuments')");
const copie = d => readdirSync(d).filter(f => /InTurno/i.test(f));
const leggi = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
await p.evaluate(() => { U.view = 'impostazioni'; render(); });
await p.locator('#copia [data-act=copiaScegli]').click();
await dormi(2500); schermo('5-scegli-cartella.png');
ps("Add-Type -AssemblyName System.Windows.Forms; [Windows.Forms.SendKeys]::SendWait('{ENTER}')");
await finoA('copia attiva', () => p.evaluate(() => COPIA.on && COPIA.ora > 0), 15);
assert.equal(copie(documenti).length, 1);
const copia = join(documenti, copie(documenti)[0]);
assert.equal(leggi(copia).org, 'Chiusa subito');
await dormi(500); schermo('6-copia-attiva.png');
await p.evaluate(() => { S.org = 'Seconda'; save(); });
await finoA('copia aggiornata', () => leggi(copia)?.org === 'Seconda', 10);
assert.equal(copie(documenti).length, 1);
ok(`copia automatica sovrascritta: ${copia}`);
await p.evaluate(() => { S.org = 'Terza'; save(); });
await chiudi(b);
assert.equal(leggi(copia).org, 'Terza');
assert.equal(copie(documenti).length, 1);
ok('chiudendo subito, la copia ha l\'ultima modifica');
// cartella che sparisce (chiavetta tolta): avviso, e i dati nell'app restano
const scelta = join(cartella, 'copia.txt'), chiavetta = join(homedir(), 'chiavetta');
mkdirSync(chiavetta); writeFileSync(scelta, join(chiavetta, 'InTurno prova.json'));
({ b, p } = await apri());
await finoA('copia nella nuova cartella', () => leggi(join(chiavetta, 'InTurno prova.json'))?.org === 'Terza', 10);
rmSync(chiavetta, { recursive: true });
await p.evaluate(() => { S.org = 'Quarta'; save(); });
await finoA('avviso', () => p.evaluate(() => COPIA.err), 10);
mkdirSync(chiavetta); await p.evaluate(() => ACT.copiaRiprova());
await finoA('riprova', () => leggi(join(chiavetta, 'InTurno prova.json'))?.org === 'Quarta', 10);
ok('cartella mancante segnalata, poi Riprova');
// Cancella tutto: la copia si ferma e il file resta
await p.evaluate(() => { copiaFerma(); });
await finoA('copia ferma', () => !existsSync(scelta), 10);
await p.evaluate(() => { S.org = 'Quinta'; save(); }); await dormi(3000);
assert.equal(leggi(join(chiavetta, 'InTurno prova.json')).org, 'Quarta');
ok('copia disattivata: il file resta com\'era');

avviaDalMenu(); await dormi(4000);
assert.equal(ps('@(Get-Process InTurno).Count'), '1');
ok('una sola finestra anche aprendola due volte');

// collegamenti: l'informativa si apre dentro, i siti fuori
const pagine = () => b.contexts()[0].pages();
await p.evaluate(() => { const a = document.createElement('a'); a.href = 'privacy.html'; a.target = '_blank'; a.rel = 'noopener'; a.id = 'x1'; a.textContent = 'x'; document.body.append(a); });
await p.locator('#x1').dispatchEvent('click');
await finoA('informativa', () => pagine().find(x => x.url().endsWith('/privacy.html')));
await dormi(1500); schermo('3-informativa.png');
ok('informativa in una finestra dell\'app');
const primaEdge = Number(ps('@(Get-Process msedge -ErrorAction SilentlyContinue).Count'));
await p.evaluate(() => { const a = document.querySelector('#x1'); a.href = 'https://giorgiodomenici76-bit.github.io/inturno/?sposta'; });
await p.locator('#x1').dispatchEvent('click');
await finoA('Edge', () => Number(ps('@(Get-Process msedge -ErrorAction SilentlyContinue).Count')) > primaEdge);
assert.ok(pagine().every(x => !x.url().includes('github.io')), 'il sito si è aperto dentro l\'app');
await dormi(5000); schermo('4-recupero-in-edge.png');
ok('la pagina di recupero si apre in Edge');
const fuori = richieste.filter(u => !/^(https:\/\/inturno\.example\/|blob:|data:)/.test(u));
assert.deepEqual(fuori, []);
ok('nessuna richiesta a siti esterni');
await b.close().catch(() => {});
process.exit(0);
