# InTurno · scheda del Microsoft Store

Partner Center → InTurno → **Inizia l'invio**. Il primo si fa a mano; i successivi da GitHub (vedi `LEGGIMI.md`).

## Identità
Nome `JD76.InTurno`, editore mostrato `GD76`. Il prefisso JD76 lo assegna Microsoft all'account e il pacchetto deve
riportarlo identico, altrimenti il caricamento viene rifiutato. Nella scheda dello Store si legge solo GD76.

## Prezzi, proprietà, età
- Gratuita, visibilità pubblica. Categoria: **Produttività**.
- Privacy: <https://giorgiodomenici76-bit.github.io/inturno/privacy.html>
- Sito: <https://giorgiodomenici76-bit.github.io/inturno/> · Supporto: <https://github.com/giorgiodomenici76-bit/inturno/issues>
- Dati personali: rispondere **Sì**. L'app gestisce nomi, cellulari ed email, che restano sul PC. Solo se l'utente lo chiede, li passa a WhatsApp o al programma di posta con i turni già scritti. Backup automatico su OneDrive: disattivato.
- Questionario dell'età: app di utilità/produttività, nessun contenuto sensibile, nessuna comunicazione tra utenti, nessun acquisto.

## Pacchetto
`InTurno-2.2.0.msixbundle`, dalla release `v2.2.0` (dalla 2.0 il programma è tutto nel pacchetto, in italiano e inglese)

## Descrizione breve
Organizza i turni di lavoro di uno o più reparti: griglia mensile, rotazioni, copertura minima e saldi di ferie e ROL. Senza account: i dati restano sul tuo PC.

## Descrizione
InTurno serve a chi prepara i turni di un gruppo: reparti ospedalieri, negozi, magazzini, reception, produzione.

Una procedura guidata ti fa creare reparti, codici turno, persone e una prima rotazione. Poi lavori su una griglia mensile colorata, semplice come un foglio Excel ma fatta per i turni.

• Codici turno con sigla, orario e colore a tua scelta
• Rotazioni a settimane, con anteprima prima di applicarle
• Riempimento automatico dei giorni liberi, che rispetta i minimi ed evita turni troppo ravvicinati
• Controllo della copertura minima per ogni turno e reparto
• Avvisi se il riposo tra due turni è troppo corto o i giorni di fila sono troppi
• Totali di ore, turni e notti, e statistiche per mese o anno, del gruppo o di una persona
• Ferie o turni su un intero periodo in un colpo solo
• Saldi di ferie e ROL, compresi quelli già pianificati
• Invio dei turni a ogni persona con WhatsApp o email: il messaggio è già scritto, tu lo confermi
• Stampa ed esportazione per Excel
• Backup in un file, da conservare o spostare su un altro PC

I dati restano sul tuo computer, salvo i turni che scegli di inviare tu: nessun account, nessun server, nessuna pubblicità. Funziona anche senza connessione.

## Parole chiave
turni, turnario, rotazione turni, ferie, ROL, reparto, personale

## Schermate (`store/screenshot`, nomi inventati)
1. `1-turni.png`: La griglia del mese, con la copertura di ogni turno
2. `2-rotazioni.png`: Disegna le rotazioni a settimane
3. `3-saldi.png`: Saldi di ferie e ROL
4. `4-codici.png`: Sigle, orari e colori dei turni
5. `5-benvenuto.png`: La procedura guidata del primo avvio
6. `6-invio.png`: I turni del mese a ogni persona, con WhatsApp o email
7. `7-totali.png`: I totali di ogni persona accanto alla griglia
8. `8-statistiche.png`: Statistiche per mese o per anno

## Note per la certificazione
> InTurno is a desktop app (.NET Framework, WebView2) for planning work shifts. All its files are inside the package and it works offline. It replaces the previous PWA package with the same identity. No account is needed and everything is stored locally. Optionally, the user can open WhatsApp or the default mail app with a prefilled message (wa.me and mailto links); nothing is sent automatically. On first launch, "Recover my previous shifts" opens our website in Microsoft Edge, only for users of the previous version. To test the app, click "Start from scratch" ("Inizia da zero" in Italian) on the first screen, pick a department, add a few names (one per line) and finish the wizard.
>
> runFullTrust: required because InTurno is a packaged classic desktop app (Windows Forms). It does not need administrator rights and does not change system settings.
