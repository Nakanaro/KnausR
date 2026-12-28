// Anmeldung und Speicher über Firebase. Die Konfiguration ist öffentlich;
// geschützt werden die Daten durch die Firestore-Regeln (firestore.rules).
const V = 'https://www.gstatic.com/firebasejs/13.5.1/';
const CONFIG = {
  apiKey: 'AIzaSyCCQFMhfqFuccLX7gvWvl6oZdhezgIxsk8',
  authDomain: 'knausr.firebaseapp.com',
  projectId: 'knausr',
  storageBucket: 'knausr.firebasestorage.app',
  messagingSenderId: '589283468192',
  appId: '1:589283468192:web:f5859f9b0ace3b2c3c7ac5'
};
const WURZEL = 'haushalt/main/', SAMMLUNGEN = ['posten', 'kategorien', 'buchungen'];

const box = document.createElement('div');
box.id = 'login';
box.innerHTML = `<style>#login{position:fixed;inset:0;z-index:20;background:var(--bg);color:var(--ink);display:grid;place-content:center;justify-items:center;gap:16px;padding:24px;text-align:center}#login[hidden]{display:none}#login img{width:132px;height:132px;border-radius:30px}#login h2{font-size:32px;font-weight:800}#login p{max-width:32ch}</style>
<img src="icons/icon-192.png" alt=""><h2>KnausR</h2><p id="lt" role="status">Einen Moment …</p><button class="b p" id="lb" hidden>Mit Google anmelden</button><button class="b" id="la" hidden>Anderes Konto verwenden</button>`;
document.body.append(box);
const $ = id => document.getElementById(id);
const zeige = (text, anmelden, wechseln) => { box.hidden = false; $('lt').textContent = text; $('lb').hidden = !anmelden; $('la').hidden = !wechseln; };

let A, F, auth, fs, nutzer = null, verbunden = false;
try {
  const [app, a, f] = await Promise.all(['app', 'auth', 'firestore'].map(n => import(`${V}firebase-${n}.js`)));
  A = a; F = f;
  const fb = app.initializeApp(CONFIG);
  auth = a.getAuth(fb);
  auth.languageCode = 'de';
  fs = f.initializeFirestore(fb, { localCache: f.persistentLocalCache({ tabManager: f.persistentMultipleTabManager() }) });
} catch (e) {
  console.error(e);
  zeige('Die App konnte nicht vollständig geladen werden. Bitte prüfe deine Internetverbindung und öffne sie noch einmal.');
  throw e;
}

const fehler = e => ({ code: { 'resource-exhausted': 'resource_exhausted', unavailable: 'unavailable' }[e?.code] || e?.code || 'fehler', message: e?.message || '' });
// Firestore bestätigt erst, wenn der Server geantwortet hat. Offline liegt die Änderung
// schon sicher im Gerät und wird später übertragen, darum nicht endlos warten.
async function schreiben(p) {
  let spaet = false;
  p = p.catch(e => { if (spaet) hinweis('Eine Änderung wurde nicht gespeichert. Bitte prüfe sie noch einmal.'); throw fehler(e); });
  p.catch(() => {});
  await Promise.race([p, new Promise(r => setTimeout(r, navigator.onLine ? 4000 : 150))]);
  spaet = true;
}
function hinweis(t) {
  const d = Object.assign(document.createElement('p'), { className: 'warn', textContent: t });
  d.style.cssText = 'position:fixed;inset:12px 12px auto;z-index:19'; d.setAttribute('role', 'alert');
  document.body.append(d); setTimeout(() => d.remove(), 9000);
}
const db = {
  doc: pfad => ({ set: d => schreiben(F.setDoc(F.doc(fs, WURZEL + pfad), d)), delete: () => schreiben(F.deleteDoc(F.doc(fs, WURZEL + pfad))) }),
  collection: name => ({
    limit() { return this; }, // Die App braucht immer alle Einträge
    onSnapshot(weiter, falsch) {
      return F.onSnapshot(F.collection(fs, WURZEL + name), { includeMetadataChanges: true }, s => {
        weiter({ docs: s.docs, size: s.size, metadata: { fromCache: s.metadata.fromCache && s.size === 0 && navigator.onLine } });
      }, e => {
        console.error(e);
        if (e.code === 'permission-denied') zeige(`Das Konto ${nutzer?.email || ''} ist für dieses Haushaltsbuch nicht freigeschaltet.`, false, true);
        falsch?.(fehler(e));
      });
    }
  })
};

