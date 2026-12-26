# Coach App — Piano delle prossime sessioni

**Aggiornato il 26/12/2026, 14:30**, dopo la pubblicazione del commit `dac7fd1` su v2. Questa prima parte è il piano valido. La parte "Storico" più sotto è il piano scritto il 20/12 e le decisioni del 24 e 25/12: resta per intero.
Priorità e stato restano su Todoist (progetto "🏋 Coach App — Backlog"); questo documento non li sostituisce.

Regole che valgono per tutte le attività: solo branch v2; una attività alla volta; prima la simulazione, poi la decisione, poi lo sviluppo; test con il codice; commit in locale e push solo quando lo dice Gianluca; peer review di Fable; Master Document e registro aggiornati a fine sessione.

## Dove siamo

| Wave | Contenuto | Stato al 26/12, 14:30 |
|---|---|---|
| 1 | Test automatici, fonti fisse, coerenza, note, stretching, allergie | Sviluppata e pubblicata (`dac7fd1`). Da confermare con il modello vero |
| 2 | Registro dei token e una generazione vera | Prossima |
| 3 | Testo dei brani, documenti sulle limitazioni, avvisi su altri esercizi, benchmark | Dopo il registro; serve Gianluca su Colab |
| 4 | Ritest F16-E | Criteri pronti su Todoist, tre prove |
| 5 | Check mensile e diario | Dopo il ritest |
| 6 | Multi-utente, limiti di spesa, blocco dell'assessment, casi limite dei macronutrienti | Dopo il check mensile |
| 7 | Collaudo finale (F16-D, F16-C, profilo femminile) e lancio | Ultima |

**Rischio principale oggi:** le modifiche del 25 e 26/12 non sono mai state provate con il modello vero. Più se ne aggiungono, più è difficile capire quale ha causato un difetto.

## Prossimi passi, in ordine

### 1. Peer review di Fable (prima di ogni prova)

- Cosa rivedere: `git diff 8db1539..dac7fd1 -- index.html netlify` (26 commit di codice dal 24 al 26/12, circa 2.100 righe aggiunte).
- Dove guardare per primo, per rischio:
  1. `completaProteine`, `sostituisciOpzione`, `riduciNonProteici`: riscrivono i menu di tutti gli utenti, anche senza allergie.
  2. Riconoscimento delle allergie dal testo libero e della parola "vegano" (negazioni, "non sono vegano", "vegano ma mangio uova").
  3. Coerenza tra sedute ed esercizi: riscrive frasi dell'assessment.
  4. Decisione B: citazioni tolte quando manca la prova.
  5. Ricerca in chat in due lingue e `claude-proxy.js`.
- Domande per Fable: casi in cui il codice peggiora un testo giusto; casi non coperti dai test; regole senza una fonte dichiarata.
- Esito: elenco dei difetti con gravità. Quelli gravi si correggono prima della generazione vera.

### 2. Registro dei token (task P2)

- **Problema**: nessuno sa quanto costa un assessment. Il 24/11 il credito è finito durante i collaudi.
- **Idea**: Anthropic restituisce i token usati in ogni risposta. L'app li somma per chiamata e per assessment e li scrive in console; il prezzo per milione di token è un parametro.
- **Da decidere dopo la simulazione**: dove salvarli. Proposta: da subito nel bin, con il campo `userId`, così servono anche per i limiti per utente (wave 6).
- **Rischio**: basso, sola lettura della risposta. Da coprire: risposta senza dati sui token, richieste interrotte a 30 secondi (il costo può esserci ma non arriva).
- **Collaudo**: il totale del registro va confrontato con la pagina Usage della Console Anthropic nella stessa ora.

### 3. Generazione vera

- Con il registro attivo si esegue la Prova 1 del ritest (task P1): misura i costi e collauda le modifiche del 25 e 26/12 con la stessa spesa.
- Proposta da confermare con Gianluca: fare in quella sessione anche le Prove 2 (latte, uova, soia) e 3 (vegano), perché non dipendono dalla knowledge. Dopo la wave 3 resterebbe un controllo breve su fonti e avvisi.

### 4. Wave 3, knowledge

Dettaglio al punto 5 dello storico (testo intero dei brani), con le decisioni del 26/12: interruttore 33, 60 o 100%, una sola indicizzazione, lordosi tra gli argomenti, avvisi su affondi, panca, dip e trazioni solo con fonti.

