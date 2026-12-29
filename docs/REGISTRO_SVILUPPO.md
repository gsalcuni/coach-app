# Coach App — Registro di sviluppo

Registro incrementale delle sessioni di sviluppo: ogni giornata di lavoro aggiunge una voce in cima, le voci precedenti non si modificano né si cancellano. Le voci le scrive Claude durante la sessione (anche per versioni non committate) e l'attività programmata delle 23:30 (ora italiana), che nei giorni con commit su v2 o task chiusi su Todoist completa la voce del giorno e invia una notifica.
Per ogni voce: data, versione (commit o "non committato"), cose chiuse con problema e soluzione, next steps.
Lo storico precedente al 12/12/2026 è nel Master Document, Parte II (Fasi 1-6).

---

## Sessione del 29 dicembre 2026

**Versione:** pacchetto delle correzioni inviato su v2 nel pomeriggio, su richiesta di Gianluca. Punto di ripristino: `dac7fd1`.
Commit di oggi su `v2`: `50f3587`, `0d485d1`, `1cb1f4f`, `a2b53a2`, `c2c743c`, `2807d53`, `4c6b72a`, `5553a57`, `c5651e2`, `37e7c3b`, `76ea0c7`, `0cad0f4`, `0c3d825`, `c5e52fc`, `9a6b895`, `0756f7a`, `512a909` (unione), `e88c6cc`.

### Sistema di revisione indipendente (peer review)

- Decisione di Gianluca: si parte solo con OpenAI (GPT-6.3 Astra), Fable si valuta dopo.
- La revisione gira su un repository privato separato, mai collegato a Netlify. Chiave OpenAI dedicata, tetto di 20 $ al mese. Collaudo del collegamento riuscito.
- Prova sulla versione `dac7fd1` e sui documenti del 26/12, con criteri scritti prima: 10 difetti noti ritrovati su 17 (3 gravi su 4), 1 falso allarme su 36 dovuto a un errore del pacchetto (durata 45 invece di 60 minuti), 22 problemi nuovi confermati riproducendoli o leggendo il codice.
- Soglie raggiunte (almeno 3 gravi su 4 e 10 su 17), la seconda di stretta misura.
- Il dettaglio dei problemi nuovi sta nel documento privato della revisione: questo repository e' pubblico e non sono ancora corretti.

### Correzioni per pacchetti (notte del 29/12)

- 40 difetti aperti divisi in sette pacchetti. Per ognuno: problema, soluzione, simulazione, rischio, revisione di GPT. Si sviluppa solo ciò che passa.
- Pacchetto 1: approvata e sviluppata in locale (`50f3587`, non pubblicata) la correzione delle lettere accentate divise tra due pezzi della risposta. Gli altri tre difetti sono stati respinti in sette revisioni; l'ottava versione è pronta e non ancora rivista.
- Pacchetto 2 (allergie): soluzioni e simulazione pronte, prima revisione da fare.
- Lavori fermi: il progetto OpenAI ha raggiunto il limite di spesa di 20 $ (circa 1,1 milioni di token in 8 revisioni riuscite).
- I prototipi stanno nei rami locali `pacchetto1` e `pacchetto2`, mai inviati al repository pubblico.

### Sviluppo dei difetti aperti (29/12, pomeriggio e sera)

