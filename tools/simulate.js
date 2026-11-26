// Simuliert eine Übungsrunde in der echten App: Aufgaben, Antwortprüfung, Auswertung und beide PDFs kommen aus der App.
// Aufruf: node tools/simulate.js <Zielordner>
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2];
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 820, height: 1000 }, acceptDownloads: true });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../app/index.html'));
  await p.fill('#f-name', 'SN'); await p.fill('#f-class', '5b');
  await p.click('button[type=submit]');
  const summary = await p.evaluate(() => {
    const MU = window.MU, S = MU.state;
    let seed = 20261126; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const pick = a => a[Math.floor(rnd() * a.length)];
    // Profil eines durchschnittlichen Schülers: Wahrscheinlichkeit für richtig ohne Tipp und typischer Fehler
    const P = {
      'K5-RN-01': [0.75, 'ziffer'], 'K5-RN-02': [0.5, 'ziffer'], 'K5-RN-03': [0.4, 'null'], 'K5-RN-04': [0.5, 'reihenfolge'], 'K5-RN-05': [0.55, 'potenz'],
      'K5-GZ-01': [0.45, 'vorzeichen'], 'K5-GZ-02': [0.6, 'vorzeichen'], 'K5-GZ-03': [0.5, 'vorzeichen'], 'K5-GZ-04': [0.7, 'choice']
    };
    const cells = (s, n) => { const a = Array(Math.max(n, s.length)).fill(''); for (let i = 0; i < s.length; i++) a[a.length - s.length + i] = s[i]; return a; };
    const rawInt = (spec, v) => ({ sign: v < 0 ? '-' : '', a: cells(String(Math.abs(v)), spec.cells) });
    function digitErr(v) { const s = String(Math.abs(v)); let i, d; do { i = Math.floor(rnd() * s.length); d = String((+s[i] + (rnd() < 0.5 ? 1 : 9)) % 10); } while ((i === 0 && d === '0') || d === s[i]); return Math.sign(v) * +(s.slice(0, i) + d + s.slice(i + 1)); }
    function wrong(task, kind) {
      const v = task.answer.value.n;
      if (kind === 'vorzeichen' && v !== 0) return -v;
      if (kind === 'null' && /0/.test(String(v).slice(1))) return +String(v).replace(/(?!^)0/, '');
      if (kind === 'potenz') { const it = task.lines[0].find(x => x.t === 'p'); if (it) return +it.b * +it.e; }
      if (kind === 'reihenfolge') return v + pick([-1, 1]) * (2 + Math.floor(rnd() * 20));
      return digitErr(v);
    }
    const plan = [['5-RN', 14, 0], ['5-GZ', 10, 26]]; // Kapitel, Aufgaben, Minute des Beginns
    const t0 = Date.now() - 45 * 60000; S.start = new Date(t0); S.log = [];
    const comments = { 'K5-RN-03': 'Ich wusste nicht, was ich mache, wenn die Zahl nicht reinpasst.', 'K5-GZ-01': 'Minus und Minus verwechsle ich immer.', 'K5-RN-02': 'Beim Untereinanderschreiben verrutscht es mir.' };
    const used = {};
    plan.forEach(([chKey, count]) => {
      const ch = MU.chapters[chKey]; let last = null;
      for (let k = 0; k < count; k++) {
        let t; do { t = pick(ch.subs); } while (t === last); last = t;
        const task = MU.makeTask(t, Math.floor(rnd() * 65536)), spec = task.answer, prof = P[t.key];
        let tips = 0, ok = rnd() < prof[0];
        if (!ok && rnd() < 0.45) { tips = rnd() < 0.5 ? 1 : 2; ok = rnd() < (tips === 1 ? 0.5 : 0.65); } // Tipp geholt, hilft oft
        let res, status;
        const skip = !ok && t.key === 'K5-RN-03' && !used.skip && rnd() < 0.6;
        if (skip) { used.skip = 1; status = 'uebersprungen'; res = null; }
        else {
          if (spec.kind === 'choice') res = MU.checkAnswer(spec, { choice: ok ? spec.correct : (spec.correct + 1 + Math.floor(rnd() * (spec.options.length - 1))) % spec.options.length });
          else res = MU.checkAnswer(spec, rawInt(spec, ok ? spec.value.n : wrong(task, prof[1])));
          status = res.status;
        }
        let rating = status === 'richtig' ? (tips ? pick(['mittel', 'schwer']) : pick(['leicht', 'leicht', 'mittel'])) : pick(['mittel', 'schwer', 'schwer', 'leicht']);
        let comment = '';
        if (rating !== 'leicht' && status !== 'richtig' && comments[t.key] && !used[t.key]) { comment = comments[t.key]; used[t.key] = 1; }
        S.log.push({ nr: S.log.length + 1, id: task.id, topic: t.name, chapter: ch.name, grade: t.grade, status, tips, rating, comment, given: res ? res.given || '' : '', correct: MU.answerText(spec), kind: spec.kind, topicKey: t.key, pattern: MU.errorPattern(spec, res) });
      }
    });
    S.saved = false; S.cur = S.cur || {}; S.cur.done = true;
    document.getElementById('b-end').click();
    S.end = new Date(t0 + 45 * 60000);
    return S.log.map(e => [e.nr, e.id, e.status, e.tips, e.rating, e.given, e.correct, e.pattern].join(' | '));
  });
  console.log(summary.join('\n'));
  await p.screenshot({ path: out + '/ende.png', fullPage: true });
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  let [dl] = await Promise.all([p.waitForEvent('download'), p.click('#b-pdf')]); await dl.saveAs(out + '/' + dl.suggestedFilename());
  [dl] = await Promise.all([p.waitForEvent('download'), p.click('#b-kid')]); await dl.saveAs(out + '/' + dl.suggestedFilename());
  console.log('Fehler:', errors.length ? errors : 'keine');
  await b.close();
})();
