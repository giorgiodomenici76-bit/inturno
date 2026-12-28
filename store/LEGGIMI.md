# Invio automatico al Microsoft Store

Lo stesso sistema per tutte le app: GitHub prende il pacchetto MSIX dalla release `v<versione>` e lo invia
con lo strumento ufficiale di Microsoft.

| File | Per ogni app |
|---|---|
| `.github/workflows/invia-store.yml` | uguale, si copia |
| `strumenti/invia-store.mjs` | uguale, si copia |
| `store/app.json` | da compilare: `idStore`, nome del `pacchetto`, eventuale `versione` |
| `store/novita.md` | le novità di ogni versione |

In `app.json`, `idStore` è l'ID che sta alla fine dell'indirizzo dell'app nello Store. Senza `versione` si usa quella
di `package.json`.

## Preparazione, una volta sola
1. **Partner Center → Impostazioni account → Tenant**: associare un tenant Microsoft Entra o crearne uno nuovo (gratuito).
   Annotare utente e password dell'amministratore del tenant.
2. <https://entra.microsoft.com> con quell'amministratore → **Registrazioni app → Nuova registrazione**
   (nome a piacere, es. «Invio Store»). Copiare **ID applicazione (client)** e **ID directory (tenant)**.
3. Nella stessa app: **Certificati e segreti → Nuovo segreto client**. Copiare subito il **Valore**: dopo non si vede più.
   Il segreto scade: alla scadenza se ne crea uno nuovo e si aggiorna su GitHub.
4. **Partner Center → Impostazioni account → Gestione utenti → Applicazioni Microsoft Entra**: aggiungere l'app con ruolo **Manager**.
5. **Partner Center → Impostazioni account → Identificatori**: copiare l'**ID venditore** (Seller ID).
6. GitHub → repository dell'app → **Settings → Secrets and variables → Actions → New repository secret**, quattro segreti
   (gli stessi valori in ogni repository, i passi 1-5 non si ripetono):
   `AZURE_AD_TENANT_ID`, `AZURE_AD_APPLICATION_CLIENT_ID`, `AZURE_AD_APPLICATION_SECRET`, `SELLER_ID`.
   Non scriverli mai nei file del progetto o in chat.
7. Prova: **Actions → Invia allo Store → Run workflow** con `controlla`. Legge lo stato dell'app e non cambia niente.

## Ogni nuova versione
1. Aumentare la versione e scrivere le novità in `store/novita.md`, sotto il titolo `## <versione>`.
2. Mettere il `.msix` nella release `v<versione>` del repository (di solito lo fa il workflow che costruisce l'app).
3. **Actions → Invia allo Store → Run workflow** con `invia`, oppure `bozza` per rileggere e spedire dal Partner Center.

La certificazione resta di Microsoft (da ore a qualche giorno).
L'invio si ferma, senza toccare niente, se un altro invio è in certificazione, se nel Partner Center c'è una bozza
non spedita (si sostituisce solo con «sostituisci bozza»), se la versione è già nello Store o se mancano le novità.
Descrizione, immagini, prezzo e classificazione restano quelli dell'ultima versione pubblicata.

## Aggiungere un'app nuova
Il primo invio va fatto a mano nel Partner Center (nome, descrizione, immagini, età, privacy): Microsoft non lo permette
da qui. Quando l'app è pubblicata: copiare i quattro file, compilare `app.json`, aggiungere i segreti, provare con `controlla`.
Vale per le app gratuite con pacchetto MSIX.
