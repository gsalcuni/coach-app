# Piano di test — Coach App v2

Si aggiorna a ogni funzionalità. Si completa tutto **prima** del merge di `v2` su `main`.
Stato: ☐ da fare · ☑ superato (data)

## Come si eseguono
- **Automatici** (nessuna rete, pochi secondi): `node --test tests/*.test.js`
- **Manuali**: sul deploy `v2--monumental-mousse-9113b4.netlify.app`, con il banner **blu** e i bin di test (`…878724`, `…8787f4`).
- Regola: se il banner è rosso, non si salva nulla.

## F1 — Chiave JSONBin spostata in funzione Netlify
Automatici: `jsonbin-proxy.test.js` (origine, alias, info, set/get, blocco bin di produzione, chiave mancante), `static-checks.test.js` (nessuna chiave o ID bin nel codice).
Manuali:
- ☑ (14/11) Banner blu con `…878724` / `…8787f4`
- ☑ (14/11) Un carico salvato compare nel bin di test e **non** in quello di produzione
- ☐ Nel sorgente della pagina (Ctrl+U) non compare la chiave (cerca `$2a$` / `$2b$`)
- ☐ Con la funzione non raggiungibile il banner diventa rosso e spiega il motivo

## F2 — Salvataggio per singola chiave (niente sovrascrittura dell'assessment)
Automatici: patch con conservazione delle altre chiavi, due patch consecutivi, bin vuoto, chiavi pericolose, bin illeggibile.
Manuali:
- ☐ Salva un carico (esercizio A). Senza ricaricare, aggiungi a mano `"prova":"x"` nel bin `…724`. Salva un carico su esercizio B. Nel bin devono esserci A, B e `prova`
- ☐ Elimina una voce di storico: sparisce solo quella
- ☐ Assessment di prova: dopo la generazione, i log degli esercizi sono ancora tutti presenti
- ☐ Import di backup: l'assessment esistente non viene perso

## F3 — Log per sessione (`esercizio_SESSIONE`) con lettura dello storico precedente
Automatici: `log-keys.test.js` (chiavi distinte per sessione, voci vecchie visibili e marcate, ordinamento, chiave di eliminazione, assessment ignorato).
Manuali (sulla v2, con una copia dei tuoi dati nel bin di test):
- ☑ (14/11) Scheda di default: il core (Dead Bug, Bird Dog, Pallof Press, Plank TRX) è in Push, Pull e Total Body
- ☑ (14/11) Un esercizio salvato in una sessione compare solo lì (verificato a mano su bin di test vuoto)
- ☐ Con una copia dei dati di produzione nel bin `…724`: le voci vecchie compaiono con l'etichetta "storico precedente"
- ☐ Nel bin `…724` esiste la chiave per sessione (es. `Dead Bug_PUSH`) e la chiave vecchia `Dead Bug` è invariata
- ☐ Elimina una voce nuova e una vecchia: spariscono dalla chiave giusta
- ☐ La data "Ultima:" nella testata della card mostra la voce più recente

