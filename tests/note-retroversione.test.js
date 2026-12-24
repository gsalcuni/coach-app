// Note tecniche (24/12/2026): retroversione del bacino tolta dove è rischiosa; il modello decide solo sugli esercizi che il codice non conosce.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const log = [], ctx = { console: { info: x => log.push(x), warn() {} } }; vm.createContext(ctx);
vm.runInContext(b('SCHEDA-FLEX') + b('COERENZA') + b('PRESC') + b('COACH-REGOLE') + ';this.X={unisciCelleInPiu,noteConRetroversione,controllaNoteRetroversione,correggiNoteSalvate,leggiRisposteSiNo,estraiPrescrizioni,REGOLE_COACH,REGOLA_RETROVERSIONE};', ctx);
const X = ctx.X, D = __dirname + '/fixtures/', fx = f => fs.readFileSync(D + f, 'utf8');
const piani = fs.readdirSync(D).filter(f => /^piano/.test(f) && !/nutriz/.test(f));
const riga = (n, t) => '| 1 | ' + n + ' | 3x10 | ' + t + ' |', nota = r => r.split('|')[4].trim();

test('piani veri: cambia una sola riga, quella di F16-E, e nessuna domanda al modello', async () => {
  let cambiate = 0;
  for (const f of piani) {
    const a = X.unisciCelleInPiu(fx(f)), o = await X.controllaNoteRetroversione(a, () => assert.fail('domanda non prevista: ' + f)), A = a.split('\n'), O = o.split('\n');
    assert.strictEqual(A.length, O.length); A.forEach((l, i) => { if (l !== O[i]) { cambiate++; assert.strictEqual(f, 'piano_allenamento_24dic_f16e.txt'); assert.strictEqual(nota(O[i]), 'Manubri vicino alle gambe; schiena neutra; ferma il movimento quando la schiena tende a flettersi'); } });
    assert.strictEqual(X.correggiNoteSalvate(a), o, 'piano già salvato: stesso risultato'); assert.strictEqual(X.correggiNoteSalvate(o), o, 'idempotente');
    const chiavi = t => JSON.stringify(Object.entries(X.estraiPrescrizioni(t)).map(([k, v]) => [k, Object.entries(v).map(([n, x]) => [n, x.sr])]));
    assert.strictEqual(chiavi(a), chiavi(o), 'nomi e serie invariati: lo storico dei carichi non si perde');
  }
  assert.strictEqual(cambiate, 1);
});

test('esercizi noti: si toglie senza chiedere, qualunque cosa dica il modello', async () => {
  for (const [n, t, atteso] of [['Stacco rumeno con bilanciere', 'Bacino in retroversione; scendi piano', 'Scendi piano; schiena neutra, movimento dalle anche'], ['**Good morning**', 'Schiena neutra. Mantieni il bacino in leggera retroversione.', 'Schiena neutra.'],
    ['Rematore con bilanciere', 'Schiena neutra e bacino in retroversione', 'Schiena neutra'], ['Goblet squat', 'Retroversione in basso; talloni a terra', 'Talloni a terra'], ['Leg press', 'Bacino in retroversione', 'Movimento controllato'], ['Stacco a gambe tese', 'Curva la lombare in basso', 'Schiena neutra, movimento dalle anche'],
    ['Stacco rumeno', 'Bacino in retroversione senza flettere la lombare', 'Schiena neutra, movimento dalle anche'], ['Stacco rumeno o hip thrust', 'Bacino in retroversione', 'Schiena neutra, movimento dalle anche']])
    assert.strictEqual(nota(await X.controllaNoteRetroversione(riga(n, t), async () => assert.fail('non deve chiedere'))), atteso, n);
});

test('indicazioni corrette o negate: mai toccate', async () => {
  for (const [n, t] of [['Hip thrust con bilanciere', 'Bacino in retroversione al top'], ['Ponte per i glutei', 'Retroversione in cima'], ['Stretching flessori dell\'anca', 'Bacino in retroversione attiva'], ['Stacco rumeno', 'Evita la retroversione; schiena neutra'], ['Stacco rumeno', 'Schiena neutra; non arrotondare la lombare'], ['Face pull', 'Gomiti alti, retroversione scapolare'], ['Hip flexor stretch', 'Bacino in retroversione'], ['Stacco rumeno', 'Non andare in retroversione'], ['Goblet squat', 'Evita di curvare la schiena; talloni a terra'], ['Goblet squat', 'Profondità controllata senza perdere la curva lombare']])
    assert.strictEqual(await X.controllaNoteRetroversione(riga(n, t), async () => assert.fail('non deve chiedere')), riga(n, t), n);
});

test('esercizi sconosciuti: una sola domanda per piano; SI la tiene; NO, silenzio, errore o risposta confusa la tolgono', async () => {
  const p = riga("Spinte d'anca con bilanciere", 'Bacino in retroversione in cima') + '\n' + riga('Kickback al cavo', 'Bacino in retroversione, niente inarcamento');
  let n = 0; const con = r => X.controllaNoteRetroversione(p, async d => { n++; assert.match(d, /1\) Spinte d'anca[\s\S]*2\) Kickback/); if (r instanceof Error) throw r; return r; });
  const note = async r => (await con(r)).split('\n').map(nota);
  assert.strictEqual(await con('1: SI\n2: SI'), p); assert.strictEqual(n, 1);
  assert.deepStrictEqual(await note('1) **Sì**\n2) No'), ['Bacino in retroversione in cima', 'Niente inarcamento']);
  for (const r of ['', undefined, 'Dipende dalla persona.', '1: SI\n1: NO', '1: SIcuramente', new Error('504')]) assert.deepStrictEqual(await note(r), ['Movimento controllato', 'Niente inarcamento'], String(r));
  assert.match(log.join('\n'), /domande al modello 2 \[Spinte d'anca con bilanciere, Kickback al cavo\], risposta: errore: 504/);
});

test('collegamento: regola nel prompt, controllo nella generazione, all\'apertura e nel download', () => {
  assert.ok(X.REGOLE_COACH.includes(X.REGOLA_RETROVERSIONE));
  assert.match(html, /await controllaNoteRetroversione\(testoScheda, async function \(d\) \{ return \(await chiamaClaude\(\[\{ role: 'user', content: d \}\], \{ useRAG: false/);
  assert.match(html, /r\.piano_allenamento_completo = correggiNoteSalvate\(r\.piano_allenamento_completo\)/);
  assert.match(html, /const testo = correggiNoteSalvate\(r\.piano_allenamento_completo\) \|\|/);
});