- Protocollo di sviluppo e revisione 2.2 confermato: gruppi piccoli, prove prima della revisione, al massimo due revisioni, limite di spesa.
- Su richiesta, sviluppo in locale di tutti i difetti aperti senza revisione di GPT (limite di spesa OpenAI raggiunto): la revisione resta da fare prima della pubblicazione.
- Ramo locale `sviluppo` (mai inviato al repository pubblico), 14 commit, uno per gruppo: 30 difetti sviluppati, 6 in parte, 3 fermi in attesa di una decisione. 562 test superati, 1 segnato come limite noto.
- Sono cambiate alcune richieste al modello (chat, documento assessment, due chiamate sostituite dal calcolo dell'app): serve una generazione vera prima di pubblicare.
- Stato per difetto nel documento "Coach App v2: correzioni per pacchetti".

### Pubblicazione su v2 (29/12, 17:40)

- Dopo le decisioni di Gianluca: 31 difetti sviluppati, 6 in parte, 1 rinviato alla knowledge sulle limitazioni, 1 da monitorare. In chat ogni citazione vuole la sua prova.
- 562 test superati, 1 segnato come limite noto. Ripristino a `dac7fd1` provato su una copia.
- **Non fatto:** revisione di GPT (solo le lettere accentate sono approvate) e generazione con il modello vero. Il collaudo dopo la pubblicazione è quindi il primo controllo reale.

### Chiuso

I numeri tra parentesi sono i difetti del ritest (1-18) e della revisione (G). Tutto è in attesa di revisione, tranne le lettere accentate.

| Data | Cosa | Problema | Soluzione |
|---|---|---|---|
| 29/12 | Lettere accentate (K3, `50f3587`) | Lettere rovinate quando cadono tra due pezzi della risposta | I pezzi delle risposte si leggono come byte. Approvata da GPT |
| 29/12 | Pacchetto 1, ottava versione (`0d485d1`) | Sicurezza e dati | Avviso 112, letture fallite, backup |
| 29/12 | Pacchetto 2, allergie (`1cb1f4f`) | Difetti sulle allergie | Prima versione |
| 29/12 | Suite sui casi storici (`a2b53a2`) | - | Test di regressione per i pacchetti 1 e 2 |
| 29/12 | Menu (1, 2, G10, G33, `c2c743c`) | Titoli dei pasti letti in un solo formato; proteine degli spuntini | Un solo lettore dei titoli dei pasti; note su proteine del giorno e polveri |
| 29/12 | Salvataggio (G22, `2807d53`) | - | Controllo finale di completezza prima del salvataggio |
| 29/12 | Scheda (G24, G30, G31, `4c6b72a`) | - | Controlli su core, struttura, cardio, mobilità e serie del razionale |
| 29/12 | Scheda (4, G15, `5553a57`) | Razionale letto come esercizi | Razionale escluso; avvisi tolti solo se la limitazione riguarda la schiena |
| 29/12 | Avvio e chiamate (5, G17 in parte, G19, `c5651e2`) | Due chiamate al modello inutili | Sostituite dal calcolo; scritture in coda; ricerche senza dati personali |
| 29/12 | Avvio (6, G32, G36, `37e7c3b`) | Accesso scaduto a metà generazione | Ripresa dopo l'accesso scaduto; niente surplus per chi vuole calare; misure plausibili; foto |
| 29/12 | Chat (G23, G29, `76ea0c7`) | - | Dosi legate alla sostanza, tetto alla caffeina, citazioni web legate al risultato |
| 29/12 | Chat (15, `0cad0f4`) | Fonti citate ma non elencate | L'elenco delle fonti comprende quelle citate nella risposta |
| 29/12 | Chat (16, `0c3d825`) | La ricerca web non partiva | Ricerca web quando la knowledge non parla dell'integratore chiesto |
| 29/12 | Chat (17, 18, `c5e52fc`) | Menu assente in chat; due soglie per le proteine per pasto | Menu del piano per le domande sul cibo; una sola soglia |
| 29/12 | Testi (8, 9, 10, parte di 12, `9a6b895`) | Nesso postura-disco, istruzioni visibili, esami mai fatti | Testi corretti |
| 29/12 | Chat (14, `0756f7a`) | Citazioni poco verificate | Ogni citazione vuole la sua prova; una fonte già provata non vale per altre affermazioni |
| 29/12 | Pubblicazione (`512a909`, `e88c6cc`) | - | Correzioni unite su v2; registro e punto di ripristino `dac7fd1` |

### Next steps

1. Collaudo dopo la pubblicazione con una generazione vera del modello (ritest F16-E, P1).
2. Revisione di GPT delle correzioni pubblicate oggi (approvate finora solo le lettere accentate).
3. Collaudo finale F16-D: perdita di peso, principiante, 4 sedute, una limitazione, diario ≥ 7 voci (P1).
4. Registro dei token per chiamata e per assessment, base dei limiti di costo (P2, poi il tetto P1).
5. Knowledge su esercizi e limitazioni fisiche, a cui è rinviato un difetto (P2).
6. Check mensile: flusso completo con analisi delta e reminder (P1).

---

## Sessione del 28 dicembre 2026

**Versione:** nessuna modifica al codice. Online resta `dac7fd1`.

### Origine dei 18 difetti del ritest (richiesta di Gianluca: sono regressioni?)

Metodo: 55 documenti veri dal 2/9 al 26/12 (18 menu, 19 piani, 18 assessment), storia di ogni riga del codice, richieste al modello catturate e confrontate parola per parola nelle versioni `3a604ab` (collaudo del 24/12 sera), `688abc2` e `dac7fd1`.

| N. | Prima c'era? | Da quando | Origine |
|---|---|---|---|
| 1 Calorie dei pasti | No: 0 menu su 14 (un quindicesimo non ha titoli con le kcal) | 26/12 | **Regressione.** Aggiunti alla richiesta carboidrati (25/12), proteine e grassi per pasto (26/12): in 3 menu su 3 cambia il titolo del pasto, in 2 su 3 diventa `###`. Il codice legge un solo formato dal 29/11 |
| 2 Proteine degli spuntini | Sì | 30/11 | Effetto collaterale del controllo delle kcal: media da 17-19 g a 12-17 g. Il caso da 412 kcal (ricotta 200 g) è nuovo e nasce dalla richiesta del 26/12 |
| 3 Lettere accentate | Mai viste, 1 documento su 55 | 5/9 e 14/11 | Difetto latente: la lettura a blocchi non è mai cambiata |
| 4 Razionale come esercizio | No: 0 piani su 18 | 22/11 | Difetto latente del lettore; il modello ha usato quella forma per la prima volta. La richiesta del razionale non è cambiata |
| 5 Due chiamate inutili | Sì | 15/11 | Rimaste dopo l'arrivo del piano nutrizionale completo |
| 6 Accesso scaduto | Sì, 24/12 | - | Netlify: accesso di un'ora. Nessuna modifica del codice |
| 7 Avvisi ⚠ | Sì | 29/11 | 6 piani su 15 da quando esiste la regola |
| 8 BIA | No nella forma falsa | 20/12 | **Effetto collaterale** delle ricerche nella knowledge: 2 assessment su 7 da allora, 0 su 11 prima. Lo studio Baranauskas 2024 usa la BIA; la richiesta non dice che il somatotipo viene dalle foto |
| 9 Protrusione e postura | Sì, 24/12 | 24/12 | Stesso difetto con parole nuove |
| 10 Istruzioni visibili | In parte (22/11) | 25 e 26/12 | **Regressione** per due frasi su tre |
| 11 Carboidrati | Sì | 29/11 | La correzione del 25/12, solo nella richiesta, non basta |
| 12 Imprecisioni | Sì, tranne "- -" | 20/12 | Testo del modello |
| 13 Affettati | Non applicabile | 26/12 | Limite della funzione nuova |
| 14 Citazioni in chat | Sì | 24/12 | Noto |
| 15 Fonti non elencate in chat | Sì, 25/12 | 24/12 | Corretto nei documenti il 26/12, non in chat |
| 16 Web | Prima partiva | 20 e 24/12 | **Effetto collaterale**: fino al 19/12 la knowledge non era collegata e il web partiva sempre; il 24/12 è partito per lo stacco; con la ricerca in due lingue il voto sale e parte ancora meno |
| 17 Proteine per pasto in chat | Sì, 24 e 25/12 | 24/12 | Correzione del 25/12 incompleta: il codice usa 20 g, il modello 30-40 g |
| 18 Menu in chat | Sì | sempre | La richiesta non ha mai contenuto le opzioni del menu (verificato in tre versioni) |

**Correzione:** il dato "BIA in 4 assessment su 8" era sbagliato. Contava anche frasi giuste ("senza una misurazione diretta, plicometria o BIA"). Le frasi false sono 2, entrambe del 26/12.

### Attendibilità dei test

- I 490 test erano superati e nessuno dei 18 difetti è stato visto prima della prova vera.
- I 6 menu veri usati nei test hanno tutti lo stesso formato dei titoli; il modello finto risponde con i documenti del 25/12. I test verificano il codice su testi già visti, non cosa scrive il modello quando la richiesta cambia.
- Tra l'ultima generazione vera prima del ritest (24/12, `3a604ab`) e la prima del 26/12 ci sono 18 commit su `index.html`, con le richieste di scheda, menu e assessment modificate.

## Sessione del 26 dicembre 2026

**Versione:** commit `46ccc28`, `bcdf725`, `5456141`, `e0b9b3f`, `ee48530`, `61b2c25` su branch `v2`, pubblicati alle 10:50. Secondo pacchetto, pubblicato alle 14:02: allergie, sostituti, proteine dei pasti, dieta vegana, spuntini e grassi per pasto (da `26773b3` a `dac7fd1`; test superati anche su GitHub).

**Punto di ripristino:** `688abc2` (25/12), l'ultimo pacchetto online prima di questo push: funziona, con difetti da verificare. Punto intermedio `61b2c25` (mattina, 455 test), solo per problemi del menu. Dettaglio e procedura provata in `docs/PUNTI_DI_RIPRISTINO.md`.

**Master Document:** Rev. 8.8, aggiornato al commit `dac7fd1` (nella giornata anche Rev. 8.6 e 8.7).

**Test:** 490, tutti superati. Le prove usano un modello finto: la conferma con il modello vero arriva con il ritest F16-E.

### Pubblicato il 26/12, da collaudare con il modello vero

| Cosa | Causa | Soluzione |
|---|---|---|
| Test automatici su GitHub | I test partivano solo a mano | Partono a ogni push su v2 e a ogni richiesta di merge (livello 1: avvisa, non blocca il deploy) |
| Coerenza tra sedute ed esercizi nell'Assessment | Il modello attribuiva un esercizio alla seduta o al blocco sbagliato | Il codice confronta ogni frase con il piano e corregge i casi certi; negli altri il modello riscrive una volta. 726 errori costruiti trovati su 726, nessun falso allarme su 777 frasi giuste |
| Note degli esercizi | Testo lungo accanto alle serie | Nota solo nel riquadro "Come si esegue", a esercizio aperto; a esercizio chiuso resta l'avviso, se c'è. I parser del piano non cambiano |
| Fonti fisse nel blocco finale | ACSM 2009, EFSA, AIS ecc. citate nel testo ma assenti dall'elenco delle fonti | Il codice aggiunge quelle che il documento cita davvero, senza doppioni |
| Stretching e attivazione | "Questi momenti supportano la gestione della lordosi": non sostenuto dagli studi sullo stretching da solo | Una regola unica per piano, assessment e chat; il codice corregge le frasi certe, il modello riscrive le dubbie e il codice controlla. Infortuni e indolenzimento solo con la fonte |

### Secondo pacchetto: allergie e intolleranze

| Cosa | Prima | Ora |
|---|---|---|
| Dove si scrive | Nelle "Preferenze alimentari", come un gusto | Campo dedicato con i 14 allergeni UE, il lattosio e "Altro". Se restano scritte nelle preferenze, il codice le riconosce |
| Menu | Il modello le riceveva, nessuno controllava | Il codice toglie i cibi vietati dall'elenco; ricontrolla il menu; il modello riscrive una volta solo le righe sbagliate; se sbaglia o tace il codice toglie il cibo |
| Glutine e lattosio | Nessuna alternativa | Pane e pasta senza glutine in tabella (USDA); latte, yogurt e formaggi freschi "senza lattosio" |
| Supplementazione | Latte e uovo consigliati a tutti | Solo le proteine che la persona può usare; niente pesce per gli omega-3 a chi è allergico |
| Chat | Non riceveva preferenze né allergie | Le riceve; se la risposta propone un cibo vietato, il codice aggiunge un avviso |

Prove: 6 menu veri per 121 combinazioni di allergie, con il modello che tace, sbaglia o inventa: nessun cibo vietato resta. Senza allergie dichiarate, richieste al modello e documenti sono identici a prima. Limiti: tracce e ingredienti nascosti non si vedono, per questo c'è la frase fissa sull'etichetta.

### Secondo pacchetto: sostituti e fonti di proteine per chi ha allergie

| Cosa | Prima | Ora |
|---|---|---|
| Tabella alimenti | Solo kcal | Anche le proteine, per 81 alimenti (USDA SR Legacy; 46 valori confermati da due copie indipendenti, nessuna differenza), più bevande vegetali, yogurt di soia, proteine di soia in polvere (USDA, isolato di soia), di pisello e di riso (mediana di 7 prodotti USDA Branded Foods ciascuna) |
| Richiesta al modello | Elenco senza i cibi vietati | Anche "al posto di X usa Y" e fonti di proteine ammesse con i grammi per 100 g (da 570 a 880 caratteri, solo con allergie). Per tutti: proteine di ogni pasto, e whey fuori dall'elenco (contraddiceva il divieto di proteine in polvere) |
| Controllo dopo | Il codice toglieva il cibo o l'opzione | Il codice sostituisce a pari proteine, kcal o volume, tenendo conto di dolce, salato, pasto e preferenze; poi completa le opzioni sotto il 75% delle proteine del pasto, restando sulle kcal |
| Intolleranza al latte | Valeva come allergia: via tutti i latticini | Vale come lattosio. Pulsanti "Lattosio (intolleranza al latte)" e "Allergia al latte" |
| Proteine vegetali in polvere | Assenti | Solo se latte e uova sono esclusi: soia per prima, se ammessa, poi pisello e riso. Solo a colazione e spuntini, 25 g; dove si può le altre opzioni del pasto usano un cibo |
| Scheda Nutrizione, alternative dei macronutrienti | Elenco fisso: yogurt, whey, uova e pane anche a chi li ha esclusi | Filtrato |
| Altro | "legumi" toglieva solo le lenticchie; favismo al modello; cibi nascosti riconosciuti 99 su 143 | Legumi e favismo li conosce il codice; 130 su 143; pasta "di riso o mais senza glutine"; avviso sul frumento deglutinato per chi è allergico al grano |

Simulazione con 6 menu veri (180 opzioni) e il modello che non risponde mai, cioè il caso peggiore: nessun cibo vietato, nessuna opzione persa in tutte le combinazioni. Opzioni sotto il 75% delle proteine del pasto: oggi senza allergie 58; latte + uova + soia 14; latte 25; glutine 16; lattosio 15; latte + uova 61; glutine + latte + uova 70. Con le proteine in polvere ammesse anche per latte + uova (decisione delle 12:29): 10 e 18.
Fonti: Babault 2015 letto per intero (161 uomini tra 18 e 35 anni: pisello non diverso dal siero di latte, ma nel gruppo intero P = 0,09 contro il placebo); Jäger 2017 nella knowledge.
**Proteine per tutti (decisione delle 13:15).** Lo stesso controllo vale anche senza allergie: con i 6 menu veri cambia 42 opzioni su 180, quelle sotto il 75% delle proteine del pasto scendono da 58 a 16, le kcal restano entro l'8% come prima, e chi può usare latte e uova non riceve polveri. Porzioni minime: 30 g di pane, 40 g di cereali a pranzo e cena, 20 g a colazione e spuntini; massimo 200 g di salmone. Le preferenze ("vegetariano", "non mangio carne", "tutto tranne il pesce") limitano ciò che il codice può aggiungere.
Numeri finali con questi limiti: glutine 17, lattosio 16, latte 26, latte + uova 11, glutine + latte + uova 18, latte + uova + soia 15.
Da valutare: a un vegano senza allergie la Supplementazione consiglia ancora latte, siero di latte e uovo, e nel menu il codice ha poche fonti da aggiungere.

### Valutazioni del 26/12 (13:34-13:50), nessuna modifica al codice

**Carboidrati.** La formula è corretta: kcal meno proteine e grassi, diviso 4. Su 8.550 giornate calcolate lo scarto è al massimo di 4 kcal e la somma dei pasti è sempre quella del giorno. Kerksick 2018 indica 3-5 g/kg per chi si allena senza obiettivi di prestazione; il profilo F16-E ne ha 3,3 in allenamento e 2,0 a riposo. Punti deboli: a riposo gli spuntini del profilo F16-E prevedono 6 g di carboidrati, meno di una mela; con BMI oltre 30 le proteine si calcolano sul peso totale e i carboidrati finiscono spesso al minimo di 130 g.
**Altri macronutrienti.** Sui 6 menu veri, giorni di allenamento: proteine 181 su 173 g, carboidrati 334 su 372, grassi 87 su 66. Il modello non riceve i grassi per pasto e nessuno li controlla.
**Vegani.** Giornate costruite con un calcolo di ottimizzazione, porzioni normali e ogni fonte di proteine una volta al giorno, 6 profili per 2 giornate. Con l'elenco di oggi si arriva in media al 76% delle proteine (minimo 57%) e i carboidrati salgono al 139%. Con tempeh, seitan, edamame, lupini e soia ristrutturata: 104%, ma 10 pasti su 60 restano sotto il 75%. Con una polvere al giorno in più: 107%, 1 pasto su 60. Hevia-Larraín 2021 (19 vegani e 19 onnivori, 12 settimane, 1,6 g/kg, vegani con integrazione di soia): stessi aumenti di massa e forza. SINU 2017: ai vegetariani serve una fonte affidabile di vitamina B12. Letti i riassunti.

### Secondo pacchetto: dieta vegana, spuntini e grassi

| Cosa | Prima | Ora |
|---|---|---|
| Dieta vegana | Una preferenza: il modello riceveva carne, pesce, uova e latticini nell'elenco, nessuno controllava | Stesso meccanismo delle allergie: elenco senza cibi animali, controllo del menu, sostituti. Non è un'allergia: niente riquadro e niente avvisi in chat. "Vegano ma mangio uova" resta una preferenza |
| Alimenti nuovi (solo vegani) | - | Tempeh, seitan (mediana di 40 prodotti USDA Branded), edamame, lupini, soia ristrutturata secca (mediana di 8), yogurt di soia; proteine vegetali in polvere a colazione e negli spuntini |
| Tofu | 17,3 g di proteine per 100 g | 12,7 g (altra voce USDA, stesse kcal): più vicino ai prodotti comuni, mediana di 113 prodotti 10,1 |
| Supplementazione | Latte, siero di latte e uovo anche ai vegani | Soia, poi pisello e riso; vitamina B12 con rinvio al medico, senza dose (Agnoli 2017, SINU) |
| Scheda Nutrizione | Alternative con carne e latticini | Alternative con le fonti vegetali |
| Grassi per pasto | Il modello riceveva solo il totale del giorno: 77 g su 65 in allenamento, 65 su 75 a riposo (onnivoro, 82 kg) | Riceve i grassi di ogni pasto e l'indicazione di contare anche quelli già negli alimenti. Nessun controllo del codice: si valuta dopo il ritest |
| Spuntini a riposo | 8% delle kcal, 10% dei grassi: 6 g di carboidrati nel profilo F16-E | 10% delle kcal, 8% dei grassi (pranzo 32%): 20 g. Totali del giorno invariati |

Simulazione vegani, 3 profili (uomo 82 kg definizione, donna 60 kg perdita di peso, uomo 70 kg massa), richiesta vera dell'app e menu scritti da Claude Opus al posto del modello, 90 opzioni: kcal fuori dall'8% da 36 a 0; sotto il 75% delle proteine da 31 a 2; proteine del giorno tra 1,8 e 2,0 g/kg. Con carne, latte e miele messi apposta: zero cibi animali nel risultato. Caso peggiore, 6 menu onnivori e modello che non risponde: 540 opzioni, zero cibi animali, 48 povere di proteine. Mai obbligati a tre porzioni di polvere al giorno.
Simulazione spuntini, 5 ripartizioni per 3 profili, onnivori e vegani (1.080 opzioni): con quella scelta kcal fuori limite da 103 a 76, proteine scarse da 108 a 90, spuntini sotto 15 g di carboidrati dal 29% al 2% su 10.800 giornate.
La prova sulla pagina intera ha trovato "Black Angus" tra le alternative dei vegani: corretto.

### Ritest F16-E, Prova 1 (15:31, deploy `dac7fd1`, modello vero, 4 minuti e mezzo)

Superati: calcoli, serie per seduta (16/16/14/16), core, calf raise da seduto, piano aggiornato in chat, collagene senza dosi, nessun blocco ripetuto, stretching, coerenza tra sedute ed esercizi, fonti fisse nei documenti.

| # | Difetto | Causa |
|---|---|---|
| R1 | Spuntini con ricotta magra: 1 opzione a 412 kcal su 239, 3 tra il 50 e il 60% delle proteine | Riprodotta. Con la ricotta le proteine previste superano le kcal dello spuntino; le gallette scritte a pezzi non si riducono. Se dimezzare porta all'8,1% di scarto, il codice scarta la correzione e lascia +73% |
| R2 | Citazioni in chat: 19 in tutto, 4 con prova, 7 tolte per prova mancante, 8 passate senza controllo | Le fonti fisse non richiedono la prova. Ipotesi per le prove mancanti: nella conversazione le risposte precedenti sono senza prove e il modello le imita |
| R3 | Il blocco delle fonti in chat non elenca tutte le fonti citate (Behm 2024, Kerksick 2018) | Il blocco usa solo i brani dell'ultima domanda; nei documenti il caso è già risolto (`e0b9b3f`) |
| R4 | Melatonina e magnesio: il web non parte | Voti 0,58 e 0,576, sopra la soglia di 0,4, con brani fuori tema |
| R5-R7 | Frasi: proteine per pasto contraddittorie in chat; "non richiede ulteriori avvisi" nel piano; "pasti principali" nell'assessment | Testo del modello |

Citazioni verificate sugli originali: Helms 2014 sui 30-40 g per pasto è corretta; Kerksick 2018 conferma i pasti ogni 3-4 ore e che la creatina non causa crampi, ma non che "bastano 4 pasti".
Grassi: 62 g su 66 in allenamento (prima 77), 65 su 74 a riposo (come prima).
Simulazione per R1 su 7 menu veri (210 opzioni, profilo F16-E): povere di proteine da 27 a 14, kcal fuori limite da 4 a 3, 14 opzioni cambiate. Nessuna modifica al codice.

**R1, causa precisata dalla console (15:40).** Il menu originale del modello è stato ricostruito (`tests/fixtures/menu_modello_26dic_prova1.txt`): passato dal codice dà esattamente il file scaricato. Il modello rispetta le proteine (nessuna opzione su 30 sotto il 75%) ma sbaglia le kcal in 21 opzioni; 10 spuntini su 12 sono troppo calorici, in media +31%. Il codice ne corregge 20, però negli spuntini riduce anche la fonte di proteine: le 3 opzioni povere le crea il codice, non il modello. Il rimedio deve ridurre prima gallette e frutta e lasciare per ultime le proteine.

### Ritest F16-E, Prova 2: allergia a latte, uova e soia (15:49, deploy `dac7fd1`)

Superati: nessun cibo vietato in menu, timing, note e assessment; riquadro presente; Supplementazione corretta; polveri di pisello e riso solo a colazione e negli spuntini, 25 g; citazioni del piano nutrizionale 7 su 7 con prova valida; numeri e serie invariati.

| # | Gravità | Difetto | Causa |
|---|---|---|---|
| S1 | Alta | Controlli di kcal e proteine mai partiti: 22 opzioni su 30 fuori misura (salmone fino a +61%), 2 colazioni con 15-16 g di proteine su 40. Media 2.612 kcal al giorno invece di 2.240: il deficit scende da 451 a 79 | Il modello ha scritto i titoli dei pasti come `### Colazione – 526 kcal`; `equilibraOpzioniPasto` e `completaProteine` leggono solo `**Colazione – 526 kcal**` e il prompt non fissa il formato. `parsePianoNutrizionale`, usato dalla scheda Nutrizione, li legge tutti. Su 6 formati provati il codice ne riconosce 1. Difetto presente dal 29/11, mai visto perché i 6 menu dei test hanno tutti lo stesso formato |
| S2 | Media | Avviso ⚠ sulla panca piana con manubri, senza motivo | Le famiglie controllate sono 4 e la panca non c'è (task sugli avvisi) |
| S3 | Lieve | Righe di calcolo visibili: "(4+3+3+3+3 = 16 serie)" | La regola è solo nel prompt |
| S4 | Lieve | "Sottrai mentalmente quella quota prima di aggiungere olio" | Il modello gira all'utente l'indicazione sui grassi aggiunta oggi |
| S5 | Media | Assessment: somatotipo "ottenuto da parametri BIA" | Falso: l'app usa foto e misure. Preso dallo studio sul somatotipo |
| S6 | Da valutare | Tacchino affettato in 6 opzioni per chi è allergico al latte | Alcuni prodotti riportano "può contenere latte, uova", altri dichiarano di non contenerne: serve una nota specifica |
| S7 | Costi | Due chiamate al modello (piano dieta e distribuzione dei pasti) il cui testo non viene mostrato | Residuo della v1: si usano solo se manca il piano completo |

Chat (15:54), "Cosa mangio come spuntino?": superato. Nessun cibo vietato in 4 proposte, valori dello spuntino corretti (239 e 204 kcal, 22 e 18 g di proteine), avviso sull'etichetta. Da valutare (S8): la chat propone spuntini propri e senza grammi, perché riceve kcal e macro dei pasti ma non le opzioni del menu.

Simulazione per S1: con i titoli letti correttamente lo stesso menu passa a 2.401 e 2.053 kcal, 1 opzione fuori misura, 2 sotto il 75% delle proteine. Nessuna modifica al codice.

### Ritest F16-E, Prova 3: vegano (16:10, deploy `dac7fd1`)

Primo tentativo interrotto alle 16:00 dall'accesso a Netlify scaduto a metà generazione (401 su `claude-proxy`): l'avviso funziona, ma il piano si perde (S9).

Superati: nessun cibo animale in menu, note e assessment; soia per prima, B12 e omega-3 corretti, nessun riquadro allergie; proteine 1,85 g/kg al giorno (almeno 1,6); serie 16/16/16/16; numeri della proiezione invariati.

| # | Gravità | Difetto | Causa |
|---|---|---|---|
| S1 | Alta | Di nuovo titoli con `###`: 24 opzioni su 30 fuori misura, media 2.678 kcal al giorno, deficit 13 invece di 451 | Come nella Prova 2: 2 generazioni su 3 |
| S10 | Alta | Caratteri accentati rotti nell'assessment ("pu�� rallentare") | Le funzioni leggono la risposta a blocchi con `data += c`: se un blocco taglia a metà una lettera accentata, la lettera si perde. Riprodotto con la funzione vera; il salvataggio parziale rilegge e riscrive il bin, quindi il danno diventa permanente |
| S2 | Media | Avviso ⚠ sulla leg extension senza motivo; il razionale parla di "avviso previsto dalla regola sulle limitazioni fisiche" | 2 generazioni su 3; istruzione interna visibile |
| S5 | Media | Somatotipo "ottenuto tramite BIA" | 2 generazioni su 3; viene dallo studio sul somatotipo |
| S11 | Media | "La protrusione L5-S1 è coerente con questo pattern" posturale | Il filtro del 24/12 cerca il disco dopo il verbo, qui viene prima |
| S12 | Lieve | "Carboidrati concentrati" a metà pomeriggio, che ne ha 26 g su 269 | Contraddice i valori del piano (regressione del punto 5 del 25/12) |
| S13 | Lieve | "- - Proteine di soia"; "alto valore biologico" riferito a legumi e seitan | Testo del modello |
| S7 | Costi | La chiamata non mostrata scrive anche dosi di integratori e consigli sulla protrusione | Non arriva all'utente, ma si paga e si salva |

Simulazione per S1 sul menu vegano: 1 opzione fuori misura, 2 sotto il 75% delle proteine, 1,93 g/kg.

### Ritest F16-E: elenco unico dei difetti (16:17)

Difetto trovato da Gianluca nell'app: il paragrafo del razionale compare come ultimo esercizio in ogni seduta (Prova 3). Causa: `parsePianoSessioni` accetta il formato compatto "Giorno 1 — Push: esercizi" e scambia per quello le righe "**Giorno 1 — Push**: concentra petto…" del razionale. Rimedio provato su 14 piani: la riga apre una seduta solo se contiene serie e ripetizioni; cambia solo il piano della Prova 3 (da 6, 6, 7, 6 esercizi a 5, 5, 6, 5).

| N. | Codice | Difetto | Pacchetto |
|---|---|---|---|
| 1 | S1 | Titoli dei pasti non letti: calorie e proteine senza controllo | 1 |
| 2 | R1 | Spuntini: il codice taglia anche le proteine | 1 |
| 3 | S10 | Lettere accentate perse | 1 |
| 4 | S14 | Razionale letto come esercizio | 1 |
| 5 | S7 | Due chiamate inutili | 2 |
| 6 | S9 | Accesso scaduto a metà generazione | 2 |
| 7 | S2 | Avvisi ⚠ immotivati | 3 |
| 8 | S5 | Somatotipo "tramite BIA" (2 assessment, 26/12; il dato "4 su 8" era errato, vedi 28/12) | 3 |
| 9 | S11 | Nesso tra protrusione e postura | 3 |
| 10 | S3, S4, R6 | Istruzioni interne visibili | 3 |
| 11 | S12 | Carboidrati "concentrati" dove non lo sono | 3 |
| 12 | S13, R7 | Imprecisioni di testo | 3 |
| 13 | S6 | Nota sugli affettati per chi è allergico | 3 |
| 14 | R2 | Citazioni in chat poco verificate | 4 |
| 15 | R3 | Fonti citate e non elencate in chat | 4 |
| 16 | R4 | La ricerca web non parte | 4 |
| 17 | R5 | Proteine per pasto contraddittorie in chat | 4 |
| 18 | S8 | La chat non conosce il menu | 4 |

Problema, soluzione e rischio di ognuno sono nei quattro task "Difetti ritest" su Todoist.

### Decisioni di Gianluca

- Allergie e intolleranze prima del ritest F16-E, nello stesso collaudo.
- Proteine del menu: si controllano ora, con il caso più difficile (latte, uova e soia), non come task di livello 3.
- Intolleranza al latte uguale a intolleranza al lattosio. Proteine in polvere nel menu solo a colazione e spuntini, per chi esclude latte e uova: di soia, se non è esclusa, in alternativa di pisello o riso; oppure un altro alimento proteico.
- Il codice corregge le proteine dei pasti anche a chi non ha allergie; si verifica nel ritest F16-E.
- Vegani e spuntini: prima simulare su 2-3 profili, poi sviluppare solo se la simulazione riesce.
- Grassi: solo la riga nella richiesta al modello. Pubblicazione del secondo pacchetto (14:00).
- Ordine dei lavori: 9 punti (fonti fisse, coerenza, registro token, note, test automatici, stretching, testo dei brani, knowledge sulle limitazioni, avvisi sugli altri esercizi), poi ritest F16-E, check mensile, multi-utente, collaudo finale e lancio.
- Testo dei brani: interruttore a tre livelli (33, 60, 100%), dopo il registro dei token.
- Rifacimento dell'assessment: al massimo 2 volte nei primi 7 giorni, poi blocco. Il check mensile resta lo stesso giorno del mese dopo il primo assessment. Infortunio: medico, gli esercizi non cambiano. Testo senza date. Si sviluppa con il multi-utente.
- Lordosi e antiversione tra gli argomenti da cercare per la knowledge sulle limitazioni.

### Ritest F16-E sul deploy `dac7fd1`: difetti trovati, da correggere

Dai task Todoist creati nel pomeriggio, cause riprodotte. Il task del ritest resta aperto.

| Data | Cosa | Problema | Soluzione prevista |
|---|---|---|---|
| 26/12 | Pacchetto 1 (gravi): calorie dei pasti | Titoli dei pasti con ### non letti: menu senza controllo, media 2.612 e 2.678 kcal invece di 2.240 (2 generazioni su 3) | Usare il lettore della scheda Nutrizione (6 formati su 6), formato fisso nella richiesta |
| 26/12 | Pacchetto 1: spuntini | Per rientrare nelle kcal il codice dimezza la ricotta e lascia le gallette | Ridurre prima gallette e frutta, le proteine per ultime |
| 26/12 | Pacchetto 1: lettere accentate | Lettura a blocchi nei proxy: la lettera tagliata a metà si perde e il salvataggio la rende permanente | `setEncoding('utf8')` nei tre punti di claude-proxy e jsonbin-proxy |
| 26/12 | Pacchetto 1: razionale nelle sedute | Il paragrafo del razionale compare come ultimo esercizio | La riga apre una seduta solo se contiene serie e ripetizioni |
| 26/12 | Pacchetti 2, 3 e 4 | Costi e accesso (due chiamate inutili, accesso scaduto), testi (avvisi ⚠, BIA, protrusione), chat (citazioni, fonti, ricerca web) | Dettaglio nei task Todoist |

### Documentazione

- Master Document Rev. 8.6: punto di ripristino, sezione 5.15 sulle allergie, sezione 7 nel nuovo ordine in 7 wave (35 task), Fase 11.
- Master Document Rev. 8.7: sostituti e proteine dei pasti. Rev. 8.8: dieta vegana, spuntini, grassi per pasto, stato dopo la pubblicazione, roadmap con lo stato di ogni wave (36 task).
- Todoist: ritest riscritto in tre prove (nessuna allergia; latte, uova e soia; vegano); allergie, citazioni, coerenza e stretching spostati in "In test"; decisioni di oggi in testa al task sul blocco dell'assessment; task nuovo sui casi limite dei macronutrienti. Nessun task chiuso.
- `docs/PIANO_PROSSIME_SESSIONI.md`: nuova parte iniziale con i prossimi passi; il piano del 20/12 resta come storico.

### Next steps

1. Peer review di Fable sui commit dal 24 al 26/12 (`8db1539..dac7fd1`).
2. Registro dei token, poi una generazione vera che vale anche come Prova 1 del ritest.
3. Wave 3: testo dei brani, knowledge sulle limitazioni, avvisi su altri esercizi.
4. Da confermare con Gianluca: Prove 2 e 3 del ritest già nella stessa sessione della generazione vera; chiusura del task sui test automatici; repository pubblico.

---

## Sessione del 25 dicembre 2026

**Versione:** commit `3d1e1c0`, `249e400`, `5cd683e`, `8159441`, `5dc9234`, `2ce80f3`, `254c098`, `212db75`, `dceabf5`, `d8a607d`, `688abc2` su branch `v2` (pubblicati).

**Test:** 434 (tutti superati sull'ultimo commit).

### Collaudo F16-E a 4x45 sul deploy `3a604ab`

Superato nelle parti previste (calorie, proteine, proiezione, core, serie, ricerche in due lingue, dati del piano in chat). Trovati 17 difetti, nessuno critico: elenco e cause in `docs/PIANO_PROSSIME_SESSIONI.md`.

### Sviluppato, da collaudare dopo il push

| N. | Cosa | Causa | Soluzione |
|---|---|---|---|
| 1 | Calf raise con problemi alla schiena | L'esercizio non aveva una variante: il modello metteva ⚠ e scriveva che non ne esistono | In palestra calf raise da seduto alla macchina (seated calf machine), a casa su una gamba a corpo libero. Il modello riceve la regola, il codice sostituisce se serve. I polpacci non contano più in nessun gruppo |
| 2 | Piano vecchio in chat | L'assessment si leggeva solo con la conversazione vuota | Si rilegge a ogni apertura (una lettura in più); se fallisce restano i dati di prima. Un messaggio inviato durante l'apertura aspetta la lettura: prima non arrivava al modello |
| 3 | Dosi di integratori fuori dal piano in chat | Il divieto era una frase in fondo a una regola lunga e l'ultima istruzione letta era "rispondi in modo preciso e scientifico" | Divieto spostato e ripetuto dopo i brani; il codice trova la dose, il modello riscrive una volta senza cercare nella knowledge, se la dose resta la frase si toglie. Una chiamata in più solo quando scatta |
| 4 | Blocco ripetuto | Risposta interrotta su un titolo, modello ripartito dal paragrafo prima | Il titolo a metà si scarta e si riconoscono ripetizioni fino a 2.500 caratteri. 11.759 interruzioni simulate: nessun testo perso |
| 5 | Carboidrati per pasto | Tabella fissa senza fonte (cena a riposo 40%): kcal e macro del pasto non tornavano | Carboidrati calcolati dalle kcal rimaste, passati al piano e alla chat. La tabella a schermo compare solo se manca il piano nutrizionale |
| 6 | Proteine per pasto | Non era un errore: miglioria | Il codice indica al modello i pasti sotto 0,25 g per kg (almeno 20 g, Jäger 2017); il modello lo dice solo se si chiede come distribuire le proteine |
| 8 | Abductor machine | Non riconosciuta | Contata in posteriori e glutei |
| 10 | "Protrusione addominale" | Il filtro del nesso postura-disco la scambiava per il disco | Esclusi addome, capo e spalle. Nessuna differenza su 27 documenti veri |
| 11 | Antiversione | Sinonimo mancante | Riconosciuta (esclusa l'antiversione del femore) |
| 13 | "Fonti ricevute ora" | Parole del nostro prompt | Il modello dice "fonti consultate"; se sbaglia lo corregge il codice |
| 14 | "Media settimanale", "Rimanda al piano" | Parole del nostro prompt finite nel testo | Prompt riformulato e correzione automatica |
| 15 | Falso allarme sullo stretching | "… dopo:" non era riconosciuto e l'Assessment si riscriveva per niente | Riconosciuto; gli errori veri si segnalano ancora. Una chiamata in meno nella generazione |
| 16, 17 | Console delle citazioni | Non mostrava la prova tolta né le citazioni passate senza prova | Ora le mostra. Per l'utente non cambia nulla |

### Chiuso

| Data | Cosa | Problema | Soluzione |
|---|---|---|---|
| 25/12 | Ora dei messaggi in chat (Todoist) | Domanda e risposta salvate con la stessa ora | Verificato sul deploy `3a604ab`: utente e coach con orari diversi; profilo in memoria riletto da Gianluca, solo cose dette da lui. Task chiuso |
| 25/12 | Recupero RAG: ricerche in inglese e lingua della chat (Todoist) | Domande in italiano, studi in inglese | Collaudo superato su F16-C (20/12), F16-E e chat: con la traduzione in inglese voti più alti in tutte le domande, nessuna pagina web usata. Task chiuso; sulla protrusione lombare manca una fonte dedicata (task Knowledge) |
| 25/12 | Priorità IAM (Todoist) | Da verificare a ogni collaudo | Controlli 1-4 superati in F16-C e F16-E (esito sostenibile corretto). Chiuso e accorpato a F16-D, dove restano il punto 5 e i controlli 6-8 |
| 25/12 | Collaudo unico passi 1-3 (Todoist) | Assessment A, B, C, chat, vecchio assessment | Conclusi A, B e C, domanda sullo stacco superata il 24 e 25/12, vecchio assessment non più necessario. Chiuso; F16-D diventa un task autonomo |

### Decisioni

- 7, 9, 12: non si toccano. 6: non era un errore (Helms 2014 indica almeno 30-40 g a pasto).
- 3, 6, 10, 13, 15: approvati dall'utente e sviluppati.
- Il repository è pubblico: chat e assessment del 25/12 nei test sono versioni ridotte, senza parti personali.

### Next steps

1. Collaudo sul deploy v2: rigenerare F16-E, poi domanda sul collagene e sulle proteine per pasto.
2. Peer review di Fable sui commit del 24 e 25 dicembre.
3. Collaudo finale F16-D.
4. Controllo automatico della coerenza tra assessment e piano (P1).
5. Recupero RAG: testo intero dei chunk nei metadata, prova A/B (P1).

---

## Sessione del 24 dicembre 2026

**Versione:** commit `227bf7c`, `1f4fbe4`, `eda5c98`, `ac19a36`, `8db1539`, `95b7aaf`, `f6ac719`, `ef114ba`, `582b435`, `7d5930f`, `5aa94c4`, `6a33dc7`, `3a604ab` su branch `v2` (pubblicati).

**Test:** 406 (tutti superati sull'ultimo commit `3a604ab`).

### Sviluppato, da collaudare dopo il push

| Data | Cosa | Problema | Soluzione |
|---|---|---|---|
| 24/12 | Etichette delle fonti | Il modello scriveva "secondo le fonti della knowledge": glielo chiedeva il nostro prompt | I brani arrivano con `[Fonte: ACSM 2016]`; il modello copia l'etichetta; l'app toglie formule generiche e anni non verificati (`227bf7c`) |
| 24/12 | Fonti e anni | Autori o anni mancanti o sbagliati (Latchford 2010, Coop 2024, NIH 2024) | Tabella unica verificata sui file; Flow (libro 1990) e Frankenfield 2005 indicizzati. Indice: 8.633 vettori, 72 file, 69 citabili |
| 24/12 | "0,88" spezzato | Non era la giunzione tra due risposte: `normalizzaElenchi` leggeva "88." prima di un titolo in grassetto come voce 88 di un elenco | Un numero decimale non viene più spezzato |
| 24/12 | Limitazioni nelle ricerche | "Protrusione L5-S1" non era riconosciuta; con 3 rilievi posturali le limitazioni restavano fuori dalla ricerca | Termini aggiunti (protrusione, discopatia, bulging); le limitazioni passano prima della postura |
| 24/12 | Ora dei messaggi in chat | Domanda e risposta salvate con la stessa ora | La domanda prende l'ora di invio |
| 24/12 | Testi | "Cosa sono fiero di oggi", "perdita_peso", scheda Push/Pull superata nella Nutrizione | Testi corretti; obiettivo con il nome del menu |
| 24/12 | Decisione A: rinvio al medico | Il modello decideva se e come scriverlo; i prompt si contraddicevano | Il modello riconosce e copia le parole dell'utente, il codice le verifica e scrive la frase fissa; gli altri rinvii si tolgono dall'assessment. In chat segnale nascosto e frase una volta per limitazione. 362 test. Solo in locale, da collaudare |
| 24/12 | Core in base alla durata | Il prompt diceva "solo 2 esercizi" e poi elencava le serie di 4 (F16-C, 45 minuti: 4 esercizi) | Esercizi e serie in un solo punto, scelti in base alla durata; se con 45 minuti il core ha più di 2 esercizi la scheda si riscrive. 365 test. Solo in locale, da collaudare |
| 24/12 | Fonti in chat e ricerca web | Riferimenti a "knowledge" e nomi di file (8 in 5 risposte); nessun controllo sulle citazioni; pagine web fuori tema da siti ammessi | Etichette, controllo delle citazioni prima di mostrare la risposta, soglia di pertinenza sul web (0,4, da tarare) e in fondo solo le pagine usate. 372 test. Solo in locale, da collaudare |
| 24/12 | Decisione B: citazioni verificate | 6 citazioni su 19 attribuivano alla fonte cose che non dice | Tre divieti per argomento e prova allegata dal modello, verificata dal codice; ripiego con un interruttore (solo divieti). 382 test. Solo in locale, da collaudare |
| 24/12 | Decisione E: proiezione a 12 settimane | Il riquadro a schermo contraddiceva file e piano (79-80 kg contro 77,1; cardio non previsto; misure e forza inventate); nel file grasso e muscolo divisi con percentuali inventate | Riquadro e sezione 6 li scrive il codice con un solo calcolo e frasi fisse con fonte (Helms 2014, Colenso-Semple 2023). Interruttore `PROIEZIONE_MODO` ('app' / 'modello'), provabile dall'indirizzo con `?proiezione=modello`. 390 test. Solo in locale, da collaudare |
| 24/12 | Nota rischiosa sullo stacco rumeno | F16-E: "bacino in retroversione attiva" nello stacco, con protrusione dichiarata | Il codice toglie l'indicazione da stacchi, squat, rematori e pressa; sugli esercizi che non conosce fa una sola domanda SI/NO al modello, e senza risposta chiara la toglie. Vale anche per i piani già salvati. 395 test. Solo in locale, da collaudare (risposte del modello vero mai provate) |
| 24/12 | Dati del piano in chat | La chat stimava da sola: 133 g e 4 pasti contro 180 g e 5, serie per gruppo sbagliate, stacco rumeno anche nel giorno 4 | L'app passa serie per gruppo, giorni di ogni esercizio, kcal, macro e pasti già calcolati; ripartizione dei pasti in un solo punto del codice |
| 24/12 | McKenzie fuori dal piano | L'assessment di F16-C nominava esercizi assenti dal piano | Il codice li trova, il modello riscrive; se restano, la frase si toglie |
| 24/12 | Iperlordosi "coerente con la protrusione" | Nesso senza fonte | Il codice toglie il collegamento e lascia le due informazioni; regola nel prompt. Provvisorio, in attesa della fonte (decisione C) |
| 24/12 | "Supplementazione proteica" | Dato ambiguo nel prompt | "Proteine totali della giornata, dal cibo" |
| 24/12 | Riscaldamento a 5 colonne | Cella senza titolo | Unita alle note, anche nei piani già salvati |
| 24/12 | Accesso scaduto (401) | Errore generico | Avviso con il pulsante "Ricarica la pagina" |
| 24/12 | Decisione D: ricerca in chat in due lingue | Domande in italiano, studi in inglese: la chat finiva sul web | Il modello traduce, il proxy cerca nelle due lingue, web solo se falliscono entrambe. Interruttore `RICERCA_CHAT`, prova con `?ricerca=italiano`. Da collaudare |
| 24/12 | Control-check prima del push | Errori trovati rileggendo il codice: la domanda dell'utente non entrava nel testo da tradurre; il filtro postura-protrusione tagliava parole ("lombar.") e toglieva frasi corrette; "retroversione senza flettere" non veniva tolta; una seconda tabella nel riscaldamento poteva essere fusa | Corretti, con test sui casi avversari (406 test) e generazione completa provata in browser con modello finto su F16-E, F16-C e modalità precedente |
| 24/12 | Testi verificati nell'app (Todoist) | "Cosa sono fiero di oggi" e "perdita_peso" | Verificati da Gianluca dopo `8db1539`: "Di cosa sono fiero oggi" e "Performance atletica"; task chiusi |
| 24/12 | Testo duplicato alla giunzione delle continuazioni (Todoist) | "4-54-5", "(ACSM 2(ACSM 2009)" e "0,88" spezzato | Verificato sul deploy `8db1539` con F16-C e F16-E (6 documenti): nessun testo duplicato, nessun numero spezzato. Chiuso; si ricontrolla in F16-D |
| 24/12 | Pulsante chat sopra "+ Registra" (Todoist) | Il pulsante flottante copriva "+ Registra" nel tab Allenamento | Verificato da Gianluca su iPhone: il problema non si ripresenta, nessuna modifica al codice. Chiuso |

### Next steps

1. Collaudo F16-C (formula generica assente, 5 citazioni controllate a mano) e F16-E (protrusione L5-S1) sul deploy di `3a604ab`, compresi gli interruttori `PROIEZIONE_MODO` e `RICERCA_CHAT`.
2. Fonti fisse dell'app nel blocco fonti (nomi da confermare).
3. Collaudo finale F16-D: perdita di peso, principiante, 4 sedute, una limitazione dichiarata, diario ≥ 7 voci (P1).
4. Controllo automatico della coerenza tra assessment e piano: esercizi attribuiti alla seduta o al blocco sbagliato (P1).
5. Recupero RAG: verifica della lingua nella chat, con la ricerca in due lingue appena pubblicata (P1).

---

## Sessione del 20 dicembre 2026

**Versione:** commit `178c0b8`, `fd8d175`, `be9b8f4` (deploy), `9cc79e3`, `7bab1b6`, `5c679ed`, `e33c362`, `fc78820`, `951a892`, `9cab343`, `a586544`, `f778f81` su branch `v2`.

### Chiuso

| Data | Cosa | Problema | Soluzione |
|---|---|---|---|
| 20/12 | Indicizzazione knowledge integratori | Le fonti sugli integratori non erano in Pinecone | Notebook Colab v2 con STEP 8 corretto (testo intero nel metadato): 23 PDF + file delle regole, +1.349 vettori (6.998 → 8.347), fonti 48 → 72. Test di recupero 7/7 |
| 20/12 | Collaudo chat integratori (prima tornata) | Caffeina, BCAA, vitamina D e fucus corretti; collagene con dose e citazione sbagliata (Shaw 2017 attribuito al BJSM), ashwagandha con citazione sbagliata, creatina senza perché né avvisi | Regola chat: niente citazioni a memoria, niente dosi lette negli studi, creatina con perché e avvisi (`178c0b8`) |
| 20/12 | Citazioni non verificabili in chat | Il modello poteva inventare autori e riviste; "dal web" non verificabile | Il proxy restituisce le fonti realmente passate al modello; l'app le scrive in fondo alla risposta, divise in Studi e linee guida, Manuali tecnici, Libri di coaching, Altre fonti, Web. Classificazione delle 72 fonti approvata dall'utente |
| 20/12 | Knowledge mai usata dall'app (incidente) | In chat `fonti_coach` vuoto: su Netlify mancavano `OPENAI_API_KEY` (esisteva solo `MY_OPENAI_API_KEY`) e `PINECONE_API_KEY` (la chiave era stata scritta nel nome di una variabile). Il proxy saltava la ricerca senza errori, probabilmente da circa 3 mesi, anche per la v1 | Create le due variabili con chiavi nuove (rotazione); il proxy ora scrive nel log e in `fonti_coach.errore` le variabili mancanti e gli errori di ricerca (`9cc79e3`). Prova riuscita: ribosio e collagene con fonti reali, nessuna citazione inventata, nessuna dose sul collagene |
| 20/12 | Regole interne visibili all'utente | Il file delle regole poteva comparire come fonte o essere nominato | Tolto dall'elenco delle fonti; nel contesto del modello è "sintesi delle fonti scientifiche" da non nominare; divieto nel prompt. 296 test |
| 20/12 | Pulizia chiavi vecchie | Chiavi e variabili non più usate dopo la rotazione | Eliminate su Netlify `MY_OPENAI_API_KEY` e la variabile con il nome della chiave; revocate la chiave OpenAI vecchia e la chiave Pinecone vecchia. Verificato prima su main e v2 che nessuna app le leggesse. La chiave master JSONBin della v1 resta (decisione dell'utente) |
| 20/12 | Collaudo chat integratori con knowledge attiva | La prima tornata era stata fatta senza knowledge | Superate le domande nuove (proteine in polvere, HMB, ribosio, collagene, ZMA, melatonina, serie per gruppo, creatina con carboidrati, bicarbonato, magnesio): nessuna citazione inventata, nessun nome di file, nessuna dose fuori dal piano tranne le dosi studiate del ribosio. Caso 3: citazioni solo delle fonti ricevute, autore e anno se presenti nel testo (`7bab1b6`) |
| 20/12 | Sezione Supplementazione collaudata da app | Da verificare con un assessment nuovo | F16-C (82 kg, performance, 3×45): una sola sezione prima delle note, creatina 3 g, caffeina 200 mg (246 ridotti al tetto), proteine in polvere, avvertenza ⚠; nessun integratore nominato altrove |
| 20/12 | Rinvii al medico nel documento di assessment | Frasi libere "consulta un medico/fisioterapista" e riga ⚠ isolata | Il codice toglie gli inviti a consultare medico/fisioterapista/specialista e la riga ⚠ orfana; disclaimer fisso invariato; assessment e piani senza il file delle regole interne nella ricerca (`5c679ed`). Da verificare nel prossimo assessment |
| 20/12 | Volume minimo per gruppo muscolare | Il razionale dichiarava rispettato il minimo di 4 serie anche quando non lo era (F16-C: spalle 2, bicipiti 1) | Il codice conta le serie settimanali per gruppo principale, aggiunge conteggio e avviso nel razionale e toglie le frasi false (`e33c362`) |
| 20/12 | Citazioni nei piani | Il coach poteva citare fonti a memoria | Blocco "FONTI CONSULTATE DALL'APP" scritto dal codice in scheda, piano nutrizionale e assessment; restano solo citazioni di fonti ricevute o fisse dell'app (`fc78820`); chiavi e anni per le 18 fonti senza autore, verificati sui PDF (`951a892`), Pradhan 2014 per la postura da fotografie (`9cab343`); peer review: numeri e date non sono citazioni (`a586544`) |
| 20/12 | Ricerche nella knowledge per piani e assessment | Con domande in italiano le fonti in inglese venivano recuperate meno (misura in Colab: +0,15-0,2 di punteggio in inglese) | Frasi brevi in inglese da tabelle fisse, più ricerche in parallelo nel proxy (top 20, 2 brani per fonte, 6 in tutto), niente web per i piani; chat invariata (`f778f81`). Task sulla lingua accorpato nel task P1 |
| 20/12 | Frammenti vecchi salvati solo per i primi 1.000 caratteri | La chat leggeva circa un terzo di ogni frammento indicizzato prima del 20/12 | Task chiuso su Todoist; resta aperto il task P1 sul testo intero del chunk (prova A/B con benchmark) |
| 20/12 | Master Document | Da allineare ai commit della giornata | Rev. 8.3 e Rev. 8.4 (sera, commit `f778f81`; sezione 7 = specchio di Todoist, 41 task) |

**Test:** nei commit di oggi 15 test nuovi in `tests/fonti-documenti.test.js` (`fc78820`), 4 di regressione (`a586544`), 10 sulle ricerche (`f778f81`); il totale non è riportato nei commit né nel TEST_PLAN.

### Next steps
1. Collaudo finale F16-D (perdita di peso, principiante, 4 sedute, una limitazione, diario a energia bassa): primo collaudo con knowledge attiva; verificare anche rinvii al medico tolti (`5c679ed`), conteggio serie per gruppo (`e33c362`) e fonti in fondo ai documenti (`fc78820`).
2. Recupero RAG: verifica della lingua nella chat (task P1).
3. Controllo automatico della coerenza tra assessment e piano (esercizi attribuiti alla seduta o al blocco sbagliato, task P1).
4. Testo intero dei chunk: reindicizzazione e benchmark RAG (task P1, prova A/B).
5. Controllo automatico delle dosi in chat (ribosio) e soglia di Tavily (fonti deboli su melatonina e magnesio).
6. Decidere se togliere dall'indice i due articoli sul somatotipo di atleti agonisti.

---

## Sessione del 15-19 dicembre 2026

**Versione:** commit `3b4c2cc`, `590d0ac` e `2e8198a` (deploy) su branch `v2` (non ancora collaudati da app).

### Chiuso

| Data | Cosa | Problema | Soluzione |
|---|---|---|---|
| 15/12 | Regole sulla supplementazione | Nessuna regola verificabile: la sezione la scriveva il modello a parole sue | Regole estratte da 24 fonti (ISSN, EFSA, IOC, AIS, NIH, Ministero, Reg. UE 2017/672); 8 decisioni prese dall'utente; file `docs/CoachApp_regole_integratori_v1.txt` per l'indicizzazione su Colab |
| 15/12 | Dati clinici non raccolti dall'assessment (gravidanza, reni, cuore, farmaci) | Le controindicazioni dipendono da dati che l'app non chiede | Opzione B: le righe "non usare se" e l'avvertenza ⚠ si mostrano a tutti |
| 19/12 | Sezione Supplementazione scritta dall'app | Il modello proponeva integratori e dosi senza fonte | Il prompt vieta gli integratori; il codice toglie un'eventuale sezione del modello e inserisce prima delle note la sezione calcolata dal profilo: creatina 3 g (massa, ricomposizione, performance; 55+ o menopausa con pesi e 3+ sedute), caffeina solo performance (3 mg/kg, max 200 mg), proteine in polvere con i grammi del piano, nessun dimagrante, esclusi, solo dal medico, avvertenza. 11 test nuovi (284 in tutto) |
| 19/12 | Domande sugli integratori in chat | La chat rispondeva a parole sue, con dosi e fonti non controllate | Regola in tre casi: integratori del piano con le stesse dosi e il perché; esclusi con il motivo e la fonte; altri integratori mai prescritti, con quanto dice la knowledge o il web citato. La chat riceve la sezione Supplementazione dell'utente |
| 19/12 | Ricerca web Tavily | Cercava su tutto il web e passava il testo senza fonte | Solo 18 siti attendibili approvati (PubMed, NIH, EFSA, Ministero, AIS, riviste ISSN/BJSM...), risultati con titolo e indirizzo, siti non ammessi scartati dal codice. 6 test nuovi (290 in tutto) |

### Next steps
- Collaudo da app della sezione Supplementazione (un profilo performance e uno perdita peso).
- Indicizzazione su Colab del file delle regole e delle fonti primarie; poi test di recupero su creatina, caffeina, vitamina D.
- Collaudo chat: "quanta creatina devo prendere?", "i BCAA servono?", "il collagene aiuta i tendini?".
- Soglia della ricerca web (oggi parte solo senza frammenti con punteggio ≥ 0,4): da misurare con il benchmark RAG.
- Master Document Rev. 8.3.
- Collaudo finale F16-D; correzioni minori della chat (eco "In chat…", grassetto ⚠).

---

## Sessione del 12-13 dicembre 2026

**Versione:** commit `ba79f28` e `553992d` su branch `v2` (deploy di `ba79f28` verificato in chat il 13/12). Master Document Rev. 8.1 e 8.2.

### Chiuso

| Data | Cosa | Problema | Soluzione |
|---|---|---|---|
| 12/12 | Collaudo F16-C (3×45, performance, intermedio) | Verificare il profilo a mantenimento e la scheda breve | Eseguito: calcoli, scheda, IAM, BMI e proiezione corretti; 5 difetti trovati (righe sotto). Tempo ~2'30, nessun timeout |
| 13/12 | Frammento duplicato "(ACSM 2(ACSM 2009)" e "4-54-5" | Risposta tagliata a metà parola; il modello ripeteva meno di 8 caratteri e la giunzione non li riconosceva | L'app scarta l'ultima parola tagliata, chiede la continuazione citando le ultime parole e scarta le ripetizioni corte se sono parole intere |
| 13/12 | Due spuntini a +68% e +58% del target | Servivano fattori 0,46 e 0,498, sotto il minimo 0,5: l'opzione restava com'era | Si applica 0,5 se basta per rientrare (213 e 203 kcal su 203); in aumento oltre 1,5 nessuna modifica |
| 13/12 | "Il tetto di 33 serie" citato come volume nel razionale | Il massimo settimanale era nel prompt | Tolto dal prompt; se compare, diventa il volume reale (31 serie) |
| 13/12 | Rinvii a parole a "medico/fisioterapista" | Li chiedeva il nostro prompt, anche sulle varianti già a minor rischio | Nei file l'unico rinvio è la frase ⚠ fissa; in chat rinvio al medico specialista |
| 13/12 | Chat sullo stacco partiva dalle conversazioni passate | Memoria con i profili dei collaudi precedenti | Regola di priorità: assessment e piano attuali prevalgono; lo storico resta (scelta dell'utente) |
| 12/12 | Decisione sul lancio | Il merge in main richiedeva compatibilità con i dati vecchi | Niente merge: la v2 va online come sito nuovo, in parallelo alla v1, con bin nuovi e vuoti |
| 13/12 | Riallineamento del backlog | Task fatti ma aperti, task superati, Master non allineato a Todoist | 35 task chiusi, 9 riscritti o aggiornati; Master Rev. 8.2 con la sezione 7 come specchio di Todoist |
| 13/12 | Regole di processo | — | Master aggiornato a ogni commit e a fine sessione importante; questo registro aggiornato a ogni nuova versione, con attività programmata alle 23:30 nei giorni di lavoro |
| 13/12 | Collaudo chat "Posso fare lo stacco da terra?" (controllo 19) sul deploy di `ba79f28` | La chat partiva dalle conversazioni passate | Superato: cita il Romanian deadlift con manubri del piano, non lo dice sicuro, rinvio con la frase ⚠, nessuna limitazione inventata. Note minori: apre con "In chat non posso dirti..." e il grassetto della riga ⚠ non è chiuso |
| 13/12 | Kcal per opzione, livello 2 (tabella USDA + scalatura) | 2 opzioni su 30 fuori dall'8% in F16-C | Confermato su F16-C: 28/30 entro l'8%, le 2 rimaste rientrano con il fattore minimo 0,5 (`ba79f28`); macro per opzione nel livello 3 |
| 13/12 | Documento assessment dopo il piano, progressione unica e coerenza esercizi | Da collaudare con F16 | Verificati in F16-B, F16-B bis e F16-C: ogni criterio del documento ha un esercizio nel piano, frase dei principianti solo per i principianti |
| 13/12 | Collaudi della scheda flessibile 3, 4 e 5 | Test 5 (assessment vecchio) richiedeva compatibilità con i dati v1 | Test 3 = F16-B, test 4 = F16-C; test 5 chiuso senza esecuzione (lancio senza merge, bin nuovi) |
| 13/12 | Misure vita/fianchi (lettura TOFI e WHR insieme) e soglie di plausibilità | Letture contraddittorie con vita 62 cm | BMI e vita/fianchi calcolati dall'app, valori giusti in F16-B e F16-C; soglie rimandate a MVP3 (rischio annotato nel Master) |
| 13/12 | Restyling 4 tab, rifiniture del piano, approvazione Master Rev. 8.1 | Task rimasti aperti su Todoist | Chiusi: restyling in uso nei collaudi (nuovo restyling a fine MVP2), difetti del piano non più ricomparsi in F16, task di approvazione della Rev. 8.1 chiuso |
| 13/12 | Collaudo finale portato a 4 sedute | Con 5 sedute il carico di un principiante è già NON SOSTENIBILE e l'effetto del diario sull'IAM non si vedrebbe | TEST_PLAN controllo 20 e task F16-D: 4 sedute, IAM atteso da IMPEGNATIVO a NON SOSTENIBILE |

**Test:** 273 automatici (erano 265), tutti verdi; i tre file di F16-C sono fixture.

### Next steps
1. Collaudo finale F16-D: perdita di peso, principiante, 4 sedute, una limitazione, diario con almeno 7 voci a energia ≤ 2 (IAM atteso: da IMPEGNATIVO a NON SOSTENIBILE).
2. Lavori piccoli prima del lancio: registro dei token, timestamp della memoria, testi obsoleti dell'interfaccia e pulsante della chat.
3. Chat: chiudere il grassetto della riga ⚠ e valutare l'apertura "In chat non posso dirti..." (note minori del controllo 19).
4. Decidere se vietare temporaneamente la sezione integratori nel prompt.
5. Lancio: sito Netlify nuovo, bin nuovi, rotazione chiavi, benchmark RAG, branch `dev` per lo sviluppo successivo.
