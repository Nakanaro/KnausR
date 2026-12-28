# KnausR

Haushaltsbuch fürs Handy: Monatsübersicht, Budget, feste Posten und Belege.

- **App:** https://nakanaro.github.io/KnausR/
- **Oberfläche:** `index.html`, gebaut aus dem Claude-Artefakt mit `python3 werkzeug/bauen.py artefakt.html`
- **Anmeldung und Speicher:** Firebase (`cloud.js`). Dieses Repository enthält keine Haushaltsdaten.
- **Zugriff:** Regeln nach dem Muster in `firestore.rules`, die freigeschalteten Adressen stehen nur in der Firebase-Konsole.
