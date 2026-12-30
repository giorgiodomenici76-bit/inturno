// Immagini della scheda dello Store, in italiano e inglese, con nomi inventati.
// Uso: node strumenti/foto-scheda.mjs [cartella]   (serve Playwright; senza cartella scrive in store/screenshot e store/screenshot-en)
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const RADICE = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/json' };
const LINGUE = {
  it: { org: 'Azienda Esempio', tel: '+39 333 000 00', mail: 'nome@example.com', reparti: ['Produzione', 'Magazzino'], nota: 'Per cambi turno rispondere entro venerdì',
    gente: [['Maria Rossi', 'Paolo Bianchi', 'Anna Verdi', 'Luca Neri', 'Sara Gallo', 'Marco Conti', 'Elena Rizzo', 'Piero Marino'],
      ['Giulia Costa', 'Davide Fontana', 'Chiara Greco', 'Andrea Bruno', 'Laura Ferri', 'Simone Longo', 'Nadia Serra']] },
  en: { org: 'Sample Company', tel: '+44 7700 9000', mail: 'name@example.com', reparti: ['Production', 'Warehouse'], nota: 'Please reply by Friday to swap shifts',
    gente: [['Mary Rogers', 'Paul White', 'Anna Green', 'Luke Black', 'Sarah Cole', 'Mark Carter', 'Helen Reed', 'Peter Marsh'],
      ['Julia Coast', 'David Wells', 'Clare Grant', 'Andrew Brown', 'Laura Field', 'Simon Long', 'Nadia Stone']] },
};

async function foto(lang) {
  const paese = lang === 'it' ? 'it-IT' : 'en-GB';
  // la lingua del browser decide come sono scritte le date nelle caselle
  const browser = await chromium.launch({ args: [`--lang=${paese}`], env: { ...process.env, LANGUAGE: paese.replace('-', '_'), LANG: paese.replace('-', '_') + '.UTF-8' } });
  const cartella = process.argv[2] ? join(process.argv[2], `immagini-${lang}`) : join(RADICE, 'store', lang === 'it' ? 'screenshot' : 'screenshot-en');
  mkdirSync(cartella, { recursive: true });
  const p = await browser.newPage({ viewport: { width: 1680, height: 945 }, deviceScaleFactor: 2, locale: paese, timezoneId: 'Europe/Rome', colorScheme: 'light' });
  p.on('pageerror', e => { throw e; });
  await p.clock.setFixedTime(new Date('2026-12-29T10:00:00+01:00'));
  await p.route('**/*', r => {
    const u = new URL(r.request().url()), f = join(RADICE, u.pathname === '/' ? 'index.html' : u.pathname);
    return u.host === 'inturno.example' && existsSync(f) ? r.fulfill({ body: readFileSync(f), contentType: TIPI[extname(f)] || 'text/plain' }) : r.abort();
  });
  await p.addInitScript(l => localStorage.setItem('inturno-lang', l), lang);
  await p.goto('http://inturno.example/');
  await p.evaluate(() => document.fonts.ready);
  const scatta = async nome => { await p.waitForTimeout(400); await p.screenshot({ path: join(cartella, `${nome}-${lang}.png`) }); };

  await p.evaluate(({ org, reparti, gente }) => {
    wizInit();
    Object.assign(U.wiz, { org, sel: reparti, people: Object.fromEntries(reparti.map((r, i) => [r, gente[i].join('\n')])), start: '2027-01-01', step: 4 });
    render();
  }, LINGUE[lang]);
  await scatta('5-benvenuto');

  await p.evaluate(({ nota, gente, tel, mail }) => {
    wizFinish(true);
    const per = n => S.persone.find(x => x.nome === n).id, assenza = f => S.codici.find(c => c.type === 'assenza' && f(c)).id;
    const metti = (n, a, b, id) => { for (let g = a; g <= b; g++) setCell(per(n), ymd(2027, 0, g), id); };
    metti(gente[0][1], 11, 16, assenza(c => c.scala === 'ferie'));
    metti(gente[0][4], 20, 20, assenza(c => c.scala === 'rol'));
    metti(gente[1][2], 18, 22, assenza(c => c.scala === 'ferie'));
    metti(gente[1][5], 7, 8, assenza(c => !c.scala));
    S.persone.forEach((x, i) => Object.assign(x, { cell: tel + String(10 + i), email: i % 3 ? '' : mail, ferieIni: i % 5, rolIni: (i % 4) * 4 }));
    S.invioNota = nota; S.lastBackup = Date.now(); S.annoSaldi = 2027;
    U.y = 2027; U.m = 0; U.sel = null; UNDO.length = 0; save(true);
    U.rep = S.reparti[0].id;
    $('#toast') && ($('#toast').hidden = true);
  }, LINGUE[lang]);
  const pagina = async (nome, vista, prima, stretto) => {
    await p.evaluate(m => { menuScelto = m; }, stretto ? 'ridotto' : 'aperto'); // menu a icone dove la tabella è larga
    await p.evaluate(v => { U.view = v; }, vista);
    if (prima) await p.evaluate(prima);
    await p.evaluate(() => { render(); document.querySelectorAll('.toast').forEach(t => { t.hidden = true; }); scrollTo(0, 0); });
    await scatta(nome);
  };
  await pagina('1-turni', 'turni', () => { S.vista = 'larga'; });
  await pagina('2-rotazioni', 'rotazioni', null, true);
  await pagina('3-saldi', 'saldi');
  await pagina('4-codici', 'codici');
  await pagina('6-invio', 'invio');
  await pagina('7-totali', 'turni', () => { document.querySelector('.seg [data-v=totali]') || (U.view = 'turni', render()); document.querySelector('.seg [data-v=totali]').click(); }, true);
  await pagina('8-statistiche', 'statistiche');
  await pagina('9-guida', 'guida');
  await browser.close();
}

await Promise.all(Object.keys(LINGUE).map(foto));