## Attività del piano del 20/12: cosa è stato fatto

| Attività dello storico | Esito |
|---|---|
| 1. Etichette delle fonti per il modello | Fatta il 24/12 (`227bf7c`) |
| 2. Blocco delle fonti completo | Fatta il 26/12 (`e0b9b3f`), in test |
| 3. Tabella delle limitazioni e collaudo F16-E | Fatta il 24 e 25/12; ritest da fare |
| 4. Lingua delle domande in chat | Fatta il 24/12 (`6a33dc7`) |
| 5. Testo intero dei brani | Wave 3 |
| 6. Collaudo finale | Wave 7 |

---

# Storico: piano del 20/12/2026 e decisioni del 24-25/12

Scritto il 20/12/2026, a fine sessione, dopo il collaudo F16-C delle 21:50 (commit `f778f81` su v2).
Serve a riprendere il lavoro senza ricostruire il contesto. Per ogni attività: problema, soluzione tecnica, rischi e impatti, come si collauda.
Le priorità e lo stato restano su Todoist (progetto "🏋 Coach App — Backlog"); questo documento non li sostituisce.

Regole che valgono per tutte le attività: solo branch v2; una attività alla volta; test con il codice; anteprima prima del commit; commit in locale e push solo quando lo dice Gianluca; peer review di Fable prima del push; Master Document e registro aggiornati a fine sessione.

---

## Prossima sessione

### 1. Etichette delle fonti per il modello (punto 2 del task "Citazioni nei piani")

**Problema**
- Nel collaudo delle 21:50 il modello ha ricevuto le fonti giuste ma ha scritto 11 volte "secondo le fonti della knowledge" (scheda 1, nutrizione 4, assessment 6). Esempio: "1,2-2,0 g/kg, 0,3 g/kg per pasto" viene da ACSM 2016, ricevuta, ma non citata.
- Causa: il proxy passa ogni brano con il nome del file (`[Fonte: Nutrition and Athletic Performance.pdf]`, `[Fonte: doc_1300961180824 (1).pdf]`). La regola dice di scrivere autore e anno solo se compaiono nel testo ricevuto; nei brani spesso non ci sono. Il modello ripiega sulla formula generica.
- La formula dà autorità a frasi che il lettore non può verificare.

**Soluzione tecnica**
1. Una tabella unica nome del file → etichetta citabile ("ACSM 2016", "Kerksick 2018", "Schoenfeld" per i libri senza anno). La tabella oggi esiste solo in `index.html` (`CLASSIFICAZIONE_FONTI`, campi chiavi e anni). Il proxy non può leggerla.
   - Proposta: un file dati `netlify/functions/fonti-citazioni.json` letto dal proxy. Un test verifica che coincida con `CLASSIFICAZIONE_FONTI` (stessi file, stesse chiavi e anni), così non si disallineano.
2. Il proxy scrive ogni brano come `[Fonte: ACSM 2016 — nutrizione e prestazione]`. Il file delle regole interne resta "documento interno dell'app".
3. Prompt dei documenti: "per citare usa l'etichetta della fonte tra parentesi, così com'è (autore e anno); se l'etichetta non ha anno, non citare tra parentesi; non scrivere mai 'secondo le fonti della knowledge'".
4. Rete di sicurezza nel codice: toglie la formula residua dai documenti (con la virgola o il "secondo" che la precede, rimettendo la maiuscola se apre la frase) e conta in console quante volte lo fa.
5. In un primo momento le etichette valgono solo per piani e assessment (richieste con `ricercheRAG`). La chat resta com'è finché non si fa il test della chat (attività 4).

**Rischi e impatti**
- Più citazioni nel testo → più lavoro per il controllo delle citazioni. Le etichette usano le stesse chiavi del controllo, quindi passano.
- Attribuzione sbagliata tra fonti ricevute (il modello cita ACSM 2016 per una frase che viene da Helms): il controllo verifica che la fonte sia stata ricevuta, non che sostenga la frase. Limite noto, da guardare a campione nei collaudi.
- Citazioni narrative senza anno ("Secondo Bertuccioli et al. (citati nelle fonti della knowledge)") oggi sfuggono al controllo: aggiungere un conteggio in console delle forme "X et al." senza anno, senza toglierle.
- Il file JSON va aggiornato insieme alla classificazione a ogni nuova fonte: lo garantisce il test.

