# Coach App v2 — Punti di ripristino

A quale versione tornare se un nuovo deploy dà problemi. Il punto più recente è in cima; i vecchi non si cancellano. Ogni punto è un commit del branch `v2`, che resta sempre nella storia.

| Punto | Commit | Stato |
|---|---|---|
| **ATTUALE** | `dac7fd1` (26/12/2026) | Ultimo pacchetto online prima del push del 29/12. Funziona, provato con il modello vero nelle tre prove del 26/12. 490 test. Con difetti noti, corretti nel pacchetto del 29/12 |
| Intermedio | `61b2c25` (26/12/2026, mattina) | Online dalle 10:50 al push del pomeriggio. 455 test superati. Da usare se il problema riguarda solo il menu: allergie, dieta vegana, proteine, spuntini o grassi. Mai provato con il modello vero |
| Precedente | `688abc2` (25/12/2026) | Ultimo pacchetto online prima del push del 26/12. Funziona. 434 test superati. Con difetti ancora da verificare, sotto |

## `dac7fd1`: cosa sappiamo

- Conosce allergie, intolleranze e dieta vegana, ma con i difetti trovati il 26 e 29/12.
- **Attenzione dopo un ripristino:** all'apertura Nutrizione usa valori di esempio, senza il peso e senza le allergie, finché non si apre il Profilo. Aprire prima il Profilo.
- **Non importare backup** con questa versione.
- I dati salvati dal pacchetto del 29/12 restano leggibili: il campo nuovo della memoria della chat viene ignorato.
- Stessa procedura qui sotto, con `dac7fd1` al posto di `688abc2`. Provata il 29/12 su una copia.

## `688abc2`: cosa sappiamo

**Da verificare con il modello vero** (ritest F16-E, task `6jFvRWrcjRPPx8h4`): le 14 correzioni del 25/12, provate solo con i test automatici e un modello finto. Sono i difetti 1, 2, 3, 4, 5, 6, 8, 10, 11, 13, 14, 15, 16 e 17 di `PIANO_PROSSIME_SESSIONI.md`.

**Lasciati come sono per decisione di Gianluca:** 7 (stanchezza dedotta da poche voci del diario), 9 (grasso "androide" nell'assessment), 12 (tabelle con le barre in chat).

**Presenti qui e corretti nei commit successivi:**
- esercizi attribuiti alla seduta sbagliata nell'assessment (`bcdf725`)
- fonti fisse citate nel testo ma assenti dall'elenco finale (`e0b9b3f`)
- frasi che legano lo stretching alla lordosi (`ee48530`)
- allergie e intolleranze senza controllo del codice (task `6jG9jphPFCG7hJ4W`)

Ultima versione collaudata da Gianluca con il modello vero: `3a604ab` (F16-C, F16-E e chat, 24-25/12).

**Attenzione dopo un ripristino:** `688abc2` non conosce il campo "Allergie e intolleranze" e non lo passa al modello. Chi ha un'allergia deve scriverla in "Preferenze alimentari" e controllare il menu a mano. I dati salvati restano leggibili.

## `61b2c25`: quando usarlo

Contiene le correzioni della mattina (sedute ed esercizi, note, fonti fisse, stretching) ma non il controllo del menu del pomeriggio. Come `688abc2` non conosce il campo "Allergie e intolleranze" e non controlla la dieta vegana. Se il problema non è nel menu, o non è chiaro da dove viene, si torna a `688abc2`.

## Come si torna indietro

Il ripristino è un nuovo commit con i file del punto scelto: la storia resta e si può riprendere il lavoro da dove era. Provato il 26/12 su una copia: 434 test superati con `688abc2`, 455 con `61b2c25`, diversi solo i documenti e il file dei test automatici.

```
git restore --source=688abc2 --staged --worktree -- index.html netlify tests
sh tests/pre-push-check.sh
git commit -m "Ripristino del pacchetto 688abc2"
git push origin v2
```

Netlify pubblica da solo il nuovo commit. `main` e la v1 non si toccano.
