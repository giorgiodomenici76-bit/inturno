// Invia allo Store una versione già costruita, con lo strumento ufficiale di Microsoft (msstore).
// Questo file e .github/workflows/invia-store.yml sono uguali per tutte le app: si copiano senza modifiche.
// I dati della singola app stanno in store/app.json, le novità in store/novita.md.
//
//   node strumenti/invia-store.mjs --dati                                  scrive versione, tag e nome del pacchetto
//   node strumenti/invia-store.mjs --cartella <dove sta il .msix> --modo controlla|bozza|invia
//
// controlla: legge soltanto lo stato dell'app; bozza: prepara l'invio senza spedirlo; invia: spedisce in certificazione.
// `msstore publish` cancella da solo l'invio in corso: qui ci si ferma prima, a meno che sia una bozza
// mai spedita e sia stato chiesto --sostituisci-bozza. Un invio in certificazione non si tocca mai.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RADICE = join(dirname(fileURLToPath(import.meta.url)), '..');
const MASSIMO_NOVITA = 1500; // limite dello Store
const BOZZE = ['PendingCommit', 'CommitFailed']; // stati in cui l'invio non è (più) in mano a Microsoft

/** Dati dell'app da store/app.json; la versione, se lì non c'è, è quella di package.json. */
export function leggiApp(radice = RADICE) {
  const json = f => JSON.parse(readFileSync(join(radice, f), 'utf8'));
  const dati = json('store/app.json');
  if (!/^9[A-Z0-9]{11}$/.test(dati.idStore ?? '')) throw new Error(`store/app.json: idStore non valido (${dati.idStore})`);
  if (!dati.pacchetto?.includes('{versione}')) throw new Error('store/app.json: «pacchetto» deve contenere {versione}');
  const versione = dati.versione ?? json('package.json').version;
  if (!/^\d+\.\d+\.\d+$/.test(versione)) throw new Error(`versione non valida: ${versione}`);
  return { app: dati.idStore, versione, tag: `v${versione}`, pacchetto: dati.pacchetto.replaceAll('{versione}', versione) };
}

/** Testo sotto il titolo «## <versione>» di novita.md. */
export function leggiNovita(testo, versione) {
  const righe = testo.replace(/\r\n/g, '\n').split('\n');
  const inizio = righe.findIndex(r => r.trim() === `## ${versione}`);
  if (inizio < 0) throw new Error(`in store/novita.md manca il titolo «## ${versione}»`);
  const resto = righe.slice(inizio + 1);
  const fine = resto.findIndex(r => r.startsWith('## '));
  const novita = (fine < 0 ? resto : resto.slice(0, fine)).join('\n').trim();
  if (!novita) throw new Error(`in store/novita.md il testo della ${versione} è vuoto`);
  if (novita.length > MASSIMO_NOVITA) throw new Error(`novità troppo lunghe: ${novita.length} caratteri, massimo ${MASSIMO_NOVITA}`);
  return novita;
}

/** Confronta due versioni per numero: 1.10.0 viene dopo 1.9.0. */
export function confrontaVersioni(a, b) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return Math.sign(d);
  }
  return 0;
}

