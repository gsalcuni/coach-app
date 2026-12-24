// Decisione E (24/12/2026): proiezione scritta dal codice, con interruttore per tornare alla modalità precedente.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const fnV = html.match(/function vincoliAssessmentDocumento\(p\) \{[\s\S]*?\n\}\n/)[0];
const reg = html.match(/const REGOLA_AFFERMAZIONI = '[\s\S]*?';\n/)[0];
const crea = (search, modo) => { const c = { console, URLSearchParams, location: { search: search || '' } }; vm.createContext(c);
  const lib = b('ASSESSMENT-LIB'); vm.runInContext(b('NUTRI-CALC') + b('SCHEDA-FLEX') + b('INDICI') + (modo ? lib.replace("PROIEZIONE_MODO = 'app'", "PROIEZIONE_MODO = '" + modo + "'") : lib) + reg + fnV
    + ';this.X={calcolaNutrizione,calcolaBMI,modoProiezione,variazionePeso12,righeProiezione,testoProiezione,riquadroProiezione,applicaSezioneProiezione,promptDocumentoAssessment,vincoliAssessmentDocumento};', c); return c.X; };
const X = crea(), V = crea('', 'modello');
const fx = f => fs.readFileSync(__dirname + '/fixtures/' + f, 'utf8');
const U = { sesso: 'M', peso: 82, altezza: 185, eta: 49, lavoro: 'sedentario', livello: 'intermedio' };
const E = { ...U, giorni: 4, durata: 60, obiettivo: 'definizione' };
const riga = (p, k) => (X.righeProiezione(p).find(x => x[0] === k) || [])[1];

test('interruttore: nuova modalità di base, prova dall\'indirizzo, valori sconosciuti ignorati', () => {
  assert.strictEqual(X.modoProiezione(), 'app'); assert.strictEqual(V.modoProiezione(), 'modello');
  assert.strictEqual(crea('?proiezione=modello').modoProiezione(), 'modello');
  assert.strictEqual(crea('?proiezione=app', 'modello').modoProiezione(), 'app');
  assert.strictEqual(crea('?proiezione=altro').modoProiezione(), 'app');
});

test('modalità precedente: stessi testi al modello di prima e documento non toccato', () => {
  assert.match(V.vincoliAssessmentDocumento(E), /circa -0\.41 kg a settimana, circa -4\.9 kg in 12 settimane \(stima: 7\.700 kcal per kg\)\. Usa questa cifra per la proiezione del punto 6 e dividila tra massa grassa e massa magra in modo coerente\./);
  assert.match(V.promptDocumentoAssessment(E, {}, '', ''), /top 5 azioni concrete 6\)PROIEZIONE: 12 settimane con numeri\. Max 600 parole totali\./);
  assert.strictEqual(V.applicaSezioneProiezione(fx('assessment_24dic_f16e.txt'), E), fx('assessment_24dic_f16e.txt'));
  assert.match(html, /if \(modoProiezione\(\) === 'app'\) \{\s*r5 = \{ proiezione: testoProiezione\(parametriSalvati\) \};\s*\} else \{[\s\S]{0,900}Scrivi una proiezione realistica a 12 settimane/);
  assert.match(html, /formatTesto\(modoProiezione\(\) === 'app' \? riquadroProiezione\(assessment\.parametri\) : r\.proiezione\)/);
});

test('modalità nuova: il modello non riceve la richiesta di scrivere la proiezione né di dividere grasso e muscolo', () => {
  assert.doesNotMatch(X.promptDocumentoAssessment(E, {}, '', ''), /6\)PROIEZIONE/);
  assert.match(X.vincoliAssessmentDocumento(E), /Non dividerla tra massa grassa e massa magra/);
  assert.doesNotMatch(X.vincoliAssessmentDocumento(E), /dividila/);
});

test('F16-E: riquadro completo', () => {
  assert.deepStrictEqual(JSON.parse(JSON.stringify(X.righeProiezione(E))), [
    ['Peso', 'da 82,0 a circa 77,1 kg (−4,9 kg), stima teorica'],
    ['Ritmo', 'circa 0,41 kg a settimana, lo 0,5% del tuo peso: è nella fascia 0,5-1% che aiuta a conservare la massa magra (Helms 2014)'],
    ['Calorie', 'media di 2.240 kcal al giorno, 451 sotto il mantenimento. Con il calo di peso la perdita può rallentare e le calorie vanno riviste (Helms 2014)'],
    ['Proteine', '180 g al giorno'],
    ['Allenamento', '4 sedute a settimana da 60 minuti: Push, Pull, Full body, Gambe'],
    ['Forza', 'l\'obiettivo è conservarla: un calo graduale aiuta (Helms 2014)'],
    ['Misure', 'non si possono prevedere, si confrontano con il prossimo assessment']]);
});

test('casi scomodi: dati mancanti, assessment vecchi, sottopeso, calo impossibile', () => {
  [{}, undefined, { altezza: 185, eta: 49 }, { ...E, peso: '' }].forEach(p => assert.match(X.testoProiezione(p), /^Dati insufficienti/));
  const vecchio = { peso: '82', altezza: '185', eta: '49', obiettivo: 'ricomposizione' };
  assert.strictEqual(riga(vecchio, 'Allenamento'), undefined); assert.match(riga(vecchio, 'Nota'), /sesso, lavoro, giorni, livello/);
  assert.doesNotMatch(X.testoProiezione({ ...E, peso: 60 }), /Helms/);
  const anziana = { sesso: 'F', peso: 45, altezza: 150, eta: 78, lavoro: 'sedentario', giorni: 2, durata: 45, obiettivo: 'definizione', livello: 'intermedio' };
  assert.match(riga(anziana, 'Peso'), /non prevede un calo/); assert.strictEqual(riga(anziana, 'Ritmo'), undefined);
  assert.match(riga({ ...E, cardio: { tipo: 'cyclette', minuti: 20, sessioni: 1 } }, 'Allenamento'), /Gambe\. Cardio: 20 minuti di cyclette in 1 seduta$/);
});