**Collaudo**: F16-C (confronto con le 21:50): la formula non compare; le citazioni con autore e anno corrispondono alle fonti del blocco; numeri invariati.

### 2. Blocco delle fonti completo (punto 3 del task "Citazioni nei piani")

**Problema**
- Il blocco "FONTI CONSULTATE DALL'APP" elenca solo le fonti trovate dalla ricerca. Le fonti citate nei testi scritti dall'app (Supplementazione: Kreider 2017, EFSA, Ministero della Salute 2022, UEFA 2020, Guest 2021, AIS, Jäger 2025; scheda: ACSM 2009, Weider, Iversen 2021, Granacher e Behm 2019) non ci sono. Chi legge vede citazioni che il blocco non spiega.

**Soluzione tecnica**
1. Aggiungere a ogni voce di `FONTI_FISSE_APP` un nome leggibile.
2. `applicaFontiDocumento` cerca nel testo finale le citazioni delle fonti fisse (stesso riconoscimento del controllo delle citazioni) e le elenca in una prima voce "Citate dalle regole dell'app"; sotto restano le fonti trovate dalla ricerca, per gruppo. Senza doppioni (Kerksick può essere in entrambe).
3. Nomi da confermare con Gianluca prima di scriverli (non vanno scritti a memoria): ACSM 2009, Iversen 2021, AIS, Granacher e Behm 2019, Ministero della Salute 2022, UEFA 2020.

**Rischi e impatti**: basso. Il blocco è sempre l'ultimo del documento e i parser lo ignorano (test già presenti). Il blocco si allunga di una riga.

**Collaudo**: insieme all'attività 1, stesso assessment.

### 3. Tabella delle limitazioni e collaudo F16-E

**Problema**
- "protrusione L5-S1" (la limitazione reale di Gianluca) non viene riconosciuta da `KB_LIMITAZIONI`: la ricerca dedicata alla limitazione non parte e la console scrive "nessuna parola chiave riconosciuta".

**Soluzione tecnica**
1. Aggiungere a `KB_LIMITAZIONI` protrusione, discopatia, bulging e le sigle L4-L5, L5-S1 → "lumbar disc protrusion". Valutare anche sciatica, stenosi, spondilolistesi.
2. Test: frase attesa per "protrusione L5-S1"; nessun falso positivo su testi comuni.
3. Collaudo F16-E: uomo 49 anni, 82 kg, 185 cm, stesse foto, vita/fianchi 0,88; Definizione (deficit), 4 sedute da 60 minuti, intermedio, limitazione "protrusione L5-S1".

**Cosa verifica F16-E**
- Ricerche su deficit calorico e proteine in deficit; ricerca dedicata alla limitazione (righe "Ricerca knowledge" in console).
- Struttura a 4 sedute, tetto di serie e volume per gruppo con 60 minuti.
- Regola delle limitazioni fisiche (task "Regola per le limitazioni fisiche", da collaudare con F16): esercizio a minor rischio o con beneficio documentato, avviso ⚠ solo senza alternativa.
- Terzo dato per il monitoraggio della postura (stesse foto): confrontare il significato dei rilievi con 12/12, 20/12 15:24 e 21:50.

**Rischi e impatti**: basso per il codice. Nella knowledge potrebbe non esserci una fonte specifica sulla protrusione: si vedrà dal punteggio in console (lacuna da annotare nel task della knowledge, come per il ginocchio).

### 4. Test della chat sulla lingua delle domande

**Problema**
- La chat cerca ancora con la domanda dell'utente in italiano. Il 22/11 e oggi in Colab le frasi in italiano hanno dato punteggi più bassi di 0,15-0,2 e fonti divulgative (Bruscia, Weider) al posto degli studi in inglese.

**Soluzione**: prima solo un test, senza codice. 4-5 domande in chat in italiano su temi coperti da studi in inglese: volume per gruppo muscolare, proteine e distribuzione, differenze uomo-donna nell'ipertrofia, perimenopausa e allenamento. Criterio: nella riga "Fonti consultate dall'app" arrivano gli studi (Schoenfeld, Refalo 2025, Behm, Kerksick, women-06-00047) e non solo Bruscia o Weider.

