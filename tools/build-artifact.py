"""Baut die Testseite für Claude: index.html ohne Kopf, mit Speichern-Brücke für den PDF-Bericht.
Aufruf: python3 tools/build-artifact.py <Zielordner>"""
import re, shutil, sys, os
src = os.path.join(os.path.dirname(__file__), '..', 'app'); dst = sys.argv[1]
if os.path.exists(dst): shutil.rmtree(dst)
shutil.copytree(src, dst)
s = open(os.path.join(dst, 'index.html')).read()
title = re.search(r'<title>.*?</title>', s).group(0)
body = re.search(r'<body>(.*)</body>', s, re.S).group(1)
bridge = '''<script>
// Nur für die Vorschau in Claude: Der Bericht wird über den Speichern-Dialog der Vorschau angeboten.
MU.saveFile = async function (name, blob) {
  var d = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
  if (!d) throw new Error('In dieser Ansicht kann keine Datei gespeichert werden. Öffne die Seite im Browser auf claude.ai.');
  try { await d.save({ filename: name, data: blob }); }
  catch (e) { throw new Error(e && e.code === 'declined' ? 'Du hast das Speichern abgebrochen. Drücke noch einmal auf „PDF speichern“.' : ((e && e.message) || 'unbekannter Fehler')); }
};
</script>
'''
assert '<script src="js/app.js"></script>' in body
body = body.replace('<script src="js/app.js"></script>', bridge + '<script src="js/app.js"></script>')
open(os.path.join(dst, 'index.html'), 'w').write(title + '\n<link rel="stylesheet" href="css/style.css">\n' + body)
print('ok')
