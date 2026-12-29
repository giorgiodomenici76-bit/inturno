# InTurno · Microsoft Store listing in English

**Prima**: la 1.1.1 deve essere uscita dalla certificazione e la versione inglese dell'app deve essere online sul sito.

Partner Center → InTurno → nuovo invio → **Schede dello Store → Lingue aggiuntive → Gestisci lingue aggiuntive → Inglese**
(il pacchetto è registrato solo in italiano, quindi l'inglese sta tra le lingue aggiuntive). Pacchetto, prezzo ed età non cambiano.
Nelle note per la certificazione va incollato il testo aggiornato in fondo a questo file.

## Short description
Plan work shifts for one or more departments: monthly grid, rotations, minimum coverage, holiday and time-off balances. No account: your data stays on your PC.

## Description
InTurno is for anyone who plans a team's shifts: hospital wards, shops, warehouses, front desks, production.

A guided setup creates your departments, shift codes, people and a first rotation. Then you work on a colourful monthly grid, as simple as a spreadsheet but made for shifts.

• Shift codes with the abbreviation, times and colour you choose
• Weekly rotations, with a preview before you apply them
• Automatic filling of open days, aiming for your minimums and avoiding shifts too close together
• Minimum coverage check for each shift and department
• Warnings when rest between shifts is too short or there are too many working days in a row
• Totals for hours, shifts and nights, with statistics by month or year, for the group or one person
• Fill a whole period with holidays or shifts in one go
• Holiday and time-off-in-lieu balances, including days already planned
• Send each person their shifts by WhatsApp or email: the message is already written, you confirm it
• Printing and export for Excel
• Backup to a file, to keep safe or move to another PC
• In English and Italian

Your data stays on your computer, except for the shifts you choose to send: no account, no server, no ads. It also works offline.

## Keywords
shifts, shift planner, rota, roster, staff schedule, rotation, holiday

## Privacy policy
Non si cambia: l'indirizzo è uno solo, in **Proprietà**, e resta `privacy.html`, che in alto ha il collegamento alla versione inglese
(<https://giorgiodomenici76-bit.github.io/inturno/privacy-en.html>).

## Screenshots (`store/screenshot-en`, made-up names)
1. `1-turni.png`: The month at a glance, with coverage for every shift
2. `2-rotazioni.png`: Draw rotations week by week
3. `3-saldi.png`: Holiday and time-off balances
4. `4-codici.png`: Shift codes, times and colours
5. `5-benvenuto.png`: Guided setup on first launch
6. `6-invio.png`: Send each person their shifts by WhatsApp or email
7. `7-totali.png`: Totals for each person next to the grid
8. `8-statistiche.png`: Statistics by month or year

## What's new
• Employment start and end dates for each person, replacing the “Active” tick: people appear in the grid, rotations, totals and messages only on the days they are employed
• Shifts outside those dates are not lost: they are kept and show again if you change the dates
• Holiday and TOIL accrue in every month of employment, even part of it
• New “Undo last change” button on every page, including staff, codes, rotations and settings
• Every change is saved straight away, automatically
Had you unticked “Active” for someone? They stay not employed: enter their end date in Staff.

## Notes for certification
> InTurno is a desktop app (.NET Framework, WebView2) for planning work shifts. All its files are inside the package and it works offline. It replaces the previous PWA package with the same identity. No account is needed and everything is stored locally. Optionally, the user can open WhatsApp or the default mail app with a prefilled message (wa.me and mailto links); nothing is sent automatically. On first launch, "Recover my previous shifts" opens our website in Microsoft Edge, only for users of the previous version. To test the app, click "Start from scratch" ("Inizia da zero" in Italian) on the first screen, pick a department, add a few names (one per line) and finish the wizard.
>
> runFullTrust: required because InTurno is a packaged classic desktop app (Windows Forms). It does not need administrator rights and does not change system settings.
