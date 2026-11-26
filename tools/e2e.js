// Browser-Durchlauf: startet eine Runde, löst Aufgaben (richtig, falsch, übersprungen), speichert den PDF-Bericht.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2] || '/tmp/claude-0/shots';
  const width = +(process.argv[3] || 820);
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width, height: 1000 }, acceptDownloads: true });
  const p = await ctx.newPage();
  const errors = [];
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../app/index.html'));
  await p.fill('#f-name', 'MaxM'); await p.fill('#f-class', '6b');
  await p.click('#grade-seg button:nth-child(2)');
  await p.selectOption('#f-chapter', '6-BR');
  await p.screenshot({ path: out + '/01-start.png' });
  await p.click('button[type=submit]');
  // gezielte Aufgaben über die ID setzen und lösen
  const ids = process.argv.slice(4).length ? process.argv.slice(4) : ['K6-BR-03-0007', 'K6-BR-02-0010', 'K6-BR-08-0001', 'K6-DZ-01-0002', 'K6-RR-05-0007', 'K5-RN-02-0003', 'K5-GF-04-0001'];
  let i = 0;
  for (const id of ids) {
    i++;
    await p.evaluate(id => {
      const MU = window.MU, S = MU.state, pid = MU.parseId(id);
      S.chapter = MU.chapters[pid.topic.grade + '-' + pid.topic.ch];
      // nächste Aufgabe gezielt: Zufall überschreiben
      const orig = MU.makeTask; MU.makeTask = (t, s) => { MU.makeTask = orig; return orig(pid.topic, pid.seed); };
      S.sub = pid.topic.key; document.getElementById('b-next').click();
    }, id).catch(() => {});
    // falls b-next nicht sichtbar war (erste Aufgabe): direkt neu laden
    const curId = await p.textContent('#t-id');
    if (curId !== id) {
      await p.evaluate(id => { const MU = window.MU, pid = MU.parseId(id); const orig = MU.makeTask; MU.makeTask = (t, s) => { MU.makeTask = orig; return orig(pid.topic, pid.seed); }; MU.state.sub = pid.topic.key; MU.state.cur.done = true; document.getElementById('b-next').click(); }, id);
    }
    await p.screenshot({ path: out + `/1${i}-task-${id}.png`, fullPage: true });
    const mode = i % 3; // 0: falsch, 1: richtig, 2: Tipp + richtig
    const ans = await p.evaluate(() => { const a = window.MU.state.cur.task.answer; return { kind: a.kind, text: window.MU.answerText(a), correct: a.correct, n: a.value && a.value.n, d: a.value && a.value.d }; });
    if (mode === 2) { await p.click('#b-tip1'); await p.click('#b-tip2'); }
    if (ans.kind === 'choice') {
      await p.click(`#t-choices .choice:nth-child(${(mode === 0 ? (ans.correct + 1) % 4 : ans.correct) + 1})`);
    } else {
      let s = ans.text.split(' oder ')[0].replace(/ /g, '').replace(/(\d)\.(?=\d)/g, '$1');
      if (mode === 0) s = s.replace(/\d(?=\D*$)/, d => String((+d + 1) % 10));
      // Eingabe Zeichen für Zeichen in die Kästchen
      await p.evaluate(s => {
        const v = window.MU.state.cur.view, spec = window.MU.state.cur.task.answer, inp = v.inputs;
        const grp = g => inp.filter(x => x.dataset.group === g);
        const fill = (g, str, right) => { const arr = grp(g); const off = right ? arr.length - str.length : 0; for (let k = 0; k < str.length; k++) { arr[off + k].value = str[k]; arr[off + k].dispatchEvent(new Event('input')); } };
        let neg = false; if (s[0] === '−') { neg = true; s = s.slice(1); }
        if (neg) document.querySelector('.sign-btn').click();
        if (spec.kind === 'int') fill('a', s, true);
        else if (spec.kind === 'dec') { const [a, b] = s.split(','); fill('a', a, true); if (b) fill('b', b, false); }
        else if (spec.kind === 'frac') { if (s.includes('/')) { const [z, n] = s.split('/'); fill('b', z, true); fill('c', n, true); } else fill('a', s, true); }
      }, s);
    }
    await p.screenshot({ path: out + `/2${i}-input-${id}.png`, fullPage: true });
    await p.click('#b-check');
    await p.click('#rate-chips .chip:nth-child(' + (1 + i % 3) + ')');
    if (i === 2) await p.fill('#f-comment', 'Das Erweitern war schwierig.');
    await p.screenshot({ path: out + `/3${i}-checked-${id}.png`, fullPage: true });
  }
  await p.click('#b-end');
  await p.screenshot({ path: out + '/40-end.png', fullPage: true });
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#b-pdf')]);
  await dl.saveAs(out + '/bericht.pdf');
  console.log('PDF:', dl.suggestedFilename());
  const [dl2] = await Promise.all([p.waitForEvent('download'), p.click('#b-kid')]);
  await dl2.saveAs(out + '/lernstand.pdf'); console.log('PDF:', dl2.suggestedFilename());
  await p.screenshot({ path: out + '/41-end-saved.png', fullPage: true });
  console.log('Fehler in der Konsole:', errors.length ? errors : 'keine');
  await b.close();
})();