A.onAuthStateChanged(auth, u => {
  nutzer = u;
  document.querySelectorAll('claude-header').forEach(e => e.zeichnen?.());
  if (!u) return zeige('Melde dich an, um dein Haushaltsbuch zu öffnen.', true);
  box.hidden = true;
  if (!verbunden) { verbunden = true; window.KNAUSR.bereit(db); }
});
async function anmelden() {
  const p = new A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
  $('lb').disabled = true;
  try { await A.signInWithPopup(auth, p); }
  catch (e) {
    console.error(e);
    if (e.code === 'auth/popup-blocked') $('lt').textContent = 'Das Anmeldefenster wurde blockiert. Bitte erlaube Pop-ups für diese Seite.';
    else if (e.code === 'auth/network-request-failed') $('lt').textContent = 'Für die Anmeldung brauchst du Internet.';
    else if (!/closed|cancelled/.test(e.code)) $('lt').textContent = 'Die Anmeldung hat nicht geklappt. Bitte noch einmal versuchen.';
  } finally { $('lb').disabled = false; }
}
const abmelden = async () => { await A.signOut(auth); location.reload(); };
$('lb').onclick = anmelden;
$('la').onclick = abmelden;

// Bereich „Daten und Konto" unter „Mehr"
customElements.define('claude-header', class extends HTMLElement {
  connectedCallback() { this.zeichnen(); }
  zeichnen() {
    this.innerHTML = `<section style="margin-top:8px"><h2>Daten und Konto</h2><p class="mut" style="margin:6px 0 12px">Eine Sicherung enthält alle Posten, Belege und Kategorien. Bewahre sie gut auf.</p>
    <div class="row" style="flex-wrap:wrap"><button class="b" id="ds">Daten sichern</button><button class="b" id="dl">Sicherung laden</button><input type="file" id="dfile" accept=".json,application/json" hidden></div><p id="dt" role="status" style="margin-top:12px"></p>
    <div id="dj" class="row" style="flex-wrap:wrap;margin-top:8px" hidden><button class="b p" id="dok">Jetzt laden</button><button class="b" id="dno">Abbrechen</button></div>
    <p class="mut" id="dn" style="margin:20px 0 8px"></p><button class="b" id="dab">Abmelden</button></section>`;
    const q = id => this.querySelector('#' + id), t = x => { q('dt').textContent = x; };
    q('dn').textContent = nutzer ? 'Angemeldet als ' + nutzer.email : '';
    q('dab').onclick = abmelden;
    q('ds').onclick = async () => {
      try {
        const aus = { app: 'KnausR', version: 1, erstellt: new Date().toISOString() };
        for (const c of SAMMLUNGEN) aus[c] = Object.fromEntries((await F.getDocs(F.collection(fs, WURZEL + c))).docs.map(d => [d.id, d.data()]));
        const h = new Date(), p = n => String(n).padStart(2, '0');
        await window.KNAUSR.speichern({ filename: `KnausR-Sicherung-${h.getFullYear()}-${p(h.getMonth() + 1)}-${p(h.getDate())}.json`, data: new Blob([JSON.stringify(aus)], { type: 'application/json' }) });
        t('Sicherung erstellt.');
      } catch (e) { console.error(e); t('Die Sicherung hat nicht geklappt.'); }
    };
    q('dl').onclick = () => q('dfile').click();
    q('dno').onclick = () => { q('dj').hidden = true; t(''); };
    q('dfile').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      let d; try { d = JSON.parse(await f.text()); } catch { d = null; }
      const objekt = x => x && typeof x === 'object' && !Array.isArray(x);
      const liste = d?.app === 'KnausR' ? SAMMLUNGEN.flatMap(c => Object.entries(objekt(d[c]) ? d[c] : {}).filter(([k, v]) => /^[\w.~:@+-]{1,200}$/.test(k) && objekt(v)).map(([k, v]) => [c, k, v])) : [];
      if (!liste.length) return t('Das ist keine Sicherung von KnausR.');
      const n = c => liste.filter(x => x[0] === c).length;
      t(`Die Datei enthält ${n('posten')} Posten, ${n('buchungen')} Belege und ${n('kategorien')} geänderte Kategorien. Vorhandene Einträge mit derselben Kennung werden überschrieben.`);
      q('dj').hidden = false;
      q('dok').onclick = async () => {
        q('dok').disabled = true; t('Wird geladen …');
        try {
          for (let i = 0; i < liste.length; i += 400) {
            const b = F.writeBatch(fs);
            for (const [c, k, v] of liste.slice(i, i + 400)) b.set(F.doc(fs, WURZEL + c + '/' + k), v);
            await b.commit();
          }
          t(liste.length + ' Einträge geladen.'); q('dj').hidden = true;
        } catch (e) { console.error(e); t('Das Laden hat nicht geklappt. Bitte noch einmal versuchen.'); }
        q('dok').disabled = false;
      };
    };
  }
});
