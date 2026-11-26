/* Mathe-Übungsplatz: Ablauf der Übungsrunde. Alles bleibt im Browser, nichts wird gespeichert oder gesendet. */
(function () {
  'use strict';
  var MU = window.MU, $ = function (id) { return document.getElementById(id); };
  var S = { name: '', klasse: '', grade: 5, chapter: null, sub: 'mix', start: null, end: null, log: [], saved: true, cur: null, lastTopic: null };
  var STATUS_TEXT = { richtig: 'richtig', falsch: 'falsch', 'nicht-gekuerzt': 'Wert richtig, nicht gekürzt', uebersprungen: 'übersprungen' };
  MU.STATUS_TEXT = STATUS_TEXT;

  $('f-version').textContent = 'Version ' + MU.CONFIG.version;

  /* ---------- Startseite ---------- */
  function chaptersOf(grade) { return Object.keys(MU.chapters).map(function (k) { return MU.chapters[k]; }).filter(function (c) { return c.grade === grade; }); }
  function fillGrades() {
    var seg = $('grade-seg'); seg.innerHTML = '';
    [5, 6].forEach(function (g) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Klasse ' + g; b.setAttribute('aria-pressed', String(g === S.grade));
      b.addEventListener('click', function () { S.grade = g; fillGrades(); fillChapters(); });
      seg.appendChild(b);
    });
  }
  function fillChapters() {
    var sel = $('f-chapter'); sel.innerHTML = '';
    chaptersOf(S.grade).forEach(function (c) { var o = document.createElement('option'); o.value = c.grade + '-' + c.code; o.textContent = c.name; sel.appendChild(o); });
    fillSubs();
  }
  function fillSubs() {
    var ch = MU.chapters[$('f-chapter').value], sel = $('f-sub'); sel.innerHTML = '';
    var o = document.createElement('option'); o.value = 'mix'; o.textContent = 'Alle Themen gemischt'; sel.appendChild(o);
    ch.subs.forEach(function (t) { var p = document.createElement('option'); p.value = t.key; p.textContent = t.name; sel.appendChild(p); });
  }
  $('f-chapter').addEventListener('change', fillSubs);
  fillGrades(); fillChapters();

  $('start-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('f-name').value.trim(), kl = $('f-class').value.trim(), err = $('start-err');
    if (!name || !kl) { err.textContent = !name ? 'Trage dein Kürzel ein.' : 'Trage deine Klasse ein.'; err.hidden = false; (!name ? $('f-name') : $('f-class')).focus(); return; }
    err.hidden = true;
    S.name = name; S.klasse = kl; S.chapter = MU.chapters[$('f-chapter').value]; S.sub = $('f-sub').value;
    if (!S.start) S.start = new Date();
    $('topmeta').textContent = S.name + ' · Klasse ' + S.klasse;
    show('screen-task'); nextTask();
  });

  function show(id) { ['screen-start', 'screen-task', 'screen-end'].forEach(function (s) { $(s).hidden = s !== id; }); window.scrollTo(0, 0); }

  /* ---------- Aufgaben ---------- */
  function randomSeed() {
    try { var a = new Uint16Array(1); window.crypto.getRandomValues(a); return a[0]; } catch (e) { return Math.floor(Math.random() * 65536); }
  }
  function pickTopic() {
    var subs = S.chapter.subs;
    if (S.sub !== 'mix') return MU.topicByKey(S.sub);
    var t; do { t = subs[Math.floor(Math.random() * subs.length)]; } while (subs.length > 1 && t === S.lastTopic);
    return t;
  }
  function kSize() { var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--k')); return v || 28; }
  function maxCols() { var w = $('screen-task').clientWidth - 38; return Math.max(10, Math.floor(w / kSize())); }

  function nextTask() {
    var topic = pickTopic(); S.lastTopic = topic;
    var task = MU.makeTask(topic, randomSeed());
    S.cur = { task: task, tips: 0, done: false, choice: null, entry: null };
    $('t-topic').innerHTML = '<b>' + MU.rich(topic.name) + '</b> · ' + MU.rich(S.chapter.name);
    var n = S.log.length + 1, ok = S.log.filter(function (e) { return e.status === 'richtig'; }).length;
    $('t-count').textContent = 'Aufgabe ' + n + (S.log.length ? ' · ' + ok + ' von ' + S.log.length + ' richtig' : '');
    $('t-text').innerHTML = MU.rich(task.text);
    $('t-id').textContent = task.id;
    $('t-hints').innerHTML = ''; $('t-msg').hidden = true; $('t-msg').className = 'feedback';
    $('t-after').hidden = true; $('t-actions').hidden = false;
    $('b-tip1').disabled = false; $('b-tip2').disabled = true; $('b-check').disabled = false;
    $('t-solution').open = false; $('f-comment').value = ''; $('comment-field').hidden = true;
    Array.prototype.forEach.call(document.querySelectorAll('#rate-chips .chip'), function (c) { c.setAttribute('aria-pressed', 'false'); });
    var sheetBox = $('t-sheet'); sheetBox.innerHTML = '';
    var choices = $('t-choices'); choices.innerHTML = ''; choices.hidden = true;
    S.cur.view = null;
    if (task.lines.length) {
      var view = MU.renderSheet(task.lines, { spec: task.answer, maxCols: maxCols(), onEnter: check, onChange: clearMsg });
      sheetBox.appendChild(view.el); S.cur.view = view;
      setTimeout(function () { if (window.matchMedia('(pointer: fine)').matches) view.focusFirst(); }, 30);
    }
    if (task.answer.kind === 'choice') {
      choices.hidden = false;
      task.answer.options.forEach(function (opt, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'choice'; b.innerHTML = MU.rich(opt); b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          if (S.cur.done) return;
          S.cur.choice = i; clearMsg();
          Array.prototype.forEach.call(choices.children, function (c, j) { c.setAttribute('aria-pressed', String(j === i)); });
        });
        choices.appendChild(b);
      });
    }
  }
  function clearMsg() { if (!S.cur.done) $('t-msg').hidden = true; }
  function msg(text, cls) { var m = $('t-msg'); m.innerHTML = text; m.className = 'feedback ' + cls; m.hidden = false; }

  function tip(k) {
    if (S.cur.done) return;
    var task = S.cur.task;
    if (S.cur.tips >= k) return;
    S.cur.tips = k;
    var p = document.createElement('p'); p.className = 'hint'; p.innerHTML = '<b>Tipp ' + k + ':</b> ' + MU.rich(task.hints[k - 1]);
    $('t-hints').appendChild(p);
    $('b-tip' + k).disabled = true; if (k === 1) $('b-tip2').disabled = false;
  }
  $('b-tip1').addEventListener('click', function () { tip(1); });
  $('b-tip2').addEventListener('click', function () { tip(2); });

  function check() {
    if (S.cur.done) return;
    var task = S.cur.task, spec = task.answer, res;
    res = spec.kind === 'choice' ? MU.checkAnswer(spec, { choice: S.cur.choice }) : MU.checkAnswer(spec, S.cur.view.getRaw());
    if (res.status === 'leer' || res.status === 'ungueltig') { msg(MU.rich(res.msg), 'warn'); return; }
    finish(res.status, res.given, res.msg, res);
  }
  function finish(status, given, extra, res) {
    var task = S.cur.task, spec = task.answer;
    S.cur.done = true; S.saved = false;
    if (S.cur.view) S.cur.view.disable();
    var right = MU.answerText(spec);
    if (status === 'richtig') msg('Richtig! Vergleiche deinen Rechenweg im Heft mit dem Lösungsweg.', 'ok');
    else if (status === 'nicht-gekuerzt') msg(MU.rich(extra) + ' Vollständig gekürzt: ' + MU.rich(toRich(right)) + '.', 'warn');
    else if (status === 'falsch') msg((extra ? MU.rich(extra) + ' ' : 'Leider nicht richtig. ') + 'Richtig ist: ' + MU.rich(toRich(right)) + '. Schau dir den Lösungsweg an.', 'bad');
    else msg('Übersprungen. Richtig wäre: ' + MU.rich(toRich(right)) + '.', 'warn');
    if (spec.kind === 'choice') {
      Array.prototype.forEach.call($('t-choices').children, function (c, j) {
        c.disabled = true;
        if (j === spec.correct) c.classList.add('correct'); else if (j === S.cur.choice) c.classList.add('wrong');
      });
    }
    var body = $('t-solution-body'); body.innerHTML = '';
    task.solution.forEach(function (st) {
      var d = document.createElement('div'); d.className = 'sol-step';
      if (st.text) { var p = document.createElement('p'); p.innerHTML = MU.rich(st.text); d.appendChild(p); }
      if (st.col) d.appendChild(MU.renderColumn(st.col));
      if (st.lines && st.lines.length) d.appendChild(MU.renderSheet(st.lines, { maxCols: maxCols() - 1 }).el);
      body.appendChild(d);
    });
    S.cur.entry = { nr: S.log.length + 1, id: task.id, topic: task.topic.name, chapter: S.chapter.name, grade: task.topic.grade, status: status, tips: S.cur.tips, rating: '', comment: '', given: given || '', correct: right, kind: spec.kind, topicKey: task.topic.key, pattern: MU.errorPattern(spec, res) };
    S.log.push(S.cur.entry);
    $('t-actions').hidden = true; $('t-after').hidden = false;
    $('t-solution').open = true;
  }
  function toRich(s) { return s.replace(/(\d+) (\d+)\/(\d+)/g, '[$1 $2/$3]').replace(/(^|[^\d\[ ])(\d+)\/(\d+)/g, '$1[$2/$3]').replace(/^(\d+)\/(\d+)/, '[$1/$2]'); }
  $('b-check').addEventListener('click', check);
  $('b-skip').addEventListener('click', function () { if (!S.cur.done) finish('uebersprungen', ''); });

  Array.prototype.forEach.call(document.querySelectorAll('#rate-chips .chip'), function (c) {
    c.addEventListener('click', function () {
      var on = c.getAttribute('aria-pressed') !== 'true';
      Array.prototype.forEach.call(document.querySelectorAll('#rate-chips .chip'), function (o) { o.setAttribute('aria-pressed', 'false'); });
      c.setAttribute('aria-pressed', String(on));
      if (S.cur.entry) S.cur.entry.rating = on ? c.dataset.v : '';
      showComment(on && c.dataset.v !== 'leicht');
    });
  });
  /* Das Textfeld erscheint nur bei „mittel“ oder „schwer“ */
  function showComment(show) {
    $('comment-field').hidden = !show;
    if (S.cur && S.cur.entry) S.cur.entry.comment = show ? $('f-comment').value.trim() : '';
  }
  MU.showComment = showComment;
  $('f-comment').addEventListener('input', function () { if (S.cur.entry) S.cur.entry.comment = $('f-comment').value.trim(); });
  $('b-next').addEventListener('click', function () { nextTask(); window.scrollTo(0, 0); });

  /* ---------- Ende ---------- */
  $('b-end').addEventListener('click', function () {
    if (!S.log.length && !S.cur.done) { show('screen-start'); return; }
    S.end = new Date(); showEnd();
  });
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function dot(level) { return '<span class="dot ' + level + '" aria-hidden="true"></span>'; }
  function analysisHTML(a) {
    var k = MU.kidView(a), h = '<h2>Dein Lernstand</h2>';
    function list(items) { return '<ul class="practice">' + items.join('') + '</ul>'; }
    if (k.strong.length) h += '<h3>Das kannst du schon</h3>' + list(k.strong.map(function (n) { return '<li>' + dot('sicher') + '<span>' + esc(n) + '</span></li>'; }));
    function links(ls) {
      if (!ls.length) return '';
      return '<span class="links">' + ls.map(function (l) {
        return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + (l.kind === 'video' ? 'Video: ' + esc(l.title) : 'Erklärseite bei Serlo') + '</a>';
      }).join('') + '</span>';
    }
    if (k.next.length) {
      h += '<h3>Das übst du als Nächstes</h3>' + list(k.next.map(function (x) { return '<li>' + dot(x.level) + '<span><b>' + esc(x.name) + ':</b> ' + esc(x.text) + links(x.links) + '</span></li>'; }));
      if (k.next.some(function (x) { return x.links.length; })) h += '<p class="small">Die Links öffnen fremde Seiten in einem neuen Fenster. Die Videos liegen auf YouTube, dort läuft auch Werbung.</p>';
    }
    if (k.tips.length || k.self.length) h += '<h3>Tipps für dich</h3>' + list(k.tips.concat(k.self).map(function (t) { return '<li>' + dot('muster') + '<span>' + esc(t) + '</span></li>'; }));
    if (k.few.length) h += '<p class="small">Dazu hast du noch zu wenige Aufgaben gemacht, um es einzuschätzen: ' + esc(k.few.join(', ')) + '. Ab ' + MU.RULES.minTasks + ' Aufgaben pro Thema gibt es eine Einschätzung.</p>';
    if (!k.strong.length && !k.next.length && !k.few.length) h += '<p class="small">Noch keine Einschätzung möglich.</p>';
    return h;
  }
  function showEnd() {
    var n = S.log.length, ok = S.log.filter(function (e) { return e.status === 'richtig'; }).length, tips = S.log.reduce(function (a, e) { return a + e.tips; }, 0);
    $('e-stats').innerHTML = '<div class="stat"><b>' + n + '</b><span>Aufgaben</span></div><div class="stat"><b>' + ok + '</b><span>richtig</span></div><div class="stat"><b>' + tips + '</b><span>Tipps genutzt</span></div>';
    $('e-analysis').innerHTML = analysisHTML(MU.analyze(S.log));
    var rows = '<thead><tr><th>Nr.</th><th>Thema</th><th>Ergebnis</th><th>Tipps</th><th>Einschätzung</th><th>Aufgaben-ID</th></tr></thead><tbody>';
    S.log.forEach(function (e) {
      var cls = e.status === 'richtig' ? 'ok' : e.status === 'falsch' ? 'bad' : e.status === 'uebersprungen' ? 'skip' : 'warn';
      rows += '<tr><td>' + e.nr + '</td><td>' + MU.rich(e.topic) + '</td><td><span class="pill ' + cls + '">' + STATUS_TEXT[e.status] + '</span></td><td>' + e.tips + '</td><td>' + (e.rating || '–') + '</td><td class="mono">' + e.id + '</td></tr>';
    });
    $('e-table').innerHTML = rows + '</tbody>';
    $('e-saved').hidden = true; $('e-confirm').hidden = true;
    show('screen-end');
  }
  function saveWith(fn, okText, isTeacher) {
    var box = $('e-saved');
    function ok() { if (isTeacher) S.saved = true; box.hidden = false; box.className = 'feedback ok'; box.textContent = okText; }
    function fail(err) { box.hidden = false; box.className = 'feedback bad'; box.textContent = 'Die Datei konnte nicht gespeichert werden: ' + ((err && err.message) || err); }
    try { var r = fn(S); if (r && typeof r.then === 'function') r.then(ok, fail); else ok(); }
    catch (err) { fail(err); }
  }
  $('b-pdf').addEventListener('click', function () { saveWith(MU.saveReport, 'Der Bericht für die Lehrkraft wurde gespeichert. Die Datei beginnt mit „Bericht_fuer_Lehrkraft“. Gib sie deiner Lehrkraft.', true); });
  $('b-kid').addEventListener('click', function () { saveWith(MU.saveKidReport, 'Dein Lernstand wurde gespeichert. Die Datei beginnt mit „Mein_Lernstand“. Sie ist für dich und deine Eltern.', false); });
  $('b-continue').addEventListener('click', function () { S.end = null; show('screen-task'); if (S.cur.done) nextTask(); });
  $('b-new').addEventListener('click', function () { if (S.saved) newRound(); else $('e-confirm').hidden = false; });
  $('b-new-yes').addEventListener('click', newRound);
  $('b-new-no').addEventListener('click', function () { $('e-confirm').hidden = true; });
  function newRound() { S.log = []; S.start = null; S.end = null; S.saved = true; S.cur = null; show('screen-start'); }

  window.addEventListener('beforeunload', function (e) { if (S.log.length && !S.saved) { e.preventDefault(); e.returnValue = ''; } });
  MU.state = S;
})();