**Se il test non passa**: nel proxy, per la chat, cercare con la domanda in italiano e con la sua traduzione in inglese insieme, riusando l'unione delle ricerche già scritta (`unisciRicerche`). La traduzione costa una chiamata breve in più.

**Rischi e impatti**: la traduzione aggiunge circa un secondo alla risposta della chat e un piccolo costo; una traduzione sbagliata porta fonti fuori tema (mitigato perché si cerca anche con l'italiano). Interagisce con la soglia di Tavily (task di monitoraggio).

---

## Dopo

### 5. Testo intero dei brani (task P1 "Recupero RAG: salvare il testo intero del chunk")

**Problema**
- Circa 7.000 brani vecchi hanno nei metadati di Pinecone solo i primi 1.000 caratteri (su circa 3.000). La ricerca usa il brano intero, ma il modello ne legge un terzo. Ora che arrivano le fonti giuste (Schoenfeld, ACSM 2016, Helms), il limite pesa di più.

**Soluzione tecnica (Colab)**
1. Per ogni PDF già indicizzato: estrarre il testo e ricreare i brani con le stesse regole (500 parole, sovrapposizione 50) e gli stessi ID (`nomefile_md5[:16]`), usando il nome del file esattamente come nell'indice (alcuni hanno " (1)").
2. Aggiornare solo i metadati (`testo` intero) dei brani con ID corrispondente: nessun nuovo embedding, costo quasi nullo.
3. Contare i brani aggiornati e quelli senza corrispondenza: se un file non corrisponde, fermarsi e capire prima di procedere.
4. Nella stessa sessione: separare "Energy needs" (caricare solo Frankenfield 2005, togliere i vettori del file vecchio, aggiungere la riga di classificazione e l'etichetta); verificare se Khalafi 2023 esce per "resistance training in women during menopause".

**Rischi e impatti**
- Contesto più lungo: 6 brani × circa 3.000 caratteri ≈ 18.000 caratteri (oggi circa 6.000). Più costo per generazione e più tempo, con il limite di 30 secondi di Netlify per richiesta già vicino nelle generazioni lunghe. Mitigazione: tetto per brano (per esempio 2.000 caratteri) da decidere misurando i tempi.
- Se la suddivisione non coincide con quella originale, gli ID non corrispondono: da qui il conteggio al punto 3.
- Va rifatto il benchmark RAG (riferimento 4,7) per confermare il miglioramento.

### 6. Collaudo finale

- F16-D (perdita di peso, principiante, 4 sedute, una limitazione, diario con almeno 7 voci a energia bassa) e F16-C come regressione.
- Se le attività 1 e 2 passano: chiudere "Citazioni nei piani".
- Verificare anche "Continuazioni: testo duplicato alla giunzione": nel collaudo delle 21:50 "0,88" è stato spezzato su due righe ("0," / "88."), probabile giunzione di una continuazione andata a capo a metà numero. Se si conferma sul testo grezzo: in `unisciContinuazione`, quando la parte precedente finisce con una cifra o una virgola decimale, unire senza a capo.

---

## Da monitorare (nessuno sviluppo ora)

- Analisi posturale diversa a parità di foto (task P3): confrontare il significato dei rilievi a ogni collaudo con le stesse foto.
- Soglia di Tavily: da oggi riguarda solo la chat.
- Profilo femminile: dopo l'autenticazione multi-utente.

---

## Decisioni del 24/12/2026 dopo i collaudi F16-C, F16-E e chat

### A. Rinvio al medico (confermata da Gianluca il 24/12)
- **Causa trovata**: l'assessment riceve due istruzioni opposte (REGOLA_AFFERMAZIONI "rinvia al medico o al fisioterapista"; istruzioniDocumentoDaPiano "non scrivere inviti a consultare il medico").
- **Principio**: il modello riconosce, il codice scrive.
- **Assessment**: togliere dai prompt di assessment e piani il permesso di rinviare al medico; il modello riporta le parole esatte dell'utente (campi Limitazioni e Preferenze alimentari) nella prima chiamata; il codice verifica che ci siano nel testo inserito e scrive la frase fissa: "Hai dichiarato: [parole]. L'app non valuta patologie e non sostituisce il medico: confrontati con lui prima di iniziare." Campo Limitazioni compilato = frase sempre presente, salvo "nessuna", "no" e simili: il modello può aggiungere casi, non toglierne. Ogni altra frase che nomina una figura sanitaria viene tolta (se il rinvio è tra parentesi, solo la parentesi).
- **Chat** (secondo passo, collaudo proprio): segnale in testa alla risposta, letto e tolto dal codice; frase "Hai segnalato: [parole]. L'app non valuta patologie e non sostituisce il medico: confrontati con lui.", una volta per limitazione; se manca nell'assessment, invito ad aggiungerla. I rinvii scritti dal modello restano (urgenze).
- **Non cambiano**: avvertenza finale, casella "Ho letto e capito", avviso ⚠ sugli esercizi.
- **MVP3**: valore della presa d'atto e conservazione della prova (task verifica legale).
- **Sviluppata in locale il 24/12** (assessment e chat), da collaudare.

### Incoerenze trovate leggendo tutte le istruzioni passate al modello (24/12)
Corrette con la decisione A: (1) assessment con permesso e divieto di rinviare al medico; (2) piani con "non adattare il piano da solo" e "adatta gli esercizi alla limitazione"; (3) chat che ignorava una limitazione dichiarata oggi perché assente dall'assessment; (4) documento autorizzato a riportare ⚠ anche senza un esercizio.
Aperte:
- a. (CORRETTA in locale il 24/12: esercizi e serie in un solo punto, scelti in base alla durata; controllo sul numero con riscrittura) Core: "solo Dead Bug e Bird Dog" con poco tempo, ma la riga dopo elenca le serie di tutti e quattro gli esercizi.
- b. Proiezione breve a schermo (chiamata 5): chiede numeri su peso, misure e forza senza passare il deficit calcolato; può contraddire la proiezione del documento. **Risolta con la decisione E (24/12/2026).**
  - Riquadro e sezione 6 del documento li scrive il codice; la chiamata 5 resta solo nella modalità precedente.
  - Interruttore: `PROIEZIONE_MODO` in `index.html` ('app' nuova, 'modello' precedente). Prova senza pubblicare: `?proiezione=modello` nell'indirizzo. A schermo si cambia subito; per il file e per il testo del modello serve un nuovo assessment. Un assessment generato in modalità 'app' non ha il vecchio testo del modello.
  - Quando la nuova è collaudata: togliere la modalità 'modello' e l'interruttore.
- h. Sottopeso (BMI sotto 18,5) che sceglie Definizione o Perdita peso: **escluso per ora** (decisione di Gianluca, 24/12/2026), perché l'app è dichiarata per persone in buona salute. Da sapere: oggi non c'è un blocco, `calcolaNutrizione` assegna comunque un deficit. Collegato: in 840 combinazioni su 1.620.000 il minimo di carboidrati porta sopra il mantenimento chi vuole dimagrire.
- Difetti del 24/12 sviluppati, da collaudare: dati del piano in chat, McKenzie, postura e protrusione, proteine totali, tabella del riscaldamento, accesso scaduto, ricerca in chat in due lingue. In console: `Ricerca in chat`, `Note tecniche, retroversione`, `Citazioni`, `Ricerca web`.
- Se in chat i numeri del piano sono ancora sbagliati: aggiungere un controllo del codice sulla risposta, con riscrittura del modello.
- Decisione C = task Todoist `6j5hM6pm69Q8f374` (Knowledge: documento su esercizi e limitazioni fisiche): stessa attività, un solo punto di lavoro. Quando la fonte sulla protrusione è indicizzata, rivedere `togliNessoPosturaDisco` e `REGOLA_POSTURA_DISCO`, che oggi vietano il nesso.
- Criterio per ogni soluzione (Gianluca, 24/12/2026): prima di proporre, confrontare con una simulazione solo codice, solo modello e insieme. Il modello interpreta, il codice verifica e decide; se il modello sbaglia o tace il risultato resta prudente.
- c. (VALUTATA il 24/12, NON SI INTERVIENE, decisione di Gianluca: zero impatti visibili. Nota: le chiamate 2, 3 e 4 producono testi di riserva mai usati nei nuovi assessment; da riprendere con il registro dei costi) Piano breve (chiamata 2): formato fisso Push/Pull/Total Body qualunque sia il numero di sedute, senza regole sulle limitazioni; si usa solo se manca il piano completo.
- d. (SVILUPPATA in locale il 24/12: etichette anche in chat; via le istruzioni che facevano scrivere "knowledge"; controllaCitazioniChat prima di mostrare la risposta, con le fonti di tutta la conversazione; web valido solo se cita un sito ricevuto; "IOC 2018" unificato in "Maughan 2018") Fonti in chat: "scrivi 'secondo le fonti della knowledge'", formula vietata nei piani.
- e. (SVILUPPATA in locale il 24/12, vedi Decisione B) Citazioni: LIMITAZIONI FISICHE chiede di citare la fonte sull'esercizio, PAROLE DI CURA accetta qualunque citazione (decisione B).
- f. Peso perso: "dividilo tra massa grassa e magra in modo coerente", senza criterio (decisione E).
- g. (VALUTATA il 24/12, NON SI INTERVIENE, decisione di Gianluca: 0 casi su 6 assessment veri; la frase alternativa rischiava di togliere le proteine e di far interpretare il rapporto vita/fianchi) Punto 3 dell'assessment: "obiettivi realistici", ma i vincoli vietano obiettivi numerici in quel punto.

### Ricerca web in chat: due barriere (24/12, sviluppate in locale)
- **Problema**: la lista dei 18 siti, approvata per gli integratori, controlla il sito e non l'argomento; vale per ogni domanda. "Posso fare lo stacco da terra?" ha portato Fulmini (ISS), Vite percorse (ISS) e un testo su Napoli (Springer), tutti siti ammessi.
- **Barriera 1, pertinenza**: il proxy scarta i risultati con voto Tavily sotto `SOGLIA_WEB` = 0,4. Valore iniziale prudente, NON misurato. Senza voto la pagina si tiene.
- **Barriera 2, uso reale**: in fondo alla risposta solo le pagine web citate; se il testo dice "web" senza dire quale, tutte.
- **Monitoraggio nei test**: riga di console "Ricerca web: ammesse N [voto titolo (sito)]; scartate per pertinenza N [...]". Annotare i voti delle pagine giuste e sbagliate; se si sovrappongono o la soglia non separa, misurare in Colab con una decina di domande.
- **Da sapere**: nella riscrittura per le parole di cura la ricerca parte sul testo "Riscrivi la tua ultima risposta…" (comportamento già presente, non modificato).

### B. Citazioni che fanno dire alla fonte una cosa che non dice (decisa il 24/12, sviluppata in locale)
- **Problema**: 6 citazioni su 19 nei documenti del 24/12. La fonte era arrivata, ma non diceva quella cosa.
- **Soluzione scelta da Gianluca (quella completa)**: il modello indica, il codice verifica.
  1. Spinte rimosse: niente citazione per giustificare un esercizio; una citazione non fa più passare le parole di cura.
  2. Divieti: con il nome di un esercizio solo fonti sull'allenamento (o sulla nutrizione, se la frase parla di nutrizione); con il somatotipo solo fonti che ne parlano; studi su atleti (Baranauskas 2024, Konovalchuk 2025) mai.
  3. Prova: `[[prova: parole esatte del brano]]` dopo ogni citazione; il codice controlla che esistano nel brano ricevuto e che i g/kg coincidano, poi la toglie. Non richiesta per le fonti scritte nelle regole dell'app e per una fonte già provata nello stesso documento o conversazione.
- **RIPIEGO, se nei test la prova fa perdere citazioni corrette**: una sola costante in index.html, `PROVA_CITAZIONI`. `'osserva'` = non toglie, scrive in console; `'spenta'` = restano solo i divieti.
- **Scartata**: un argomento per ognuna delle 69 fonti. Su testi mai usati toglieva 2 citazioni corrette (Kerksick 2018, Weider).
- **Limiti**: una prova vera ma fuori tema passa se non scatta un divieto; i numeri si confrontano solo in g/kg.
- **Nota tecnica**: il proxy manda i brani all'app (mai le regole interne) e l'app li ripassa al modello nelle continuazioni: più token in ingresso.
- **Cosa guardare nei test**: riga "Citazioni …: prova valida N; fuori argomento tolte N [...]; prova non valida tolte N [motivo]". Contare le citazioni corrette perse.

## Difetti del collaudo F16-E a 45 minuti (25/12/2026, deploy 3a604ab): da analizzare uno alla volta con Gianluca

Profilo: F16-E con 4 sedute da 45 minuti. Superati: numeri, proiezione a schermo e nel file, core, tetto di serie, citazioni nei documenti, dati del piano in chat, ricerca in due lingue, ora dei messaggi, memoria. Mai scattati: filtri su retroversione, McKenzie, postura e protrusione; avviso di accesso scaduto; soglia web.

**Alta**
1. Calf raise in piedi al multipower con avviso ⚠, senza proporre varianti. Simulato: calf raise alla leg press; attenzione, verrebbe contato tra i quadricipiti. Aperto: quando sostituirlo (task 6j5pxCRj6R7pf2mW).
2. Chat già aperta prima della generazione: resta il piano vecchio (visto nel codice).
3. Chat: dose di collagene (15 g) contro REGOLA_INTEGRATORI_CHAT (task 6jCj56rRjgppXc5W).

**Media**
4. Blocco ripetuto alla giunzione con titolo rotto ("## protrazione delle spalle"): riprodotto, il testo si interrompe su un titolo (task chiuso 6j63j5Hgv9Phr864, riapertura non ancora decisa).
5. Nutrizione: "carboidrati ridotti la sera" a riposo, ma la cena ne ha il 40%.
6. Chat: "almeno 30-40 g a pasto" contro spuntini da circa 22 g; Jäger 2017 indica 20-40 g.
7. Chat: stanchezza dedotta dalle poche voci del diario.
8. Abductor machine non contata tra posteriori e glutei.
9. Assessment: giudizio sul grasso "androide" (decisione di Gianluca).
10. togliNessoPosturaDisco scambia "protrusione addominale" per quella del disco.
11. "Antiversione" non riconosciuta come sinonimo di anteroversione.
17. Chat: citazioni accettate senza prova se la fonte è fissa o già provata una volta (proteine: 5 citazioni, 0 prove) (task 6j4hvpmFJJRG6r34).

**Bassa**
12. Chat: tabelle mostrate con le barre.
13. Chat: "fonti ricevute ora", "ti ho già risposto prima".
14. Assessment: "media settimanale" invece di giornaliera; "Rimanda al piano".
15. Falso allarme sullo stretching ("... dopo"): riscrittura inutile del documento.
16. Console: manca la prova scritta dal modello per le citazioni tolte.

### Esito dell'analisi delle cause (25/12/2026, notte)

| N. | Causa trovata | Stato |
|---|---|---|
| 1 | Il calf raise non è nella tabella delle varianti: l'avviso lo decide il modello, volta per volta | Sviluppato (`5dc9234`) |
| 2 | L'assessment si legge solo se la conversazione è vuota | Sviluppato (`254c098`) |
| 3 | Il divieto (20/12, commit 178c0b8) c'è, ma è una frase in fondo a una regola lunga e nessun controllo lo verifica. Secondo caso dopo il ribosio | Sviluppato (`d8a607d`) |
| 4 | Testo interrotto su un titolo, il modello riparte dal paragrafo prima; l'unione riconosce solo ripetizioni fino a 200 caratteri | Sviluppato (`5cd683e`) |
| 5 | Il 40% viene dalla tabella fissa RIPARTIZIONE_PASTI, senza fonte annotata, non dal modello. Kcal e macro dei pasti non tornano tra loro | Sviluppato (`8159441`) |
| 6 | Non è un errore: Helms 2014 indica almeno 30-40 g a pasto. I grammi dei pasti arrivano già alla chat | Sviluppato (`d8a607d`) |
| 7, 9, 12 | Decisione dell'utente: non toccare | Chiusi |
| 8 | Abductor machine non riconosciuta | Sviluppato (`8159441`) |
| 10 | Nel collaudo la frase non è stata tagliata. Rischio solo con un nesso esplicito | Sviluppato (`dceabf5`) |
| 11 | Sinonimo mancante | Sviluppato (`249e400`) |
| 13 | "fonti ricevute" sono parole del nostro prompt; "ti ho già risposto" è memoria, normale | Sviluppato (`dceabf5`) |
| 14 | "media settimanale" e "rimanda al piano" sono parole del nostro prompt | Sviluppato (`2ce80f3`) |
| 15 | Il codice riconosce "dopo l'allenamento" ma non "dopo:" | Sviluppato (`dceabf5`) |
| 16, 17 | Regola nostra: niente prova per fonti fisse o già provate. Nessuna citazione sbagliata trovata | Sviluppato (`2ce80f3`): solo console |
