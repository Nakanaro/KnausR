// Verbindet die App-Oberfläche (index.html) mit Firebase. Muss vor dem App-Skript laden.
(() => {
  let fertig;
  window.KNAUSR = { db: new Promise(r => { fertig = r; }) };
  window.KNAUSR.bereit = db => fertig(db);
  const speichern = async ({ filename, data }) => {
    const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
    const a = Object.assign(document.createElement('a'), { href: url, download: filename });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return { status: 'saved' };
  };
  window.KNAUSR.speichern = speichern;
  window.claude = { use: async name => name === 'db' ? window.KNAUSR.db : name === 'sample' ? window.KNAUSR.beleg : name === 'downloads' ? { save: speichern } : null };
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(console.error));
})();
