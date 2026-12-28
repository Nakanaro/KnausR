// Meldet, wenn auf dem Server eine neuere Version liegt als die geöffnete.
(() => {
  const HIER = document.querySelector('meta[name="knausr-stand"]')?.content;
  const DATEIEN = ['./', 'index.html', 'shim.js', 'update.js', 'beleg.js', 'cloud.js', 'manifest.webmanifest'];
  let neu = null, zuletzt = 0;
  const leiste = document.createElement('div');
  leiste.id = 'neu'; leiste.hidden = true;
  leiste.innerHTML = `<style>body:has(#neu:not([hidden])){padding-bottom:calc(172px + env(safe-area-inset-bottom))!important}#neu{position:fixed;inset:auto 12px calc(80px + env(safe-area-inset-bottom));z-index:21;max-width:520px;margin:auto;display:flex;align-items:center;gap:12px;padding:10px 10px 10px 18px;border-radius:22px;background:var(--navy);color:#fff;box-shadow:0 6px 24px #0005}#neu[hidden]{display:none}#neu span{flex:1;font-weight:600;line-height:1.3}</style><span role="status"></span><button class="b p">Aktualisieren</button>`;
  const text = leiste.querySelector('span'), knopf = leiste.querySelector('button');
  document.body.append(leiste);

  // true = neue Version da, false = aktuell, null = nicht prüfbar (z. B. offline)
  async function pruefen() {
    zuletzt = Date.now();
    try {
      const r = await fetch('version.json?' + zuletzt, { cache: 'no-store' });
      if (!r.ok) return null;
      const { stand } = await r.json();
      if (!stand) return null;
      if (stand === HIER) { neu = null; leiste.hidden = true; return false; }
      if (neu !== stand) { neu = stand; text.textContent = 'Neue Version verfügbar'; }
      leiste.hidden = false;
      return true;
    } catch { return null; }
  }
  async function laden() {
    knopf.disabled = true; text.textContent = 'Wird aktualisiert …';
    try {
      // Alles am Zwischenspeicher vorbei holen, damit nach dem Neuladen nichts Altes übrig ist
      const s = await Promise.all(DATEIEN.map(async u => { const r = await fetch(u, { cache: 'reload' }); if (!r.ok) throw Error(u); return r.text(); }));
      if (!s[0].includes(neu)) throw Error('noch alt');
      navigator.serviceWorker?.getRegistration().then(r => r?.update()).catch(() => {});
      location.reload();
    } catch (e) {
      console.error(e);
      text.textContent = 'Das hat noch nicht geklappt. Bitte gleich noch einmal versuchen.'; knopf.disabled = false;
    }
  }
  knopf.onclick = laden;
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - zuletzt > 60000) pruefen(); });
  setInterval(() => { if (!document.hidden) pruefen(); }, 15 * 60000);
  pruefen();
  window.KNAUSR.update = { pruefen, stand: HIER };
})();
