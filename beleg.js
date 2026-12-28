// Liest Kassenbons direkt auf dem Gerät. Das Foto wird nirgendwohin geschickt.
// Die Texterkennung (Tesseract) wird erst beim ersten Beleg geladen.
(() => {
  const NPM = 'https://cdn.jsdelivr.net/npm/';
  const HAUPT = ['tesseract.js@7.0.0/dist/tesseract.min.js', 'sha384-2BQ3U3OdKOb0Uczxqr41I9UvZkzr4V9Hv8uSzMMZAlmhsFClvdZX5wi5fDCzG+tM'];
  const ARBEITER = ['tesseract.js@7.0.0/dist/worker.min.js', 'sha384-iUyp1FxLBc4DYaSwxT1/G6elMdSh3vvQffNSmMiySoXDpk2XfS9ZcM4RjPSiqiw3'];

  // ---------- Text -> Beleg ----------
  const LAEDEN = [
    [/\brewe\b/i, 'Rewe', 'lebensmittel'], [/\bedeka\b|e[ -]?center/i, 'Edeka', 'lebensmittel'], [/\baldi\b/i, 'Aldi', 'lebensmittel'],
    [/\blidl\b/i, 'Lidl', 'lebensmittel'], [/\bpenny\b/i, 'Penny', 'lebensmittel'], [/\bnetto\b(?=.*(marken|discount))|^netto\b(?!.*\d)/i, 'Netto', 'lebensmittel'],
    [/\bkaufland\b/i, 'Kaufland', 'lebensmittel'], [/\bnorma\b/i, 'Norma', 'lebensmittel'], [/\btegut\b/i, 'Tegut', 'lebensmittel'], [/\bglobus\b/i, 'Globus', 'lebensmittel'],
    [/\bdenn'?s\b/i, 'Denns', 'lebensmittel'], [/\balnatura\b/i, 'Alnatura', 'lebensmittel'], [/\bhit\b.*markt/i, 'Hit', 'lebensmittel'], [/b[äa]ckerei|backwerk|\bkamps\b/i, null, 'lebensmittel'],
    [/\bdm[ -]?(drogerie|markt|gmbh)|^\W*dm\W*$/i, 'dm', 'drogerie'], [/\brossmann\b/i, 'Rossmann', 'drogerie'], [/\bm[üu]ller\b.*(handel|drogerie)/i, 'Müller', 'drogerie'], [/apotheke/i, null, 'drogerie'],
    [/trinkgut|getr[äa]nke(markt|land|hoffmann|quelle)?/i, null, 'getraenke'],
    [/\baral\b/i, 'Aral', 'auto'], [/\bshell\b/i, 'Shell', 'auto'], [/\besso\b/i, 'Esso', 'auto'], [/\bjet\b.*tank/i, 'Jet', 'auto'], [/tankstelle/i, null, 'auto'],
    [/\bh ?& ?m\b/i, 'H&M', 'kleidung'], [/\bc ?& ?a\b/i, 'C&A', 'kleidung'], [/\bkik\b/i, 'KiK', 'kleidung'], [/\btakko\b/i, 'Takko', 'kleidung'], [/\bdeichmann\b/i, 'Deichmann', 'kleidung'],
    [/restaurant|pizzeria|gastst[äa]tte|\bimbiss\b|\bcaf[ée]\b|mcdonald|burger king/i, null, 'freizeit'],
    [/\bikea\b/i, 'Ikea', 'sonst'], [/\bobi\b/i, 'Obi', 'sonst'], [/\bbauhaus\b/i, 'Bauhaus', 'sonst'], [/\bhornbach\b/i, 'Hornbach', 'sonst'], [/\btoom\b/i, 'toom', 'sonst'], [/\baction\b/i, 'Action', 'sonst'], [/\btedi\b/i, 'TEDi', 'sonst'], [/\bwoolworth\b/i, 'Woolworth', 'sonst'],
  ];
  const WAREN = [
    [/zigar|tabak|marlboro|\bpall mall|\bl&m\b|\bheets\b|\bterea\b/i, 'tabak'],
    [/zahn(past|cr|b(ü|ue?)r)|shampoo|dusch|\bdeo\b|seife|waschm|sp(ü|ue?)l(m|i)|toilet|\bwc\b|k(ü|ue?)chenr|taschent|tempo\b|windel|pampers|creme(?! ?fraiche)\b.*(hand|gesicht)|rasier|weichsp|putz|reiniger|m(ü|ue?)llbeut|frischhalte|alufolie|backpapier|always|tampon|wattest/i, 'drogerie'],
    [/\bbier\b|pils|\bcola\b|fanta|sprite|limo|mineralw|wasser\b|\bsaft\b|saft$|schorle|eistee|energy|red bull|\bwein\b|sekt|vodka|wodka|\brum\b|\bgin\b|pfand|leergut/i, 'getraenke'],
  ];
  const SUMME = /^\W*(su[mnr]{1,4}e|gesamt(betrag|summe)?|zu zahlen|zahlbetrag|total|endbetrag|endsumme|rechnungsbetrag|betrag)\b/i;
  const ZWISCHEN = /zwischen|\bzw[. -]*s/i;
  const ENDE = /^\W*(geg(eben|\.)|bar\b|bargeld|r[üu]ckgeld|wechselgeld|ec[- ]|girocard|karte|kartenz|mastercard|visa|maestro|v[ -]?pay|kreditk|lastschrift|kontaktlos|apple ?pay|google ?pay|paypal|steuer|mwst|m\.?w\.?st|ust|k-u-n-d|kundenbeleg)/i;
  const WEG = /mwst|steuer|netto\b|brutto|\bust\b|r[üu]ckgeld|payback|punkte|bonus|coupon(s)? aktiv|\bdatum\b|uhrzeit|\btel\b|telefon|bon-?nr|beleg-?nr|kasse|filiale|kundenk|gespart|preisvorteil gesamt|\bpfand gesamt/i;
  const PREIS = /(?:^|[^\d,.])([-–—]?\s?\d{1,4}\s?[.,]\s?\d{2})\s*([-–—])?\s*(?:€|eur|e)?\s*(?:[a-d1-479*#]|[ab]w|\*[ab]|[a-d]\*)?\W{0,3}$/i;
  const zahl = (a, minus) => { const s = a.replace(/\s/g, '').replace(/[–—]/, '-').replace(',', '.'); const n = Number(s); return Number.isFinite(n) ? (minus ? -Math.abs(n) : n) : null; };
  const rund = n => Math.round(n * 100) / 100;
  const preis = z => { const t = z.match(PREIS); return t && { n: zahl(t[1], t[2]), i: t.index + t[0].indexOf(t[1]) }; };
  // Menge mal Einzelpreis: "2 Stk x 1,19", "0,512 kg x 2,99 EUR/kg", "2 * 1,19"
  const MENGE = /^\W*\d+(?:[.,]\d{1,3})?\s*(?:st(?:k|ck|\.|ück)?\.?|kg|g|l|pkg)?\s*[x×*]\s*\d+[.,]\s?\d{2}|\b(eur|€)\s*\/\s*(kg|l|st)/i;
  const schoen = n => n.replace(/\s*\b\d+[.,]\d{2}\s*[x×*]\s*\d+\s*$/i, '').replace(/^[^\p{L}\d]+|[^\p{L}\d%.)!]+$/gu, '').replace(/^\d{6,}\s*/, '').replace(/\s{2,}/g, ' ').trim();

  function deuten(texte, heute = new Date()) {
    const seiten = texte.map(t => t.split('\n').map(z => z.replace(/[|_„“"~]+/g, ' ').replace(/\s+/g, ' ').trim()).filter(z => z.length > 1));
    // Mehrere Fotos eines langen Bons überlappen sich oft: gleiche Preisfolge am Übergang nur einmal nehmen
    let zeilen = seiten[0] || [];
    for (const s of seiten.slice(1)) {
      const mit = l => l.map((z, i) => ({ i, p: preis(z)?.n })).filter(x => x.p != null), a = mit(zeilen), b = mit(s);
      let k = Math.min(a.length, b.length, 25);
      while (k > 1 && !b.slice(0, k).every((x, i) => x.p === a[a.length - k + i].p)) k--;
      zeilen = zeilen.concat(k > 1 ? s.slice(b[k - 1].i + 1) : s);
    }
    const alles = zeilen.join('\n');

    let laden = '', kat = 'lebensmittel';
    const oben = zeilen.slice(0, 12), treffer = LAEDEN.map(l => ({ l, i: oben.findIndex(z => l[0].test(z)) })).filter(x => x.i >= 0).sort((a, b) => a.i - b.i)[0]
      || LAEDEN.filter(l => l[1]).map(l => ({ l, i: zeilen.findIndex(z => l[0].test(z)) })).find(x => x.i >= 0);
    if (treffer) { kat = treffer.l[2]; laden = treffer.l[1] || schoen(zeilen[treffer.i]); }
    else laden = schoen(oben.find(z => (z.match(/\p{L}/gu) || []).length >= 4 && (z.match(/\p{L}/gu) || []).length > z.length * .6 && !preis(z)) || '');

    const spaetestens = +heute + 864e5; let datum = null;
    for (const t of alles.matchAll(/(?<!\d)([0-3]?\d)\s?[.,\-/]\s?([01]?\d)\s?[.,\-/]\s?(20\d\d|\d\d)(?!\d)/g)) {
      const j = +t[3] < 100 ? 2000 + +t[3] : +t[3], d = new Date(j, t[2] - 1, +t[1]);
      if (d.getDate() !== +t[1] || d.getMonth() !== t[2] - 1 || +d > spaetestens || +heute - d > 3 * 366 * 864e5) continue;
      datum = `${j}-${String(+t[2]).padStart(2, '0')}-${String(+t[1]).padStart(2, '0')}`; break;
    }
    if (!datum) for (const t of alles.matchAll(/(20\d\d)-(\d\d)-(\d\d)/g)) { const d = new Date(+t[1], t[2] - 1, +t[3]); if (d.getMonth() === t[2] - 1 && +d <= spaetestens && +heute - d < 3 * 366 * 864e5) { datum = t[0]; break; } }

    let summe = null, name = null; const artikel = []; let schluss = false;
    for (let i = 0; i < zeilen.length; i++) {
      const z = zeilen[i], p = preis(z);
      if (SUMME.test(z) && !ZWISCHEN.test(z)) {
        const q = p || (zeilen[i + 1] && /^\W*(eur|€)?\W*\d+[.,]\d{2}\W*(eur|€)?$/i.test(zeilen[i + 1]) ? preis(zeilen[i + 1]) : null);
        if (q && summe == null && !/steuer|mwst|netto/i.test(z)) summe = q.n;
        schluss ||= artikel.length > 0 || summe != null; continue;
      }
      if (ENDE.test(z) && artikel.length) schluss = true;
      if (schluss || ZWISCHEN.test(z)) { name = null; continue; }
      if (WEG.test(z)) continue;
      const mg = MENGE.test(z);
      if (mg) {
        // Preis dieser Zeile zählt nur, wenn der Artikel darüber noch keinen hatte
        const zahlen = z.match(/\d+[.,]\d{2}(?!\d)/g) || [];
        if (name && p && zahlen.length > 1) artikel.push({ name, betrag: p.n });
        name = null; continue;
      }
      if (!p || p.n == null) { name = /\p{L}{3}/u.test(z) && artikel.length + (name ? 1 : 0) >= 0 ? schoen(z) : null; continue; }
      const n = schoen(z.slice(0, p.i));
      if ((n.match(/\p{L}/gu) || []).length >= 2) artikel.push({ name: n, betrag: p.n });
      else if (name && Math.abs(p.n) < 1000 && !/^\W*eur/i.test(z)) artikel.push({ name, betrag: p.n });
      name = null;
    }
    // Ohne lesbare Summe: Kartenzahlung nehmen, sonst Artikel zusammenzählen
    const h = [], art = artikel.length ? rund(artikel.reduce((s, a) => s + a.betrag, 0)) : null;
    if (summe == null) { const k = zeilen.find(z => /girocard|karte|visa|mastercard|maestro|kreditk|\bec\b/i.test(z) && preis(z)); if (k) summe = preis(k).n; }
    if (summe == null && art > 0) { summe = art; h.push('Die Summe war nicht lesbar und ist aus den Artikeln zusammengezählt.'); }
    else if (summe != null && art != null && Math.abs(art - summe) > .004) h.push('Artikel und Summe passen nicht zusammen. Wahrscheinlich ist eine Zeile falsch gelesen.');
    if (summe == null && !artikel.length) return { beleg: false };
    const super_ = ['lebensmittel', 'sonst', 'getraenke'].includes(kat);
    return { beleg: true, laden, datum, summe, kat, unsicher: h.join(' '), artikel: artikel.map(a => ({ ...a, kat: (super_ && WAREN.find(w => w[0].test(a.name))?.[1]) || kat })) };
  }

  // ---------- Foto -> Text ----------
  // Sucht das helle Papier im Bild: größte helle Fläche in einer kleinen Fassung
  function papier(b) {
    const z = 260 / Math.max(b.naturalWidth, b.naturalHeight), w = Math.max(8, Math.round(b.naturalWidth * z)), h = Math.max(8, Math.round(b.naturalHeight * z));
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, V = new Uint8Array(w * h), H = new Array(256).fill(0);
    // Hellster Wert der Umgebung, damit die Schrift das Papier nicht zerteilt
    const G = Uint8Array.from({ length: w * h }, (_, i) => .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < w && Y < h) m = Math.max(m, G[Y * w + X]); } V[y * w + x] = m; H[m]++; }
    let sB = 0, nB = 0, best = -1, grenze = 128, dunkel = 0, hell = 0; const n = w * h, ges = H.reduce((s, k, i) => s + k * i, 0);
    for (let i = 0; i < 256; i++) { nB += H[i]; if (!nB) continue; const nF = n - nB; if (!nF) break; sB += i * H[i]; const a = sB / nB, f = (ges - sB) / nF, v = nB * nF * (a - f) ** 2; if (v > best) { best = v; grenze = i; dunkel = a; hell = f; } }
    if (hell - dunkel < 35) return null;
    const M = new Int32Array(n); let nr = 0, top = 0, topN = 0;
    for (let s = 0; s < n; s++) if (!M[s] && V[s] > grenze) { nr++; let k = 0; const st = [s]; M[s] = nr; while (st.length) { const p = st.pop(), x = p % w; k++; for (const q of [x && p - 1, x < w - 1 && p + 1, p - w, p + w]) if (q !== false && q >= 0 && q < n && !M[q] && V[q] > grenze) { M[q] = nr; st.push(q); } } if (k > topN) { topN = k; top = nr; } }
    if (topN < n * .1 || topN > n * .93) return null;
    const L = [], R = []; let y0 = h, y1 = 0, x0 = w, x1 = 0;
    for (let y = 0; y < h; y++) { let l = w, r = -1; for (let x = 0; x < w; x++) if (M[y * w + x] === top) { l = Math.min(l, x); r = x; } L[y] = l + 4; R[y] = r - 3; if (R[y] > L[y]) { y0 = Math.min(y0, y); y1 = y; x0 = Math.min(x0, L[y]); x1 = Math.max(x1, R[y]); } }
    y0 += 4; y1 -= 3;
    return x1 - x0 < 15 || y1 - y0 < 15 ? null : { z, L, R, x: x0 / z, y: y0 / z, w: (x1 - x0) / z, h: (y1 - y0) / z };
  }
  const flaeche = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) }), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; return [c, g]; };
  // Bei gerader Lage wechseln sich volle und leere Zeilen am deutlichsten ab
  function schieflage(c) {
    const z = Math.min(1, 700 / c.width), [k, g] = flaeche(c.width * z, c.height * z); g.drawImage(c, 0, 0, k.width, k.height);
    const d = g.getImageData(0, 0, k.width, k.height).data, P = []; for (let i = 0; i < d.length; i += 4) if (d[i] < 140) P.push([i / 4 % k.width, Math.floor(i / 4 / k.width)]);
    if (P.length < 200) return 0;
    const wert = a => { const t = Math.tan(a * Math.PI / 180), Z = new Float64Array(k.height * 2 + 400); for (const [x, y] of P) Z[Math.round(y + x * t) + 200]++; let s = 0; for (let i = 1; i < Z.length; i++) s += (Z[i] - Z[i - 1]) ** 2; return s; };
    let b = 0, m = wert(0) * 1.02; for (let a = -10; a <= 10; a += .5) { const v = wert(a); if (v > m) { m = v; b = a; } }
    for (const a of [b - .25, b + .25]) { const v = wert(a); if (v > m) { m = v; b = a; } }
    return b;
  }
  // Freistellen, Schatten ausgleichen, entrauschen, geraderücken
  async function aufbereiten(blob) {
    const url = URL.createObjectURL(blob);
    try {
      const b = new Image(); b.src = url; await b.decode();
      const p = papier(b), q = p || { x: 0, y: 0, w: b.naturalWidth, h: b.naturalHeight };
      const z = Math.min(2.5, 1300 / q.w, Math.sqrt(6e6 / (q.w * q.h))), [c, g] = flaeche(q.w * z, q.h * z), w = c.width, h = c.height;
      g.drawImage(b, q.x, q.y, q.w, q.h, 0, 0, w, h);
      const D = g.getImageData(0, 0, w, h), d = D.data, W = w + 1, I = new Float64Array(W * (h + 1));
      for (let y = 0; y < h; y++) for (let x = 0, s = 0; x < w; x++) { const k = (y * w + x) * 4; s += .3 * d[k] + .59 * d[k + 1] + .11 * d[k + 2]; I[(y + 1) * W + x + 1] = I[y * W + x + 1] + s; }
      const mittel = (x, y, r) => { const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1); return (I[y1 * W + x1] - I[y0 * W + x1] - I[y1 * W + x0] + I[y0 * W + x0]) / ((x1 - x0) * (y1 - y0)); };
      for (let y = 0; y < h; y++) {
        const ky = p && Math.min(p.L.length - 1, Math.round((q.y + y / z) * p.z)), l = p ? (p.L[ky] / p.z - q.x) * z : 0, r = p ? (p.R[ky] / p.z - q.x) * z : w;
        for (let x = 0; x < w; x++) { const k = (y * w + x) * 4, v = x < l || x > r ? 255 : Math.max(0, Math.min(255, (mittel(x, y, 1) / Math.max(mittel(x, y, 28), 1) - .5) * 700)); d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255; }
      }
      g.putImageData(D, 0, 0);
      const a = schieflage(c), [e, f] = flaeche(w + 60, h + 60 + Math.abs(Math.sin(a * Math.PI / 180)) * w);
      f.translate(e.width / 2, e.height / 2); f.rotate(a * Math.PI / 180); f.drawImage(c, -w / 2, -h / 2);
      return e;
    } finally { URL.revokeObjectURL(url); }
  }

  let bibliothek, arbeiter, fortschritt = () => {};
  const laden = () => bibliothek ||= new Promise((ok, nein) => {
    const s = Object.assign(document.createElement('script'), { src: NPM + HAUPT[0], integrity: HAUPT[1], crossOrigin: 'anonymous', onload: () => ok(window.Tesseract), onerror: () => { bibliothek = null; s.remove(); nein(Object.assign(Error('laden'), { code: 'offline' })); } });
    document.head.append(s);
  });
  const starten = () => arbeiter ||= (async () => {
    const T = await laden();
    let js; try { const r = await fetch(NPM + ARBEITER[0], { integrity: ARBEITER[1] }); if (!r.ok) throw 0; js = await r.blob(); } catch { throw Object.assign(Error('laden'), { code: 'offline' }); }
    const a = await T.createWorker('deu', 1, {
      workerPath: URL.createObjectURL(new Blob([js], { type: 'text/javascript' })), workerBlobURL: false,
      corePath: NPM + 'tesseract.js-core@7.0.0', langPath: NPM + '@tesseract.js-data/deu@1.0.0/4.0.0_best_int',
      logger: m => fortschritt(m), errorHandler: e => console.error(e),
    });
    await a.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1', user_defined_dpi: '300' });
    return a;
  })().catch(e => { arbeiter = null; throw e; });

  async function lesen(bilder, signal) {
    const zeig = t => { const e = document.getElementById('scanstand'); if (e) e.textContent = t; };
    const ab = () => { if (signal?.aborted) throw Object.assign(Error('abgebrochen'), { code: 'cancelled' }); };
    const stopp = new Promise((_, nein) => signal?.addEventListener('abort', () => nein(Object.assign(Error('abgebrochen'), { code: 'cancelled' })), { once: true }));
    stopp.catch(() => {});
    let nr = 0; zeig('Texterkennung wird geladen …');
    fortschritt = m => { if (m.status === 'recognizing text') zeig(`Foto ${nr} von ${bilder.length}: ${Math.round(m.progress * 100)} %`); };
    const arbeit = (async () => {
      const a = await starten(), texte = [];
      for (const b of bilder) { ab(); nr++; zeig(`Foto ${nr} von ${bilder.length} wird gelesen …`); texte.push((await a.recognize(await aufbereiten(b))).data.text); }
      ab();
      return deuten(texte);
    })();
    arbeit.catch(() => {});
    return Promise.race([arbeit, stopp]);
  }
  window.KNAUSR.beleg = { limits: async () => ({ images: true }), json: (_, o) => lesen(o.images, o.signal), deuten, aufbereiten };
})();
