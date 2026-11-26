const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const out = process.argv[2] || '/tmp/claude-0/shots';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 820, height: 1000 } });
  const errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../app/lehrer.html'));
  await p.fill('#pw', 'falsch'); await p.click('#gate-form button'); console.log('falsches Wort, Bereich sichtbar:', await p.isVisible('#area'));
  // Zugangswort beim Aufruf übergeben: MU_PW=... node tools/e2e-teacher.js <Ordner>
  await p.fill('#pw', process.env.MU_PW || ''); await p.click('#gate-form button'); console.log('richtiges Wort, Bereich sichtbar:', await p.isVisible('#area'));
  await p.fill('#id-in', 'k6-br-03-7f2a'); await p.click('#id-form button');
  await p.screenshot({ path: out + '/50-teacher.png', fullPage: true });
  await p.fill('#fb-text', 'Test'); await p.click('#fb-form button');
  console.log('Mail-Text:', (await p.textContent('#fb-mailtext')).split('\n').slice(0, 3).join(' | '));
  await p.goto('file://' + path.resolve(__dirname, '../app/impressum.html'));
  await p.screenshot({ path: out + '/60-impressum.png', fullPage: true });
  console.log('Fehler:', errors.length ? errors : 'keine'); await b.close();
})();