test('tutte le combinazioni: ogni frase solo nel caso giusto, stesso peso a schermo, nel file e nel prompt', () => {
  let tot = 0; const visti = new Set();
  for (const sesso of ['M', 'F']) for (const peso of [45, 62, 82, 120, 150]) for (const altezza of [150, 170, 195]) for (const eta of [18, 49, 78]) for (const lavoro of ['sedentario', 'fisico']) for (const giorni of [2, 3, 4, 5, 6]) for (const durata of [30, 60])
    for (const obiettivo of ['ricomposizione', 'massa', 'definizione', 'perdita_peso', 'performance']) for (const livello of ['principiante', 'avanzato']) for (const ritmo of ['graduale', 'moderato']) for (const faseVita of sesso === 'F' ? ['', 'menopausa'] : ['']) {
      const p = { sesso, peso, altezza, eta, lavoro, giorni, durata, obiettivo, livello, ritmo, faseVita }, n = X.calcolaNutrizione(p), t = X.testoProiezione(p), chi = JSON.stringify(p) + '\n' + t; tot++;
      const dim = /definizione|perdita/.test(obiettivo), sotto = X.calcolaBMI(peso, altezza) < 18.5, pct = Math.round(-n.delta * 7 / 7700 / peso * 1000) / 10;
      const fail = m => assert.fail(m + '\n' + chi);
      if (/NaN|undefined|null|Infinity|−0,0|\+0,0/.test(t)) fail('valore sporco');
      if (t.split(';').length !== X.righeProiezione(p).length) fail('righe spezzate');
      if (/nella fascia/.test(t) !== (dim && !sotto && pct >= 0.5 && pct <= 1)) fail('frase sulla fascia');
      if (/Helms/.test(t) && (!dim || sotto || n.delta >= 0)) fail('Helms fuori caso');
      if (/Colenso/.test(t) && dim && X.variazionePeso12(n.delta).kg12 < 0) fail('forza in aumento durante il calo');
      if (dim && /\(\+/.test(t)) fail('aumento a chi vuole calare');
      if (obiettivo === 'massa' && !/\(\+/.test(t)) fail('massa senza aumento');
      const k = t.match(/\(([−+])(\d+),(\d) kg\)/);
      if (k) { const kg = (k[1] === '−' ? -1 : 1) * (k[2] + '.' + k[3]); if (kg !== X.variazionePeso12(n.delta).kg12) fail('peso diverso dal calcolo'); visti.add(obiettivo); }
      if (tot % 50 === 0) { const d = X.applicaSezioneProiezione('## 5 · PRIORITÀ\n\nx', p); X.righeProiezione(p).forEach(r => { if (!d.includes('- **' + r[0] + ':** ' + r[1])) fail('file diverso dallo schermo'); });
        if (!X.vincoliAssessmentDocumento(p).includes('circa ' + X.variazionePeso12(n.delta).kg12 + ' kg in 12 settimane')) fail('prompt diverso'); }
    }
  assert.ok(tot > 20000); assert.ok(visti.size >= 4);
});

test('assessment veri: cambia solo la sezione 6, niente cifre su grasso e muscolo, applicarla due volte non cambia nulla', () => {
  ['assessment_20dic_knowledge.txt', 'assessment_20dic_sera.txt', 'assessment_24dic_f16c.txt', 'assessment_24dic_f16e.txt', 'assessment_f16b.txt', 'assessment_f16c.txt'].forEach(f => {
    const a = fx(f), o = X.applicaSezioneProiezione(a, E), taglio = a.search(/^## 6/m);
    assert.strictEqual(o.slice(0, taglio).trim(), a.slice(0, taglio).trim(), f);
    assert.strictEqual((o.match(/^## 6 · PROIEZIONE/gm) || []).length, 1, f);
    assert.doesNotMatch(o.slice(o.indexOf('## 6 ·')), /massa grassa/, f);
    ['## FONTI CONSULTATE', 'I piani sono indicazioni generali'].forEach(k => assert.strictEqual(o.includes(k), a.includes(k), f + ' ' + k));
    assert.strictEqual(X.applicaSezioneProiezione(o, E), o, f);
  });
});

test('titolo scritto in altri modi o assente: una sola sezione 6, le altre intatte', () => {
  ['**6) PROIEZIONE: 12 settimane**', '6) PROIEZIONE', '### 6. Proiezione', '## SEZIONE 6 — PROIEZIONE', '## PROIEZIONE'].forEach(t => {
    const o = X.applicaSezioneProiezione('## 5 · PRIORITÀ\n\n1. Vedi la proiezione al punto 6.\n\n' + t + '\n\nMassa grassa −4,2 kg.\n', E);
    assert.doesNotMatch(o, /4,2/, t); assert.strictEqual((o.match(/## 6 ·/g) || []).length, 1, t); assert.match(o, /1\. Vedi la proiezione al punto 6\./); });
  const o = X.applicaSezioneProiezione('## 3 · COMPOSIZIONE (numeri nella PROIEZIONE)\n\nBMI 24,0\n\n---\n', E);
  assert.match(o, /BMI 24,0\n\n---\n\n## 6 · PROIEZIONE/);
});
