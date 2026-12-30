# InTurno

Programma per i turni di lavoro di uno o più reparti. Funziona senza connessione e tiene i dati sul PC, senza account né server.

## File

- `index.html`: l'app, in un unico file.
- `manifest.webmanifest`: nome, colori e icone per installarla come app (PWA).
- `sw.js`: la fa funzionare anche senza connessione, dopo la prima apertura.
- `inter.woff2`: il carattere Inter, incluso per funzionare senza connessione (licenza in `inter-OFL.txt`).
- `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`: le icone.

- `windows/`: l'app Windows che contiene i file qui sopra (.NET Framework 4.8 e WebView2). Non carica nulla dal sito.
- `strumenti/`: costruzione, prova e invio allo Store.

## Le due versioni

- **App Windows (Microsoft Store), dalla 2.0**: tutto il programma è nel pacchetto installato. Si aggiorna solo dallo Store.
- **Sito (GitHub Pages, ramo `main`)**: serve a chi ha ancora la 1.1.1, che apre il sito, e a recuperare i suoi dati (`?sposta`). Non toglierlo.

## Nuova versione

1. Cambiare la versione in `store/app.json`, `index.html` e `sw.js`; scrivere le novità in `store/novita.md`. Se cambia una funzione, aggiornare anche la guida dell'app (`GUIDA` in `index.html`, italiano e inglese).
2. La pull request prova lingua e apertura dei backup (`strumenti/prova-backup.mjs`), poi costruisce l'app, la installa e la prova senza Internet («Prova app Windows»). Pacchetto e schermate sono tra gli Artifacts.
3. Unita la pull request: **Actions → Pacchetto Store → Run workflow** crea la release con il pacchetto da caricare nel Partner Center.

L'indirizzo interno `inturno.example` in `windows/Programma.cs` non va mai cambiato: i dati salvati sono legati a quel nome.

## Dove stanno i dati

Solo su quel PC: nella cartella locale dell'app Windows oppure, per il sito e la 1.1.1, nel browser. Dall'app: Impostazioni e backup → «Scarica backup» crea un file `.json`.
Informativa privacy: privacy.html (online su https://giorgiodomenici76-bit.github.io/inturno/privacy.html).

Conservalo in un posto sicuro: serve per non perdere i dati e per spostarli su un altro computer («Apri un backup…»).

Non mettere mai backup con dati reali in un repository pubblico.
