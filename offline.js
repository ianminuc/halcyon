/* Installable, device-local edition. No account or ad request is required to play. */
(() => {
  const state = { phase: 'starting', ready: false, completed: 0, total: 0, error: '', installHint: '', supported: 'serviceWorker' in navigator && window.isSecureContext };
  const emit = () => window.dispatchEvent(new CustomEvent('halcyon:offline', { detail: { ...state } }));
  let registration, promptEvent;
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); promptEvent = event; emit(); });
  window.addEventListener('appinstalled', () => { state.installHint = '홈 화면에 추가됐어요'; promptEvent = null; emit(); });
  async function prepare() {
    if (!state.supported) { state.phase = 'unavailable'; state.error = '오프라인 저장은 HTTPS 주소에서 사용할 수 있어요'; emit(); return; }
    state.phase = 'saving'; state.error = ''; emit();
    try {
      registration = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      const first = !registration.active && (registration.installing || registration.waiting);
      await Promise.race([navigator.serviceWorker.ready, new Promise((_, reject) => first && first.addEventListener('statechange', () => { if (first.state === 'redundant') reject(new Error('저장하지 못했어요. 눌러서 다시 시도')); }))]);
      const worker = registration.active || navigator.serviceWorker.controller;
      if (!worker) throw new Error('저장 기능이 준비되지 않았어요');
      if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
      await new Promise((resolve, reject) => {
        const channel = new MessageChannel();
        channel.port1.onmessage = event => {
          const m = event.data || {};
          if (m.type === 'progress') { state.completed = m.completed; state.total = m.total; emit(); }
          if (m.type === 'ready') { channel.port1.close(); resolve(); }
          if (m.type === 'error') { channel.port1.close(); reject(new Error(m.message)); }
        };
        worker.postMessage({ type: 'PREPARE_OFFLINE' }, [channel.port2]);
      });
      state.phase = 'ready'; state.ready = true; emit();
    } catch (error) { state.phase = 'error'; state.ready = false; console.warn('offline', error); state.error = /[가-힣]/.test(error.message) ? error.message : '저장하지 못했어요. 눌러서 다시 시도'; emit(); }
  }
  async function install() {
    if (promptEvent) {
      const event = promptEvent; promptEvent = null; await event.prompt(); await event.userChoice; emit(); return;
    }
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    state.installHint = ios ? 'Safari의 공유 버튼 → 홈 화면에 추가 → 추가를 눌러주세요.' : '브라우저 메뉴에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 눌러주세요.';
    emit();
  }
  // A newer version took over while this page was open: show it as soon as no run is in progress.
  const hadWorker = !!navigator.serviceWorker?.controller;
  navigator.serviceWorker?.addEventListener('controllerchange', () => { if (hadWorker) window.dispatchEvent(new Event('halcyon:update')); });
  // A home-screen app often stays open in the background for days, so look for a new version on every return too.
  let checked = Date.now();
  document.addEventListener('visibilitychange', () => { if (document.hidden || !registration || Date.now() - checked < 30000) return; checked = Date.now(); registration.update().catch(() => {}); });
  navigator.serviceWorker?.addEventListener('message', event => { const m=event.data||{}; if(m.type==='progress'){state.completed=m.completed;state.total=m.total;emit();} });
  window.HalcyonOffline = { state, prepare, install, get installed() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } };
  window.HalcyonOffline.prepared = prepare();
})();
