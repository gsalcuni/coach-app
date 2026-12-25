// Difetto 4 (25/12/2026): nel Piano di Allenamento il paragrafo sulla protrazione delle spalle compariva due volte, la seconda con il titolo rotto.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const b = n => html.match(new RegExp('// ' + n + '-START([\\s\\S]*?)// ' + n + '-END'))[1];
const c = { console: { info() {}, warn() {} }, URLSearchParams, location: { search: '' } }; vm.createContext(c);
vm.runInContext(b('SCHEDA-FLEX') + b('COERENZA') + b('ASSESSMENT-LIB') + ';this.X={unisciContinuazione,tagliaParolaFinale,richiestaContinuazione,callClaudeCompleto};', c);
const X = c.X, norm = x => x.replace(/\s+/g, ' ').trim();
const PAR = '**Protrazione delle spalle (emersa dall\'analisi posturale)**\nI Face Pull ai cavi sono inseriti per lavorare sulla retrazione scapolare. Le croci ai cavi sono preferite alla panca.\n\n';

test('il titolo rimasto a metà si toglie e la richiesta riporta una frase vera', () => {
  const t = X.tagliaParolaFinale('## 4) NOTE\n\n' + PAR + '---\n\n## 5');
  assert.ok(/preferite alla panca\.\s*$/.test(t), JSON.stringify(t.slice(-60)));
  assert.ok(/alla panca\.»/.test(X.richiestaContinuazione(t)));
  assert.ok(X.tagliaParolaFinale('## Titolo').trim().length > 0, 'non svuota mai il testo');
});

test('caso vero: il modello riparte dal paragrafo prima e il blocco resta uno solo', async () => {
  const risposte = [{ stop_reason: 'max_tokens', content: [{ text: '## 4) NOTE\n\n' + PAR + '---\n\n## 5' }] }, { stop_reason: 'end_turn', content: [{ text: PAR + '---\n\n## 5) RAZIONALE\n\nIl piano.' }] }];
  const r = await X.callClaudeCompleto(async () => { const d = risposte.shift(); return { status: 200, json: async () => d }; }, [{ role: 'user', content: 'x' }], {});
  assert.strictEqual((r.testo.match(/Face Pull ai cavi/g) || []).length, 1);
  assert.strictEqual(norm(r.testo), norm('## 4) NOTE\n\n' + PAR + '---\n\n## 5) RAZIONALE\n\nIl piano.'));
});

test('sui piani veri, interrotti in molti punti, non si perde testo e i doppioni restano rari', () => {
  const dir = __dirname + '/fixtures/'; let prove = 0, doppi = 0;
  const par = (t, i) => { const a = t.lastIndexOf('\n\n', i - 2); return a < 0 ? 0 : a + 2; };
  ['piano_allenamento_25dic_f16e45.txt', 'piano_allenamento_24dic_f16c.txt', 'assessment_24dic_f16e.txt'].forEach(f => {
    const t = fs.readFileSync(dir + f, 'utf8').split('='.repeat(50) + '\n')[1].split('## FONTI CONSULTATE')[0].trim();
    for (let i = 300; i < t.length - 200; i += 61) {
      const cut = X.tagliaParolaFinale(t.slice(0, i)), e = cut.replace(/\s+$/, '').length;
      const otto = t.slice(0, e).split(/\s+/).slice(-8).join(' ').length;
      assert.strictEqual(norm(X.unisciContinuazione(cut, t.slice(Math.max(0, e - otto)))), norm(t), f + ' ' + i);
      [par(t, e), par(t, par(t, e) - 1)].forEach(k => { prove++; const u = norm(X.unisciContinuazione(cut, t.slice(k))); assert.ok(u.length >= norm(t).length, 'testo perso ' + f + ' ' + i); if (u !== norm(t)) doppi++; });
    }
  });
  assert.ok(doppi / prove < 0.03, doppi + ' su ' + prove);
});
