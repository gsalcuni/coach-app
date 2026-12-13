# Coach App — Registro di sviluppo

Registro incrementale delle sessioni di sviluppo: ogni giornata di lavoro aggiunge una voce in cima, le voci precedenti non si modificano né si cancellano. Le voci le scrive Claude durante la sessione (anche per versioni non committate) e l'attività programmata delle 23:30 (ora italiana), che nei giorni con commit su v2 o task chiusi su Todoist completa la voce del giorno e invia una notifica.
Per ogni voce: data, versione (commit o "non committato"), cose chiuse con problema e soluzione, next steps.
Lo storico precedente al 12/12/2026 è nel Master Document, Parte II (Fasi 1-6).

---

## Sessione del 12-13 dicembre 2026

**Versione:** commit `ba79f28` su branch `v2` (push fatto, deploy Netlify da verificare). Master Document Rev. 8.1 e 8.2.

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
| 13/12 | Collaudo finale portato a 4 sedute | Con 5 sedute il carico di un principiante è già NON SOSTENIBILE e l'effetto del diario sull'IAM non si vedrebbe | TEST_PLAN controllo 20 e task F16-D: 4 sedute, IAM atteso da IMPEGNATIVO a NON SOSTENIBILE |

**Test:** 273 automatici (erano 265), tutti verdi; i tre file di F16-C sono fixture.

### Next steps
1. Verificare il deploy di `ba79f28` e rifare in chat "Posso fare lo stacco da terra?" (deve citare il Romanian deadlift con manubri del piano).
2. Collaudo finale F16-D: perdita di peso, principiante, 4 sedute, una limitazione, diario con almeno 7 voci a energia ≤ 2 (IAM atteso: da IMPEGNATIVO a NON SOSTENIBILE).
3. Lavori piccoli prima del lancio: registro dei token, timestamp della memoria, testi obsoleti dell'interfaccia e pulsante della chat.
4. Decidere se vietare temporaneamente la sezione integratori nel prompt.
5. Lancio: sito Netlify nuovo, bin nuovi, rotazione chiavi, benchmark RAG, branch `dev` per lo sviluppo successivo.