export function inviaStore({ app, msix, pacchetto, versione, modo, sostituisciBozza = false, testoNovita, msstore, scrivi = console.log }) {
  if (!['controlla', 'bozza', 'invia'].includes(modo)) throw new Error(`modo non valido: ${modo}`);
  const json = argomenti => {
    const uscita = msstore(argomenti);
    try { return JSON.parse(uscita); } catch { throw new Error(`risposta non leggibile da msstore ${argomenti.join(' ')}`); }
  };

  const scheda = json(['apps', 'get', app]);
  const inCorso = scheda.PendingApplicationSubmission?.Id;
  const invio = json(['submission', 'get', app]); // quello in corso, altrimenti l'ultimo pubblicato
  const versioni = (invio.ApplicationPackages ?? []).map(p => p.Version).filter(Boolean);
  scrivi(`App: ${scheda.PrimaryName ?? app}`);
  scrivi(inCorso ? `Invio in corso: stato ${invio.Status}` : 'Nessun invio in corso');
  scrivi(`Versioni nei pacchetti ${inCorso ? "dell'invio in corso" : 'pubblicati'}: ${versioni.join(', ') || 'non indicate'}`);
  if (modo === 'controlla') return 'controllato';

  // tutti i controlli prima di toccare qualcosa nel Partner Center
  const novita = leggiNovita(testoNovita, versione);
  if (basename(msix) !== pacchetto) throw new Error(`pacchetto inatteso: ${basename(msix)}`);
  if (inCorso) {
    if (!BOZZE.includes(invio.Status)) {
      throw new Error(`c'è già un invio in corso (stato ${invio.Status}): aspettare che sia pubblicato, poi rilanciare`);
    }
    if (!sostituisciBozza) {
      throw new Error("nel Partner Center c'è una bozza non spedita: per cancellarla e rifarla, rilanciare con «sostituisci bozza»");
    }
    scrivi('La bozza esistente viene sostituita.');
  } else {
    const superata = versioni.find(v => confrontaVersioni(v, versione) >= 0);
    if (superata) throw new Error(`nello Store c'è già la ${superata}: aumentare la versione`);
  }

  // il pacchetto parte come bozza; poi si scrivono le novità; solo alla fine, se richiesto, si spedisce
  msstore(['publish', msix, '-id', app, '--noCommit']);
  const bozza = json(['submission', 'get', app]);
  if (bozza.Status !== 'PendingCommit') throw new Error(`bozza in uno stato inatteso: ${bozza.Status}`);
  if (!(bozza.ApplicationPackages ?? []).some(p => p.FileName === basename(msix) && p.FileStatus === 'PendingUpload')) {
    throw new Error('il pacchetto nuovo non risulta nella bozza');
  }
  const schede = Object.values(bozza.Listings ?? {}).filter(l => l?.BaseListing);
  if (!schede.length) throw new Error('nessuna scheda dello Store nella bozza');
  for (const s of schede) s.BaseListing.ReleaseNotes = novita;
  const cartella = mkdtempSync(join(tmpdir(), 'invio-store-'));
  try {
    const file = join(cartella, 'bozza.json');
    writeFileSync(file, JSON.stringify(bozza));
    msstore(['submission', 'updateMetadata', app, file]);
  } finally {
    rmSync(cartella, { recursive: true, force: true });
  }
  if (modo === 'bozza') {
    scrivi(`Bozza della ${versione} pronta: si rilegge e si spedisce dal Partner Center.`);
    return 'bozza';
  }
  msstore(['submission', 'publish', app]);
  msstore(['submission', 'poll', app]);
  const stato = json(['submission', 'get', app]).Status;
  if (stato === 'CommitStarted' || /Failed$/.test(stato)) throw new Error(`invio non accettato (stato ${stato}): vedere il Partner Center`);
  scrivi(`Versione ${versione} spedita allo Store (stato ${stato}).`);
  return 'inviata';
}

/** Esegue msstore: i messaggi vanno nel registro, il JSON (stdout) torna a chi chiama. */
function eseguiMsstore(argomenti) {
  const r = spawnSync('msstore', argomenti, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`msstore ${argomenti.slice(0, 2).join(' ')} non riuscito (codice ${r.status})`);
  return r.stdout;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { parseArgs } = await import('node:util');
  try {
    const { values: v } = parseArgs({ options: {
      dati: { type: 'boolean', default: false }, cartella: { type: 'string', default: '.' },
      modo: { type: 'string', default: 'controlla' }, 'sostituisci-bozza': { type: 'boolean', default: false },
    } });
    const dati = leggiApp();
    if (v.dati) {
      for (const k of ['versione', 'tag', 'pacchetto']) console.log(`${k}=${dati[k]}`);
    } else {
      const msix = join(v.cartella, dati.pacchetto);
      if (v.modo !== 'controlla' && !existsSync(msix)) throw new Error(`pacchetto non trovato: ${msix}`);
      inviaStore({ ...dati, msix, modo: v.modo, sostituisciBozza: v['sostituisci-bozza'],
        testoNovita: readFileSync(join(RADICE, 'store', 'novita.md'), 'utf8'), msstore: eseguiMsstore });
    }
  } catch (e) {
    console.log(`::error::${e.message}`);
    process.exitCode = 1;
  }
}
