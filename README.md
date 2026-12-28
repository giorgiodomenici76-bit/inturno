# InTurno 1.0

Programma per i turni di lavoro di uno o più reparti. Funziona senza connessione e tiene i dati sul PC, senza account né server.

## File

- `index.html`: l'app, in un unico file.
- `manifest.webmanifest`: nome, colori e icone per installarla come app (PWA).
- `sw.js`: la fa funzionare anche senza connessione, dopo la prima apertura.
- `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`: le icone.

## Provarla subito sul PC

Apri `index.html` con Edge o Chrome. I dati si salvano nel browser di quel PC.
Per la versione da installare (con l'icona nel menu Start) serve pubblicare i file su un indirizzo https, come spiegato sotto.

## Dalla cartella al Microsoft Store

1. Pubblica la cartella su un indirizzo https, per esempio con GitHub Pages su un repository dedicato.
2. Apri quell'indirizzo in Edge e controlla che si installi (icona «Installa app» nella barra degli indirizzi).
3. Su pwabuilder.com inserisci l'indirizzo, scegli Windows e scarica il pacchetto.
4. Nel Partner Center usa il nome già prenotato «InTurno», carica il pacchetto e compila la scheda.

## Dove stanno i dati

Nel browser o nell'app installata, solo su quel PC. Dall'app: Impostazioni e backup → «Scarica backup» crea un file `.json`.
Informativa privacy: privacy.html (online su https://giorgiodomenici76-bit.github.io/inturno/privacy.html).

Conservalo in un posto sicuro: serve per non perdere i dati e per spostarli su un altro computer («Apri un backup…»).

Non mettere mai backup con dati reali in un repository pubblico.
