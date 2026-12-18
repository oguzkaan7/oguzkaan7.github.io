// Site ölçümü: bu sayfa ne kadar süre açık kaldı, hangi oyuna bakıldı, hangi mağaza düğmesine basıldı.
// - Çerez yok, cihaza hiçbir şey yazılmaz. `kimlik` yalnız bu sayfa açılışı içindir: aynı açılıştan gelen iki bildirim
//   birleşsin diye bellekte üretilir, sayfa kapanınca yok olur; kişiyi ya da ikinci ziyaretini tanıtmaz.
// - "Beni izleme" (Do Not Track / Global Privacy Control) açık olan tarayıcıdan bir şey gönderilmez.
// - Alıcı: oyun panelinin sunucusu (oyun-paneli deposu, lib/ziyaret.mjs). Yalnız cglstudio.com'dan geleni kabul eder.
// - Gizlilik sayfalarında ve /brick69/c/ sayfasında kullanılmaz.
(function () {
  'use strict';

  var ADRES = 'https://oyun.cglstudio.com/ziyaret';
  var d = document, n = navigator, ua = n.userAgent || '';
  if (n.webdriver || n.globalPrivacyControl || n.doNotTrack === '1' || !n.sendBeacon || !window.crypto) return;

  var kimlik = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(12)), function (x) { return (x % 36).toString(36); }).join('');
  var saniye = 0, derin = 0, insan = false, bolumler = {}, olaylar = [], gonderim = 0, degisti = true;
  var sonHareket = Date.now();

  var cihaz = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && n.maxTouchPoints > 1) ? 'ios' : /Android/i.test(ua) ? 'android' : 'pc';

  // Nereden geldi: bağlantıdaki utm_source, yoksa uygulama içi tarayıcı, yoksa gelinen sitenin adı (adresin tamamı değil).
  function kaynak() {
    var k = new URLSearchParams(location.search).get('utm_source') || '';
    if (/^[a-z0-9_-]{1,30}$/i.test(k)) return k.toLowerCase();
    if (/musical_ly|BytedanceWebview|trill|TikTok/i.test(ua)) return 'tiktok';
    if (/Instagram/i.test(ua)) return 'instagram';
    try { return d.referrer ? new URL(d.referrer).hostname : ''; } catch (e) { return ''; }
  }

  // Sosyal medya gönderisinin kodu (bağlantıdaki utm_campaign, ör. 261218-bt): panel sonucu gönderi gönderi gösterir.
  function gonderi() {
    var g = new URLSearchParams(location.search).get('utm_campaign') || '';
    return /^\d{6}-[a-z0-9][a-z0-9-]{0,30}$/.test(g) ? g : '';
  }

  function saatDilimi() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; }
  }

  function gonder() {
    if (!degisti || gonderim >= 40) return;
    gonderim++;
    degisti = false;
    n.sendBeacon(ADRES, JSON.stringify({
      i: kimlik, p: location.pathname, s: saniye, y: derin, h: insan ? 1 : 0, b: bolumler, o: olaylar,
      k: kaynak(), g: gonderi(), z: saatDilimi(), l: (n.language || '').slice(0, 2), c: cihaz
    }));
  }

  function olay(parcalar) {
    if (olaylar.length >= 20) return;
    olaylar.push(parcalar.concat(saniye));
    degisti = true;
  }

  // Yalnız gerçek dokunuş, fare ve klavye hareketi sayılır; kaydırma olayını betikler de üretebildiği için sayılmaz.
  function hareket(e) {
    if (!e.isTrusted) return;
    sonHareket = Date.now();
    if (!insan) { insan = true; degisti = true; }
  }
  ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown'].forEach(function (t) {
    addEventListener(t, hareket, { passive: true, capture: true });
  });

  // Ekranın ortasında duran bölüm (ana sayfada oyun kartları; indirme sayfalarında tek bölüm olduğu için boş kalır)
  function ortadaki() {
    var l = d.querySelectorAll('article.game, .hero, .studio, .contact'), y = innerHeight / 2;
    for (var i = 0; i < l.length; i++) {
      var r = l[i].getBoundingClientRect();
      if (r.top <= y && r.bottom > y) return l[i].id || 'giris';
    }
    return '';
  }

  // Saniyede bir: sayfa görünüyorsa ve son 30 saniyede bir hareket olduysa süre işler (açık unutulan sekme sayılmaz).
  setInterval(function () {
    if (d.visibilityState !== 'visible' || Date.now() - sonHareket > 30000) return;
    saniye++;
    degisti = true;
    var boy = d.documentElement.scrollHeight;
    derin = Math.max(derin, boy ? Math.min(100, Math.round((scrollY + innerHeight) / boy * 100)) : 0);
    var b = ortadaki();
    if (b) bolumler[b] = (bolumler[b] || 0) + 1;
    // Sayfa kapanırken gönderilen bildirim bazen ulaşmıyor (denemede görüldü); arada da gönderilir ki ziyaret kaybolmasın.
    // Kapanış bildirimi gelmezse süre en çok 10 saniye (ilk dakikadan sonra 30) eksik kalır.
    if (saniye === 2 || saniye === 5 || saniye % (saniye < 60 ? 10 : 30) === 0) gonder();
  }, 1000);

  d.addEventListener('click', function (e) {
    var a = e.isTrusted && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var u;
    try { u = new URL(a.href); } catch (x) { return; }
    if (u.hostname === 'apps.apple.com') olay(['magaza', 'ios', (/\/app\/(?:[^/]+\/)?id(\d+)/.exec(u.pathname) || [])[1] || 'studyo']);
    else if (u.hostname === 'play.google.com') olay(['magaza', 'android', /\/details$/.test(u.pathname) ? u.searchParams.get('id') || '' : 'studyo']);
    else if (a.closest('.shots')) olay(['resim', (a.closest('article') || {}).id || '']);
    else if (u.protocol === 'mailto:') olay(['eposta']);
    else if (u.hostname === location.hostname && u.pathname !== location.pathname) olay(['sayfa', u.pathname]);
    else return;
    // Mağaza aynı sekmede açılır; sayfa kapanmadan bildir.
    gonder();
  }, true);

  // İndirme sayfaları telefonu mağazaya kendiliğinden gönderirken bunu çağırır (indir/indir.js).
  window.cglYonlendirme = function (magaza, uygulama) { olay(['yonlendirme', magaza, uygulama]); gonder(); };

  d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden') gonder(); });
  addEventListener('pagehide', gonder);
})();