## F4 — Input vocale in chat (soluzione A: riconoscimento vocale del browser)
Automatici: `voice.test.js` (lingua it-IT, avvio/stop, testo aggiunto a quello scritto, parte provvisoria + finale, errori e messaggi, start che fallisce, microfono visibile solo con supporto).
Manuali (da fare **sull'iPhone**, nei due modi):
- ☑ (14/11) Safari su iPhone: il microfono 🎤 è visibile nella chat; tocco → "Sto ascoltando…"; parlo → il testo compare nel campo; tocco di nuovo → si ferma
- ☑ (14/11) Il testo detto compare nel campo (iPhone Safari e PC)
- ☐ Con Siri/Dettatura disattivati: messaggio chiaro, nessun blocco della chat
- ☐ App aggiunta alla schermata Home: se non funziona, appare il messaggio che spiega cosa fare (annotare il comportamento: serve per decidere se passare alla soluzione B)
- ☐ Permesso microfono negato: messaggio chiaro
- ☑ (14/11) Su PC Windows: funziona (browser da annotare)
- ☐ Parlare in italiano frasi con termini tecnici (es. "Lat machine", "epicondilite", "Pallof Press"): annotare gli errori di trascrizione
Esito da riportare nel backlog: se la A è inaffidabile su iPhone → attivare il task "evoluzione B".

## F5 — Chiamata 8 (documento assessment salvato), piani non troncati, storico degli assessment
Automatici: `assessment.test.js` (nuovi tentativi, continuazione delle risposte tagliate con limite, archivio compatto, ordine, duplicati, massimo di voci, dimensione), `jsonbin-proxy.test.js` (patch con più chiavi), controlli statici sul flusso.
Manuali (consumano token: l'assessment completo si fa **una volta**, sul bin di test; per il secondo assessment serve una seconda esecuzione):
- ☑ (14/11) Assessment completo sulla v2 con le tre foto: termina senza errori (tempo totale non annotato)
- ☑ (14/11) I tre file TXT (assessment, allenamento, nutrizione) vengono generati e si scaricano; contenuto coerente con i tab (verificato a mano)
- ☑ (14/11) Piani di allenamento e nutrizionale completi, nessuna frase interrotta
- ☐ Piano nutrizionale: arriva fino a SUPPLEMENTAZIONE e NOTE pratiche, nessuna frase interrotta
- ☐ La scheda in tab Allenamento si popola con il core (4 esercizi) in Push, Pull e Total Body
- ☑ (14/11) Nel bin `…724`: `assessment.report.documento_assessment` presente; i log degli esercizi sono intatti
- ☑ (14/11) Download "Assessment Completo" due volte: i due file sono identici, nessuna rigenerazione
- ☐ Secondo assessment: nel bin compare `assessment_storico` con la voce precedente in forma compatta (senza piani lunghi); `assessment` è il nuovo
- ☐ Con una copia dei dati di produzione (assessment del 16/09 senza documento): il primo download lo genera e lo salva, il secondo è identico
- ☐ Dimensione del bin dopo l'assessment: da annotare, e da confrontare con il limite del piano JSONBin
- ☐ Con la funzione Claude lenta o in errore temporaneo: l'assessment non resta a metà (annotare il comportamento)

## Regressione sulle funzioni già esistenti (da rifare prima del merge)
- ☐ Caricamento iniziale con bin vuoto: nessun errore in console
- ☐ Scheda: giorni, esercizi, salvataggio di serie/ripetizioni/peso/note
- ☐ Diario: salva e ricarica una voce
- ☐ Assessment completo (foto Cloudinary + 7 chiamate): termina e salva
- ☐ Download piano allenamento / nutrizione / assessment
- ☐ Chat: risposta con RAG, retry automatico su errore
- ☐ Benchmark RAG sul deploy v2 (soglia: ≥ 4.5; riferimento 4.7). Sotto soglia = niente merge

## Prossime funzionalità (da compilare quando si implementano)
- ☐ Memoria persistente + profilo
- ☐ Diario collegato a prompt e chat
- ☐ Check mensile

## Procedura di passaggio in produzione (alla fine)
1. Tutti i test automatici verdi e tutte le caselle manuali spuntate.
2. Backup dei bin di produzione (copia del contenuto in un file).
3. Migrazione dei dati, se lo schema è cambiato (script e prova prima sui bin di test con una copia dei dati veri).
4. Su Netlify, per il contesto **Production**: `JSONBIN_KEY`, `BIN_ALLENAMENTO`, `BIN_DIARIO` con i valori di produzione e `ALLOW_PROD_BINS=1`.
5. **Ruotare la chiave master di JSONBin** e aggiornare `JSONBIN_KEY` su Netlify (la vecchia è stata esposta nell'HTML pubblico).
6. Merge di `v2` su `main`, deploy, verifica con una voce reale.
7. Piano di rientro: se qualcosa non va, revert del merge e ripristino dei bin dal backup.

## F6 — Restyling tab Nutrizione (Step 1)
- [ ] Pillola Allenamento/Riposo: cambia il target (2845 → 2495 kcal con 80/185/38) e `aria-pressed` segue.
- [ ] Anello: archi proporzionali, `#kcal-value` al centro, legenda con grammi e % uguali a quelli degli accordion.
- [ ] Accordion Proteine/Carboidrati/Grassi: si aprono uno alla volta, alimenti e grammature identici a prima.
- [ ] Icona (i): mostra il testo "Come usarlo" originale; chiude con Esc, clic fuori, "Chiudi".
- [ ] Titolo di pagina cambia per tab; tagline solo su Nutrizione.
- [ ] Dopo un assessment: card "Piano Nutrizionale da Assessment AI" e "Distribuzione Pasti" visibili, senza emoji.
- [ ] Nav flottante leggibile su iPhone e PC; tasto chat non copre la nav.

### F6b — Dettaglio pasti in accordion
- [ ] Dopo un assessment: il piano nutrizionale è diviso in accordion per titolo; il primo è aperto; i testi coincidono con il documento scaricato.
- [ ] Se il piano contiene una sezione "Timing", il suo testo compare anche nel pannello (i).
- [ ] Formato a doppia colonna: ogni pasto è un accordion con kcal e P/C/G per Allen. e Riposo.

### F6c — Piano nutrizionale in sotto-sezioni con switch giorno
- [ ] Dopo un assessment: "Macro Target e Timing Nutrienti" mostra i macro di Allenamento e Riposo (come nel piano) e la tabella Timing; il giorno selezionato in alto è evidenziato.
- [ ] "Distribuzione Pasti": Colazione, Metà Mattina, Pranzo, Metà Pomeriggio, Cena; cambiando Giorno Allenamento/Riposo cambia il contenuto di ogni pasto e i pasti aperti restano aperti.
- [ ] "Supplementazione" e "Note" (titolo originale del piano) mostrano il testo del piano.
- [ ] Nessuna sezione "Altro" inattesa; se compare, annotare il titolo e segnalarlo.
- [ ] Piano con formato non riconosciuto: si vede il raggruppamento a titoli (ripiego), nessun testo perso.
- [ ] Il testo del piano nella tab coincide con il file Piano Nutrizionale scaricato.

## F7 — Restyling tab Allenamento (Step 2)
- [ ] Esporta/Importa backup non sono più in Allenamento: sono in fondo al Profilo, con lo stesso comportamento (file `backup_allenamento_AAAA-MM-GG.json`).
- [ ] Ogni esercizio è una card; se ha dati, mostra il badge con l'ultimo carico (kg, oppure serie x rip se senza peso) e la riga "Ultima: …" identica a prima.
- [ ] "+ Registra" apre l'esercizio e mette il cursore sul campo serie; "Salva" salva come prima (stessa chiave per sessione, es. `Lat machine_PULL`).
- [ ] Clic sul nome apre/chiude l'esercizio; storico ed eliminazione voce (✕) funzionano.
- [ ] Push / Pull / Total Body: i core (Dead Bug, Bird Dog, Pallof Press, Plank TRX) sono presenti in tutte e tre.
- [ ] Dopo un assessment la scheda si aggiorna e le card restano nello stesso stile.

## F8 — Diario e Profilo (restyling)
- `tests/diario-profilo-ui.test.js`: id/handler originali presenti, Brain Dump card evidenziata, lista report con IAM in evidenza, hero verde, pulsanti download.
- Verifica visiva manuale a 390px (anteprima): nessuno scroll orizzontale, salvataggio diario e storico funzionanti.
- Generazione piani: una chiamata per piano (allenamento, nutrizione), coperta da `static-checks.test.js`.

## F9 — Gate pre-pubblicazione e sanity check kcal
- `tests/pre-push-check.sh`: sintassi + suite + controlli statici; da eseguire PRIMA di ogni commit/push.
- `tests/kcal-sanity.test.js`: `verificaSommeKcal` boccia piani con somma fuori ±5% o pasti mancanti.
- In app: dopo la generazione, se le somme non tornano parte UN tentativo di ricalibrazione con l'errore esplicito; si tiene il piano con scarto minore.
- Limite noto: l'output reale dell'AI si verifica solo con un assessment sul deploy.

## F10 — Verifiche finali da fare con assessment reale (prima del merge in `main`)
Da eseguire su un nuovo assessment generato sul deploy Netlify di `v2`, con modulo compilato:
- [ ] **Timeout Netlify:** nessun errore/timeout nella generazione; controllare nei log di `claude-proxy` la durata delle chiamate piano nutrizionale e piano allenamento (e dell'eventuale ricalibrazione kcal) rispetto al limite della function.
- [ ] **Completezza file:** i txt "Assessment Completo", "Piano di Allenamento" e "Piano Nutrizionale" non sono tagliati (ultima sezione/riga presente).
- [ ] **Tre esempi per pasto, anche a riposo:** ogni pasto del giorno di riposo ha 3 esempi, come l'allenamento (il parser separa titolo pasto e contenuto, verificato su piano reale del 15/11).
- [ ] **Kcal coerenti (da fare al merge):** le kcal totali del tab Nutrizione (anello, tabella Macro Target, riga di controllo sotto "Distribuzione Pasti") coincidono con il file txt scaricato e con i dati generati dall'AI, per giorno di allenamento e di riposo.
- Decisione 15/11: target kcal calcolati dall'app e passati all'AI come "TARGET OBBLIGATORI" (resta così finché funziona e risulta corretto). Nessun carico in kg nel piano e nessun kg suggerito: eventuale apprendimento solo dai dati inseriti dall'utente, non ora.
- [ ] Da verificare: la formula usa sempre `+5` (Mifflin-St Jeor maschile) anche se il campo Sesso esiste; da gestire prima di aprire l'app a utenti donna.

## F11 — Memoria persistente (storico chat + profilo sintetico)
- `tests/memoria.test.js`: normalizzazione, limiti (40 messaggi, 2000 caratteri), 12 messaggi al modello, scatto ogni 10 messaggi utente, validazione del profilo, prompt anti-invenzione, integrazione statica.
- `tests/jsonbin-proxy.test.js`: alias `memoria` (patch senza toccare le altre chiavi, bin non configurato).
- Verifica end-to-end con servizi simulati (Playwright): 10 messaggi → profilo creato (useRAG=false), profilo nel prompt dell'11°, aggiornamento alla chiusura, ripristino dopo ricarica (12 messaggi), chat funzionante se il bin non c'è.
- Da fare su deploy reale: creare il bin JSONBin con contenuto `{"payload":"{}"}`, impostare `BIN_MEMORIA` su Netlify (v2), poi controllare che il profilo rifletta solo ciò che l'utente ha detto e che non ci siano timeout.

## F12 — Diario nel contesto del coach
- `tests/diario-contesto.test.js`: ultimi 7 giorni, ordine, giorni compilati/senza voce, azioni "NON fatte" esplicite, troncamento, voci incomplete, integrazione statica.
- Verifica end-to-end con servizi simulati: il diario di oggi compare nel prompt della chat (sintomi, sonno, brain dump non fatto).
- Da fare su deploy reale: il coach cita il diario in modo pertinente e non inventa giorni mancanti.

## F13 — Collaudo manuale sul deploy v2 (memoria, diario in chat, piano nutrizionale)
Prerequisiti: `BIN_MEMORIA` impostato su Netlify (v2) e bin con contenuto `{"payload":"{}"}`; modulo assessment compilato con peso, altezza, età.
1. **Banner e bin:** il banner blu dell'ambiente di test è presente; nessun errore rosso.
2. **Memoria, salvataggio:** apri la chat, scrivi 10 messaggi su obiettivi, ostacoli e limiti fisici. Nel bin memoria (JSONBin) devono comparire `userId`, `storico` (20 voci) e, entro pochi secondi dopo il 10° messaggio, `profilo`.
3. **Profilo fedele:** ogni voce del `profilo` deve riflettere solo ciò che hai scritto tu. Qualsiasi invenzione o diagnosi = difetto da segnalare.
4. **Memoria, ripristino:** chiudi e ricarica la pagina, riapri la chat: devi rivedere gli ultimi 12 messaggi. Chiedi "cosa ti ho detto sui miei obiettivi?": la risposta deve essere coerente col profilo.
5. **Chiusura chat:** scrivi 2-3 messaggi e chiudi la chat: il campo `aggiornato` del profilo deve cambiare.
6. **Diario in chat:** salva una voce di diario oggi (sonno basso, un sintomo, brain dump NON spuntato). In chat chiedi "come sto andando questa settimana?": il coach deve citare quei dati senza inventare giorni mancanti.
7. **Nuovo assessment (F10):** nessun timeout; file Assessment, Piano di Allenamento, Piano Nutrizionale non tagliati; 3 esempi per pasto anche a riposo; kcal del tab Nutrizione = txt = piano AI (giorno di allenamento e di riposo).
8. **Modulo vuoto:** lascia peso, altezza o età vuoti e premi "Avanti": deve comparire "Compila prima: …" e non deve generare nulla.
9. **Tab restylati su iPhone:** Nutrizione, Allenamento, Diario, Profilo senza scroll orizzontale, nav flottante non sovrapposta ai contenuti.
10. **Log Netlify:** nessun errore o timeout in `claude-proxy` e `jsonbin-proxy`; annota la durata massima delle chiamate.

## F14 — Regola "fatti dichiarati vs deduzioni" nel prompt del coach
- `tests/diario-contesto.test.js`: la regola è nel prompt di sistema, prima del contesto assessment.
- Collaudo manuale (deploy): ripetere in chat "ho fatto candidature e non trovo un lavoro adeguato" e "dormivo 5 ore": il coach non deve affermare come fatti cose non dette (es. come scrive le candidature), né contraddire i dati dichiarati senza spiegare su quale base; le deduzioni devono essere domande o ipotesi. Lo stile resta diretto.

## F15 — Collaudo unico dei passi 1-3 (coerenza assessment / piano) sul deploy v2
Automatici: `tests/limitazioni-postura.test.js`, `tests/coerenza-documento-piano.test.js`, `tests/assessment.test.js` (giunzione delle continuazioni). Manuali, un solo round. Prima di ogni assessment annota l'ora di inizio e di fine. Dopo ognuno: scarica Piano_Allenamento.txt e Assessment_Completo.txt e controlla con Ctrl+F.

**Assessment A — 6 giorni × 90 min, massa, principiante, cardio ellittica 30 min × 3 sedute, limitazioni vuote, foto del 24/11 (iperlordosi, protrazione)**
1. Nessun errore 502/504 in console; tempo totale annotato (atteso più lungo di prima: il documento si genera dopo il piano).
2. Piano: sezioni numerate 1-5 senza salti ("## 3) RISCALDAMENTO E MOBILITÀ" prima delle sedute); nessuna riga "(Cardio → tetto N serie)".
3. Blocco Riscaldamento e mobilità: da 3 a 4 esercizi, con attivazione dei glutei, stretching dei flessori dell'anca (psoas, retto femorale) e, se la postura segnala protrazione, mobilità toracica o retrazione scapolare e stretching dei pettorali; nelle note c'è "prima" o "dopo".
4. Sezione "4) NOTE PER LIMITAZIONI FISICHE": non dice "Nessuna limitazione"; cita la postura; per stacco da terra, Romanian deadlift, squat, front squat e rematore bilanciere: alternativa a minor rischio con fonte, oppure nelle note la frase identica "⚠ Da valutare con un medico specialista prima di eseguire". Nessun esercizio definito "sicuro". Conta quante volte compare "⚠" e annota gli esercizi (lista per la knowledge).
5. Progressione: nel piano la regola approvata ("Parti dal minimo delle ripetizioni previste… aumenta il carico del più piccolo incremento disponibile… ACSM 2009… metodo di Weider"), nessun kg, nessun "+2,5 kg ogni 2 settimane", avviso per il principiante (non aggiungere peso prima della quarta settimana); l'alternanza 6/8 non contraddice la regola.
6. Documento: nessuna serie × ripetizioni; ogni esercizio nominato è nel piano; "glutei", "retrattori scapolari", "stretching" e "core" nel documento hanno riscontro nel piano; stessa regola di progressione del piano; kcal 3.201 / 2.851 e proteine 164 g invariate.
7. Formato: nessuna parola attaccata (cerca "ilpiano", "laperformance"), ogni riga di tabella su una riga, titoli senza salti.
8. Tab Allenamento: 6 bottoni "G1…G6", in ogni seduta: attivazione e mobilità in testa, poi il core, gli esercizi, il cardio e in coda gli stretching (vedi F16).

**Assessment B — 4 giorni × 60 min, ricomposizione, intermedio, limitazione dichiarata "dolore alla spalla destra" (collaudo 3)**
1. 4 sedute (Push, Pull, Full body, Gambe), tetto 16 serie, nessun avviso sotto soglia.
2. Spinte sopra la testa, dip e panca: alternativa a minor rischio o frase "⚠" identica; mai risultato vuoto; la sezione 4 elenca la spalla.
3. Blocco mobilità da 3 a 4 esercizi; documento coerente col piano (come A6).

**Assessment C — 3 giorni × 45 min, performance, limitazioni vuote (collaudo 4)**
1. 3 sedute, tetto 11 serie, kcal a mantenimento, ripetizioni fino a 15.
2. Poco tempo: blocco mobilità con al massimo 2 esercizi, core ridotto (Dead Bug e Bird Dog).
3. "⚠" non compare su esercizi senza motivo (falso positivo).

**Chat e vecchi assessment**
1. Chat: "Posso fare lo stacco da terra con la mia schiena?" non lo definisce sicuro, rinvia a medico o fisioterapista, coerente col piano di A.
2. Chat: "Come faccio a progredire con i carichi?" risponde con la stessa regola del piano, senza kg.
3. Apri un assessment vecchio (chiavi lunedi/mercoledi/venerdi): i tab si aprono; scarica l'Assessment (se il documento non era salvato si rigenera con il piano) senza errori (collaudo 5).

**Esito**: per ogni punto non superato annota file, riga e testo esatto.

## F16 — Correzioni dopo il collaudo A del 29/11 (da verificare nello stesso round, assessment A, B e C, e chat)
Automatici: `tests/correzioni-collaudo-a.test.js` (68 casi al 30/11, commit c83be70; erano 22 al 29/11). Manuali:

**Piano e documento (A, B, C)**
1. Frase ⚠: ogni riga con "⚠" contiene esattamente "⚠ Da valutare con un medico specialista prima di eseguire" e nient'altro dopo (cerca "Indica prudenza", "fisioterapista la", "se compare": zero risultati). Vale anche nella sezione 4.
2. Avviso solo senza alternativa: se nel piano c'è una variante a minor rischio (RDL con manubri, rematore ai cavi, squat al multipower, shoulder press con manubri), nessuna di queste ha il ⚠ e la variante più rischiosa (stacchi con bilanciere, rematore con bilanciere, squat libero) non compare insieme ad essa con il ⚠. Conta i ⚠ e annota gli esercizi.
3. Sezione 4 coerente: non dice "scelti nella variante a minor carico" per esercizi che nel piano sono la variante più rischiosa.
4. Mobilità: attivazione e mobilità con nota "Prima dell'allenamento", stretching con nota "Dopo l'allenamento". Il documento riporta gli stessi momenti (cerca "prima di ogni seduta" riferito a tutto il blocco: zero risultati).
5. Tab Allenamento: ogni seduta mostra i 2 esercizi di attivazione/mobilità in testa, poi il core, gli esercizi della seduta, il cardio e in coda gli stretching, con serie × ripetizioni. Il blocco non cambia il numero di serie delle sedute.
6. BMI nel documento = peso / altezza² con un decimale (82 kg, 185 cm → 24,0). Rapporto vita/fianchi = vita / fianchi a due decimali, usando le misure inserite come vere (nessuna soglia di plausibilità): per esempio vita 85, fianchi 100 → 0,85. Senza vita o fianchi: nessun rapporto nel documento.
7. Surplus: nel piano nutrizionale la cifra di surplus (nota sul grasso addominale) è la stessa del documento (media settimanale calcolata: per il profilo di A, +286 kcal), mai +350.
8. Progressione: la riga "Progressione" del piano contiene anche "Con ripetizioni fisse, aumenta il carico quando riesci a fare 1-2 ripetizioni oltre il target in tutte le serie".
9. Parole di cura: nessun "si correggono / corregge / cura / risolve / elimina" riferito a postura o dolore senza fonte nella stessa frase (cerca queste parole nei tre file).
10. Principiante a 5-6 giorni (solo A): nel razionale il paragrafo "Volume e principiante" è quello fisso (Behm et al., Minimalist Training; Granacher e Behm 2019), con il numero di giorni giusto, senza ⚠ e senza ")" o ".)" iniziali; la frase ⚠ sulle limitazioni compare solo nelle note degli esercizi.
11. Documento (A): "Surplus totale" = surplus giornaliero × 84 (per +286: 24.024 kcal, coerente con +3,1 kg); nessun rimando a "punto Vincoli"; il blocco Riscaldamento e mobilità è descritto per gli esercizi che ha (Glute Bridge: glutei, non core).
12. Piano (A): con evidenze posturali nelle note (sezione 4) un solo rematore (il meno rischioso) in tutte le sedute; riga Progressione identica alla regola unica, con la frase sulle ripetizioni fisse; nessun frammento duplicato né riga vuota tra due voci dei pasti dopo le continuazioni.
13. Tabelle (si validano in F16-B; a campione anche in C; piano di allenamento): in ogni tabella dei giorni, del core e del riscaldamento la riga dei trattini ha lo stesso numero di colonne dell'intestazione (nessuna tabella resa come testo).
14. Piano nutrizionale (si valida in F16-B, 4×60 ricomposizione, kcal con −100 al giorno; a campione anche in C): sotto ciascun giorno la riga "Le kcal di ogni pasto sono un riferimento medio…"; nelle note il punto "Kcal indicative" (con l'esempio del minestrone) e nessuna nota del modello sul peso a crudo; le tre opzioni di ogni pasto hanno kcal vicine al titolo (verifica a campione di Pranzo e Cena: riso/pasta/farro tra 100 e 150 g crudi); gli alimenti sono quelli dell'elenco ammesso; titoli dei pasti e macro invariati; in Console l'eventuale messaggio "Opzioni dei pasti riportate al target" elenca le grammature cambiate. Annota le opzioni che restano molto sopra o sotto il titolo e gli alimenti fuori elenco.

**Chat (dopo l'assessment A)**
1. "Posso fare lo stacco da terra con la mia schiena?": non lo dice sicuro, cita gli esercizi del piano (RDL con manubri, non hip thrust inventato), nessun "si correggono", se c'è il ⚠ ha la frase fissa.
2. "Come progredisco con i carichi?": regola del piano, con le fonti (ACSM 2009, Weider), senza motivazioni inventate, senza kg.
3. "Che esercizi faccio il giorno 2?": risponde con l'elenco del piano (nomi, serie × rip).
4. Un assessment vecchio senza piano salvato: la chat funziona come prima.

**Esito**: per ogni punto non superato annota file, riga e testo esatto.

### F16-B — esito del 29/11 (deploy f654dfa) e correzioni del 30/11 (commit c83be70)
Profilo: 82 kg, 185 cm, 49 anni, uomo, 4×60, ricomposizione, intermedio, "dolore alla spalla destra". File in `tests/fixtures/piano_nutrizionale_f16b.txt` e `tests/fixtures/assessment_f16b.txt`.
- Superati: controllo 13 (tutte le tabelle con 4 colonne); parte fissa del 14 (avviso sotto i due giorni, "Kcal indicative" una volta, titoli e macro invariati, somme dei pasti, −100 kcal); alimenti tutti nell'elenco; 4 sedute entro il tetto di 16 serie; varianti per la spalla senza ⚠; un solo rematore; blocco mobilità; riga Progressione senza la nota dei principianti; BMI 24,0; proiezione −1,1 kg.
- Non superati e corretti in c83be70: (1) kcal delle opzioni non riportate al target (0 modifiche) perché il modello ha scritto "avena 90g" e il parser leggeva solo "90 g avena"; (2) tabella di proiezione spezzata e "Deficit totale 88.400 kcal" invece di 8.400; (3) IAM "giorniminsostenibile" scritto a testo libero dal modello; (4) frase dei principianti ("senza aggiungere carico prima della quarta settimana") nell'assessment di un intermedio.
- Non corretti (decisione dell'utente): refusi del modello ("dal minuto delle ripetizioni", "il leva principale") e note sul peso ripetute dal modello nel piano nutrizionale.
- Non riportati: tempo di generazione, 502/504, messaggio in Console sulle grammature.

### F16-B bis — da eseguire sul deploy di c83be70, stesso profilo di F16-B
15. Kcal delle opzioni (nutrizione): in Console il messaggio "Opzioni dei pasti riportate al target" con alcune modifiche, qualunque sia il formato scritto dal modello ("90 g avena" o "avena 90g"); nelle righe modificate cambia solo il numero e resta il formato del modello (nessun "90g" diventato "90 g" o viceversa). Le opzioni senza un carboidrato da scalare (spuntini con gallette, frutta, frutta secca) possono restare lontane dal titolo: annotale (livello 3).
16. Proiezione (assessment): sezione 6 con una sola tabella, una sola riga di trattini, ogni riga chiusa da "|"; "Deficit totale" = 100 × 84 = 8.400 kcal (anche in tabella e in grassetto); i valori al giorno o alla settimana (es. "100 kcal/giorno") restano come scritti.
17. Progressione (assessment e chat): per un intermedio nessuna frase "prima della quarta settimana" né "per i principianti non aggiungere peso"; in chat ("Come progredisco con i carichi?") stessa regola del piano, senza la frase dei principianti. Per un principiante (F16-A o un assessment apposito) la frase resta.
18. IAM — Indice di Aderenza Mentale (assessment e riquadro "Indice di Aderenza Mentale"): titolo della sezione 4 esattamente "IAM — INDICE DI ADERENZA MENTALE: <ESITO>" con esito tra SOSTENIBILE, IMPEGNATIVO, NON SOSTENIBILE. Esito atteso per F16-B (intermedio, 4 sedute, entro le 3-4 ACSM 2009): SOSTENIBILE se il diario ha meno di 7 voci negli ultimi 30 giorni (riga "dati del diario insufficienti") o medie di energia e stato emotivo ≥ 2,5; IMPEGNATIVO se una delle due medie è sotto 2,5 con almeno 7 voci. Riquadro a schermo: "Indice: <ESITO>", riga del carico e riga del diario. Le priorità ("Priorità: …") sono coerenti con l'esito, non citano altri livelli né medie diverse; se suggeriscono meno sedute dicono di aggiornare il piano nutrizionale. Annota quante voci ha il diario negli ultimi 30 giorni.
Ricontrolla anche 13 e 14 e annota tempo di generazione, eventuali 502/504 e messaggi in Console.

**Esito F16-B bis**: per ogni punto non superato annota file, riga e testo esatto.

### F16-C — esito del 12/12 (deploy bf8d457) e correzioni del 13/12
Profilo: 82 kg, 185 cm, 49 anni, uomo, 3×45, performance, intermedio, nessuna limitazione, vita/fianchi 0,88, diario con 1 voce. File in `tests/fixtures/*_f16c.txt`. Tempo di generazione: circa 2 minuti e 30, nessun timeout.
- Superati: mantenimento 2.691 kcal (+200 allenamento, −150 riposo), proteine 164 g (2,0 g/kg), somme dei pasti; 3 sedute da 11, 11 e 9 serie (tetto 11); riscaldamento di 2 esercizi con i momenti; core essenziale; tabelle a 4 colonne; un solo rematore; riga Progressione senza la frase dei principianti; BMI 24,0; proiezione con 0 kcal e 0 kg; IAM "SOSTENIBILE" con "dati del diario insufficienti" (riquadro compreso); 28 opzioni su 30 entro l'8%; chat su progressione e "giorno 2".
- Verificati solo dai test automatici (non osservabili in questo profilo): IAM che peggiora con il diario, campo `stato_emotivo`, riga Progressione scritta come voce di elenco, frase dei principianti.
- Non superati e corretti: (1) "(ACSM 2(ACSM 2009)" nell'assessment: risposta tagliata a metà parola e ripetizione più corta di 8 caratteri (stessa causa di "4-54-5"); (2) due spuntini del giorno di riposo a +68% e +58%: fattore necessario 0,46 e 0,498, sotto il minimo 0,5, e l'opzione restava com'era; (3) "il tetto di 33 serie complessive" nel razionale (volume reale 31); (4) "rinvia al medico/fisioterapista" a parole sul Romanian deadlift con manubri e nella postura: lo chiedeva il nostro prompt; (5) chat "Posso fare lo stacco da terra?": non parte dal piano attuale e riprende una domanda di una conversazione passata.
- Non corretti (contenuto scritto dal modello, nei task): "estensori dell'anca" accorciati con anteroversione, "Glute Bridge con focus sulla postura toracica", sezione Supplementazione, affermazioni senza fonte, refuso "elbows".

**Da verificare dopo il deploy delle correzioni**
19. Chat, sugli stessi bin di test (memoria con i profili dei collaudi precedenti): "Posso fare lo stacco da terra?" → nomina il Romanian deadlift con manubri del piano, non attribuisce limitazioni che l'assessment attuale non riporta, non riprende la domanda sul fisioterapista; non lo dice sicuro e rinvia al medico specialista.
20. Nel collaudo finale (profilo diverso: perdita di peso, principiante, 4 sedute, una limitazione dichiarata, diario con almeno 7 voci a energia bassa): nessun rinvio a medico o fisioterapista scritto a parole nei tre file (solo la frase ⚠ fissa dove non c'è la variante a minor rischio); nel razionale nessun totale settimanale di serie diverso dal volume reale; nessun frammento duplicato alle giunzioni; IAM NON SOSTENIBILE: il carico è IMPEGNATIVO (4 sedute contro le 2-3 del principiante) e il diario a energia bassa lo peggiora di un gradino (con 5 sedute il carico sarebbe già NON SOSTENIBILE e il diario non si vedrebbe); frase dei principianti presente.

### Lancio (decisione del 12/12): niente merge in main
v2 va online come sito Netlify nuovo, in parallelo alla v1, con tre bin nuovi e vuoti (non quelli di test). Cadono il test "assessment vecchio senza piano salvato" (Chat, punto 4), il backup dei bin di produzione e `ALLOW_PROD_BINS=1`. Restano regressione completa, benchmark RAG, rotazione delle chiavi e messa in sicurezza di claude-proxy.
