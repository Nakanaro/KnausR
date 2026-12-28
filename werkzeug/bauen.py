"""Baut index.html und sw.js der PWA aus der HTML-Datei des Claude-Artefakts.
Aufruf: python3 werkzeug/bauen.py pfad/zum/artefakt.html"""
import hashlib, pathlib, re, sys
W = pathlib.Path(__file__).resolve().parent.parent
s = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')
def r(a, b):
    global s
    if s.count(a) != 1: sys.exit(f'Stelle nicht eindeutig gefunden ({s.count(a)}x): {a[:80]}')
    s = s.replace(a, b)
s = re.sub(r'<link rel="artifact-thumbnail"[^>]*>\n?', '', s)
s, n = re.subn(r'<meta name="claude:search"[^>]*>', '<meta name="description" content="KnausR ist ein Haushaltsbuch fürs Handy mit Monatsübersicht, Budget und Belegen.">', s)
if n != 1: sys.exit('Beschreibung nicht gefunden')
r('<meta name="viewport" content="width=device-width,initial-scale=1">', '''<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="KnausR"><meta name="robots" content="noindex">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#070f26" media="(prefers-color-scheme:dark)">
<style>nav{padding-bottom:env(safe-area-inset-bottom)}#band{padding-top:calc(6px + env(safe-area-inset-top))!important}body{padding-bottom:calc(92px + env(safe-area-inset-bottom))!important}</style>''')
r('Belege auslesen geht nur, wenn du die App angemeldet in Claude öffnest.', 'Das Auslesen per Foto kommt in einem späteren Schritt. Bis dahin tippst du Belege von Hand ein.')
i = s.rindex('<script>\n{')
s = s[:i] + '<script src="shim.js"></script>\n<script type="module" src="cloud.js"></script>\n' + s[i:]
(W / 'index.html').write_text(s, encoding='utf-8')
h = hashlib.sha256(s.encode())
for f in ('shim.js', 'cloud.js', 'manifest.webmanifest'): h.update((W / f).read_bytes())
(W / 'sw.js').write_text((W / 'werkzeug/sw.vorlage.js').read_text(encoding='utf-8').replace('__STAND__', h.hexdigest()[:10]), encoding='utf-8')
print('Fertig, Stand', h.hexdigest()[:10])
