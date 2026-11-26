/* Mathe-Übungsplatz: Lehrerbereich. Das Zugangswort ist eine Hürde, kein echter Schutz. */
(function () {
  'use strict';
  var MU = window.MU, $ = function (id) { return document.getElementById(id); };
  $('f-version').textContent = 'Version ' + MU.CONFIG.version;

  function unlock() { $('gate').hidden = true; $('area').hidden = false; }
  try { if (sessionStorage.getItem('mu-teacher') === MU.CONFIG.teacherHash) unlock(); } catch (e) { /* ohne Speicher: Zugangswort erneut eingeben */ }
  $('gate-form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (MU.pwHash($('pw').value) === MU.CONFIG.teacherHash) { try { sessionStorage.setItem('mu-teacher', MU.CONFIG.teacherHash); } catch (err) { /* ohne Speicher geht es auch */ } unlock(); }
    else { $('gate-err').hidden = false; $('pw').select(); }
  });

  /* Aufgabe über ID */
  $('id-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var p = MU.parseId($('id-in').value.toUpperCase()), out = $('id-out');
    out.innerHTML = '';
    if (!p) { $('id-err').hidden = false; return; }
    $('id-err').hidden = true;
    var t = MU.makeTask(p.topic, p.seed), ch = MU.chapters[p.topic.grade + '-' + p.topic.ch];
    var h = document.createElement('p'); h.className = 'small'; h.innerHTML = '<b>' + t.id + '</b> · Klasse ' + p.topic.grade + ' · ' + MU.rich(ch.name) + ' · ' + MU.rich(p.topic.name); out.appendChild(h);
    var tx = document.createElement('p'); tx.className = 'instruction'; tx.innerHTML = MU.rich(t.text); out.appendChild(tx);
    var cols = Math.max(10, Math.floor((out.clientWidth || 600) / 28));
    if (t.lines.length) { var v = MU.renderSheet(t.lines, { spec: t.answer, maxCols: cols }); v.disable(); out.appendChild(v.el); }
    if (t.answer.kind === 'choice') {
      var ul = document.createElement('ul'); t.answer.options.forEach(function (o, i) { var li = document.createElement('li'); li.innerHTML = MU.rich(o) + (i === t.answer.correct ? ' <span class="pill ok">richtig</span>' : ''); ul.appendChild(li); }); out.appendChild(ul);
    }
    var a = document.createElement('p'); a.className = 'feedback ok'; a.innerHTML = 'Lösung: ' + MU.rich(MU.answerText(t.answer).replace(/(\d+) (\d+)\/(\d+)/g, '[$1 $2/$3]').replace(/(^|[^\d\[ ])(\d+)\/(\d+)/g, '$1[$2/$3]')); out.appendChild(a);
    t.hints.forEach(function (hint, i) { var p2 = document.createElement('p'); p2.className = 'hint'; p2.innerHTML = '<b>Tipp ' + (i + 1) + ':</b> ' + MU.rich(hint); out.appendChild(p2); });
    var d = document.createElement('details'); d.className = 'solution'; d.open = true; d.innerHTML = '<summary>Lösungsweg</summary>';
    t.solution.forEach(function (st) {
      var s = document.createElement('div'); s.className = 'sol-step';
      if (st.text) { var q = document.createElement('p'); q.innerHTML = MU.rich(st.text); s.appendChild(q); }
      if (st.col) s.appendChild(MU.renderColumn(st.col));
      if (st.lines && st.lines.length) s.appendChild(MU.renderSheet(st.lines, { maxCols: cols - 1 }).el);
      d.appendChild(s);
    });
    out.appendChild(d);
    $('fb-id').value = t.id;
  });

  /* Rückmeldung per E-Mail */
  $('fb-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var txt = $('fb-text').value.trim();
    if (!txt) { $('fb-err').hidden = false; return; }
    $('fb-err').hidden = true;
    var id = $('fb-id').value.trim().toUpperCase(), kind = $('fb-kind').value;
    var subject = 'Mathe-Übungsplatz: ' + kind + (id ? ' (' + id + ')' : '');
    var body = 'Art: ' + kind + '\nAufgaben-ID: ' + (id || '-') + '\nApp-Version: ' + MU.CONFIG.version + '\nBrowser: ' + navigator.userAgent + '\n\nBeschreibung:\n' + txt + '\n';
    $('fb-addr').textContent = MU.CONFIG.feedbackMail;
    $('fb-mailtext').textContent = 'An: ' + MU.CONFIG.feedbackMail + '\nBetreff: ' + subject + '\n\n' + body;
    $('fb-out').hidden = false;
    var a = document.createElement('a');
    a.href = 'mailto:' + MU.CONFIG.feedbackMail + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    document.body.appendChild(a); a.click(); a.remove();
  });

  /* KI-Prompts */
  var PROMPTS = [
    ['Überblick über die Klasse', 'Du bist eine erfahrene Mathematiklehrkraft. Im Anhang findest du Übungsberichte meiner Klasse aus der App „Mathe-Übungsplatz“. Jeder Bericht enthält am Ende einen Abschnitt „Daten für die Auswertung“ mit einer Zeile pro Aufgabe. Die Spalten sind durch Semikolon getrennt. Die Schülerinnen und Schüler sind nur mit Kürzeln angegeben.\n\nBitte werte alle Berichte gemeinsam aus:\n1. Erstelle eine Tabelle mit einer Zeile pro Kürzel: Anzahl Aufgaben, Anzahl richtig, Anteil richtig in Prozent, Anzahl genutzter Tipps und Anzahl der Aufgaben mit der Einschätzung „schwer“.\n2. Nenne die drei Themen mit den meisten falschen oder übersprungenen Aufgaben, jeweils mit Anzahl.\n3. Fasse die freiwilligen Kommentare zusammen.\n4. Schlage zwei konkrete Übungsschwerpunkte für die nächste Stunde vor und begründe sie mit den Daten.\n\nErfinde keine Daten. Wenn Angaben fehlen oder unklar sind, schreibe das dazu.'],
    ['Gruppen für differenziertes Üben', 'Im Anhang sind Übungsberichte aus der App „Mathe-Übungsplatz“. Nutze den Abschnitt „Daten für die Auswertung“ in jedem Bericht.\n\nTeile die Kürzel für die nächste Übungsphase in drei Gruppen ein: „Grundlagen festigen“, „Sicher üben“ und „Weiterdenken“. Berücksichtige dabei den Anteil richtiger Aufgaben, die Zahl der genutzten Tipps und die Selbsteinschätzung. Begründe jede Zuordnung in einem Satz mit den Daten und nenne pro Gruppe das Thema, das am meisten Übung braucht.\n\nErfinde keine Daten.'],
    ['Typische Fehler finden', 'Im Anhang sind Übungsberichte aus der App „Mathe-Übungsplatz“. Nutze den Abschnitt „Daten für die Auswertung“.\n\nVergleiche bei allen falschen Aufgaben die Spalte „Eingabe“ mit der Spalte „Loesung“. Welche typischen Fehlermuster erkennst du, zum Beispiel Vorzeichenfehler, nicht gekürzte Brüche, falsch gesetztes Komma oder Fehler bei Überträgen? Gib zu jedem Muster an, wie oft es vorkommt, und nenne ein bis zwei Beispiele mit Aufgaben-ID.\n\nWenn sich ein Fehler nicht eindeutig zuordnen lässt, schreibe „unklar“. Erfinde keine Daten.'],
    ['Selbsteinschätzung und Ergebnis vergleichen', 'Im Anhang sind Übungsberichte aus der App „Mathe-Übungsplatz“. Nutze den Abschnitt „Daten für die Auswertung“.\n\nVergleiche für jedes Kürzel die Selbsteinschätzung („leicht“, „mittel“, „schwer“) mit dem Ergebnis. Wer schätzt sich deutlich zu gut ein (oft „leicht“, aber falsch)? Wer schätzt sich zu schlecht ein (oft „schwer“, aber richtig)? Gib eine kurze Liste mit Kürzel und Begründung aus.\n\nErfinde keine Daten.']
  ];
  var box = $('prompts');
  PROMPTS.forEach(function (p, i) {
    var w = document.createElement('div'); w.style.display = 'flex'; w.style.flexDirection = 'column'; w.style.gap = '8px';
    w.innerHTML = '<h3 style="margin:0;font-size:1rem">' + (i + 1) + '. ' + p[0] + '</h3><pre class="prompt" id="prompt-' + i + '"></pre><div class="copy-row"><button class="btn" type="button" data-copy="prompt-' + i + '">Prompt kopieren</button></div>';
    box.appendChild(w); $('prompt-' + i).textContent = p[1];
  });

  /* Kopieren */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]'); if (!b) return;
    var el = $(b.getAttribute('data-copy')), text = el.textContent, old = b.textContent;
    function done(ok) { b.textContent = ok ? 'Kopiert' : 'Bitte markieren und kopieren'; setTimeout(function () { b.textContent = old; }, 1800); }
    function select() { var r = document.createRange(); r.selectNodeContents(el); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { select(); done(false); });
    else { select(); done(false); }
  });
})();
