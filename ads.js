/* Ads are optional. A native/web provider must be explicitly connected and configured. */
(() => {
  let config = { enabled: false }, provider = null, completed = 0, lastShown = -Infinity, busy = false;
  const timed = (promise, ms) => new Promise((resolve, reject) => { const t = setTimeout(() => reject(new Error('ad timeout')), ms); Promise.resolve(promise).then(v => { clearTimeout(t); resolve(v); }, e => { clearTimeout(t); reject(e); }); });
  const ready = fetch('./ads-config.json').then(r => { if (!r.ok) throw new Error('config'); return r.json(); }).then(c => { config = c; }).catch(() => {});
  window.HalcyonAds = {
    register(adapter) { provider = adapter; },
    async completedRun() {
      completed++; await ready;
      if (!config.enabled || !provider || busy || !navigator.onLine) return false;
      if (completed % Math.max(1, config.interstitialEveryCompletedRuns || 3) || Date.now() - lastShown < (config.cooldownSeconds || 180) * 1000) return false;
      busy = true;
      try {
        // Providers preload during menus. A slow/missing ad never delays gameplay.
        const canShow = await timed(provider.isReady(config), 500);
        if (!canShow) return false;
        window.dispatchEvent(new Event('halcyon:adstart'));
        await provider.show(config);
        lastShown = Date.now(); return true;
      } catch { return false; }
      finally { busy = false; window.dispatchEvent(new Event('halcyon:adend')); }
    },
    async warmup() { await ready; if (config.enabled && provider && navigator.onLine) { try { await timed(provider.preload(config), 8000); } catch {} } },
    get enabled() { return config.enabled && !!provider; }
  };
})();
