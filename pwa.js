/* Registrasi service worker + ajakan "Pasang Aplikasi" (Android/Chrome & panduan iOS) */
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('SW gagal didaftarkan:', e));
    });
  }

  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (isStandalone) return;

  const DISMISS_KEY = 'lp_install_dismissed';
  const dismissed = () => { try { return localStorage.getItem(DISMISS_KEY) === '1'; } catch (e) { return false; } };
  const remember = () => { try { localStorage.setItem(DISMISS_KEY, '1'); } catch (e) {} };

  function showBanner(message, actionLabel, onAction) {
    if (dismissed() || document.getElementById('lp-install-banner')) return;
    const el = document.createElement('div');
    el.id = 'lp-install-banner';
    el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:84px;z-index:60;background:#fff;border:1px solid #F4E3D9;border-radius:18px;box-shadow:0 8px 30px rgba(132,36,59,.18);padding:12px 14px;display:flex;align-items:center;gap:10px;font-family:Inter,system-ui,sans-serif;max-width:520px;margin:0 auto';
    el.innerHTML = '<img src="/icons/icon-192.png" alt="" style="width:40px;height:40px;border-radius:10px;flex:none">' +
      '<div style="flex:1;font-size:12px;line-height:1.35;color:#2D3748"><b style="color:#8B243B">Pasang LittlePlate</b><br>' + message + '</div>' +
      (actionLabel ? '<button id="lp-install-go" style="flex:none;background:#2E8B82;color:#fff;border:0;border-radius:12px;padding:8px 12px;font-size:12px;font-weight:700">' + actionLabel + '</button>' : '') +
      '<button id="lp-install-x" aria-label="Tutup" style="flex:none;background:none;border:0;font-size:18px;color:#94A3B8;padding:4px">✕</button>';
    document.body.appendChild(el);
    el.querySelector('#lp-install-x').onclick = () => { remember(); el.remove(); };
    const go = el.querySelector('#lp-install-go');
    if (go) go.onclick = () => { el.remove(); onAction && onAction(); };
  }

  // Android / Chrome / Edge
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    showBanner('Buka lebih cepat dari layar utama, tampil layar penuh.', 'Pasang', async () => {
      deferred.prompt();
      await deferred.userChoice.catch(() => {});
      deferred = null;
    });
  });
  window.addEventListener('appinstalled', () => { remember(); const b = document.getElementById('lp-install-banner'); if (b) b.remove(); });

  // iOS Safari: tidak ada prompt otomatis, tampilkan panduan
  const ua = navigator.userAgent;
  const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
  if (isIOS && isSafari) {
    window.addEventListener('load', () => setTimeout(() => showBanner('Ketuk ikon Bagikan, lalu pilih <b>Tambah ke Layar Utama</b>.', '', null), 3000));
  }
})();
