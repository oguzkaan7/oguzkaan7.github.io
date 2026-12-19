// İndirme sayfaları: telefonu tanır, doğru mağazaya gönderir.
// - Oyun sayfası:  <main id="indir" data-oyun="builder-tycoon">  → iPhone App Store'a, Android Google Play'e gider,
//   bilgisayar iki düğmeyi görür. Oyun o mağazada yoksa yönlendirme yapmaz, "yakında" yazar.
// - Liste sayfası: <main id="indir" data-oyun="hepsi"> (/play/) → bütün oyunlar, telefona uygun tek düğme.
// Bir oyun yeni bir mağazada yayına girince yalnız aşağıdaki tabloya kimliğini yaz (ios: App Store no, android: paket adı).
// Adrese ?web eklenirse yönlendirme yapılmaz (sayfaya bakmak için).
(function () {
  'use strict';

  var OYUNLAR = {
    'builder-tycoon': {
      ad: 'Builder Tycoon', renk: '#FFC531', resim: 'builder-tycoon',
      en: 'Build solid. Grow your name.', tr: 'Sağlam yap, adını büyüt.',
      ios: '6822795875', android: 'com.cglstudio.buildertycoon'
    },
    'organizasyon': {
      ad: 'Organization: Shadow Rule', adTr: 'Organizasyon: Mafya Dünyası', renk: '#F2C46A', resim: 'the-organization',
      en: 'Build a shadow empire before the file fills up.', tr: 'Dosya dolmadan gölge imparatorluğunu kur.',
      ios: '6831930332', android: 'com.cglstudio.organizasyon'
    },
    'brick69': {
      ad: 'BRICK69', renk: '#22D3EE', resim: 'brick69',
      en: 'One decision: the angle.', tr: 'Tek karar: açı.',
      ios: '6832271930', android: 'com.cglstudio.brick69'
    },
    'rivalry-inc': {
      ad: 'Rivalry Inc.', renk: '#6FA8FF', resim: 'rivalry-inc',
      en: 'Outgrow rivals. Buy them out.', tr: 'Rakiplerini geç, sonra satın al.',
      ios: '', android: 'com.cglstudio.tapbusinesstycoon'
    },
    'exovoid': {
      ad: 'EXOVOID', renk: '#4DE2FF', resim: 'exovoid',
      en: 'Mine the asteroid belt. Jump into the void.', tr: 'Asteroit kuşağını kaz, boşluğa atla.',
      ios: '6833925496', android: 'com.cglstudio.exovoid'
    },
    'tribe-to-tanks': {
      ad: 'Tribe to Tanks', renk: '#FFB25C', resim: 'tribe-to-tanks',
      en: 'From stone-age tribes to tanks.', tr: 'Taş devrinden tanklara.',
      ios: '6839585677', android: 'com.tribetotanks.game'
    }
  };

  var METIN = {
    en: {
      aciliyor: 'Opening the store… If nothing happens, tap the button.',
      ucretsiz: 'Free to play.', appstore: 'App Store', play: 'Google Play', indir: 'Get',
      yokIos: 'Coming soon to iPhone. Out now on Google Play.',
      yokAndroid: 'Coming soon to Android. Out now on the App Store.',
      yakinda: 'Soon', baslik: 'Our games', alt: 'Pick a game. We take you to the right store for your phone.', altPc: 'Out now on the App Store and Google Play.', hepsi: 'All our games'
    },
    tr: {
      aciliyor: 'Mağaza açılıyor… Açılmazsa düğmeye dokun.',
      ucretsiz: 'Ücretsiz oyna.', appstore: 'App Store', play: 'Google Play', indir: 'İndir',
      yokIos: "iPhone sürümü yakında. Oyun Google Play'de.",
      yokAndroid: "Android sürümü yakında. Oyun App Store'da.",
      yakinda: 'Yakında', baslik: 'Oyunlarımız', alt: 'Bir oyun seç, telefonuna uygun mağazayı açalım.', altPc: "App Store ve Google Play'de.", hepsi: 'Bütün oyunlarımız'
    }
  };

  var SIMGE = {
    ios: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.4-.8s2 .8 3.4.8c1.4 0 2.3-1.2 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.8-1.1-2.8-4.1zM13.9 5c.7-.9 1.2-2.1 1.1-3.3-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.2 1.1.1 2.3-.6 3-1.5z"/></svg>',
    android: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 3.6v16.8c0 .8.9 1.3 1.6.9l14.1-8.4c.7-.4.7-1.4 0-1.8L6.6 2.7C5.9 2.3 5 2.8 5 3.6z"/></svg>'
  };

  var ua = navigator.userAgent || '';
  var sorgu = new URLSearchParams(location.search);
  // iPadOS kendini Mac diye tanıtır; dokunmatik ekranından ayırt edilir.
  var cihaz = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios'
    : /Android/i.test(ua) ? 'android' : 'pc';
  var dil = /^tr/i.test(navigator.language || '') ? 'tr' : 'en';
  var M = METIN[dil];

  // Ziyaretin nereden geldiği mağaza bağlantısına eklenir, kaynağa göre indirme görünsün diye:
  // - Google Play: referrer içinde utm_source. Play Console'da ve oyunun Analytics'inde ("ilk kaynak") görünür.
  // - App Store: kampanya bağlantısı (pt = Apple'ın sağlayıcı kodu, ct = kaynak). App Store Connect → Analytics → Kampanyalar
  //   ve "App Downloads Detailed" raporunun Campaign sütunu. Apple az sayıları gizler (gizlilik eşiği).
  var APPLE_SAGLAYICI = '129617089';
  function kaynak() {
    var k = sorgu.get('utm_source') || '';
    if (/^[a-z0-9_-]{1,30}$/i.test(k)) return k.toLowerCase();
    if (/musical_ly|BytedanceWebview|trill|TikTok/i.test(ua)) return 'tiktok';
    if (/Instagram/i.test(ua)) return 'instagram';
    return 'cglstudio';
  }

  // Sosyal medya gönderisinin kodu (utm_campaign, ör. 261218-bt) da taşınır: App Store'da ct = "<kaynak>.<kod>"
  // (Apple en çok 40 karakter kabul eder; sığmazsa yalnız kaynak), Google Play'de utm_campaign.
  function gonderi() {
    var g = sorgu.get('utm_campaign') || '';
    return /^\d{6}-[a-z0-9][a-z0-9-]{0,30}$/.test(g) ? g : '';
  }

  function adres(o, magaza) {
    var k = kaynak(), g = gonderi();
    if (magaza === 'ios') return 'https://apps.apple.com/app/id' + o.ios +
      '?pt=' + APPLE_SAGLAYICI + '&ct=' + encodeURIComponent(g && (k + '.' + g).length <= 40 ? k + '.' + g : k) + '&mt=8';
    return 'https://play.google.com/store/apps/details?id=' + o.android +
      '&referrer=' + encodeURIComponent('utm_source=' + k + '&utm_medium=link' + (g ? '&utm_campaign=' + g : ''));
  }

  function ad(o) { return dil === 'tr' && o.adTr ? o.adTr : o.ad; }

  function el(etiket, sinif, yazi) {
    var e = document.createElement(etiket);
    if (sinif) e.className = sinif;
    if (yazi) e.textContent = yazi;
    return e;
  }

  function resim(yol, gen, yuk, sinif) {
    var i = el('img', sinif);
    i.src = '/img/' + yol; i.width = gen; i.height = yuk; i.alt = '';
    return i;
  }

  function dugme(o, magaza, yazi, sinif) {
    var a = el('a', 'btn ' + sinif);
    a.href = adres(o, magaza);
    a.innerHTML = SIMGE[magaza];
    a.appendChild(el('span', '', yazi));
    a.setAttribute('aria-label', ad(o) + ' · ' + (magaza === 'ios' ? M.appstore : M.play));
    return a;
  }

  function magazalar(o) {
    return ['ios', 'android'].filter(function (m) { return o[m]; })
      .sort(function (a, b) { return (b === cihaz) - (a === cihaz); });
  }

  function oyunSayfasi(kok, kimlik) {
    var o = OYUNLAR[kimlik];
    var var_ = magazalar(o), uygun = cihaz !== 'pc' && !!o[cihaz];
    var kart = el('div', 'kart');
    kart.style.setProperty('--renk', o.renk);
    kart.appendChild(resim(o.resim + '/feature.webp', 1024, 500, 'kapak'));
    var ic = el('div', 'ic');
    var bas = el('div', 'bas');
    bas.appendChild(resim(o.resim + '/icon.webp', 72, 72, 'ikon'));
    var b2 = el('div');
    b2.appendChild(el('h1', '', ad(o)));
    b2.appendChild(el('p', 'slogan', o[dil]));
    bas.appendChild(b2);
    ic.appendChild(bas);

    var durum = el('p', 'durum', uygun || cihaz === 'pc' ? M.ucretsiz : (cihaz === 'ios' ? M.yokIos : M.yokAndroid));
    durum.setAttribute('role', 'status');
    ic.appendChild(durum);

    var d = el('div', 'dugmeler');
    (uygun ? [cihaz] : var_).forEach(function (m, i) {
      d.appendChild(dugme(o, m, m === 'ios' ? M.appstore : M.play, uygun || (cihaz === 'pc' && i === 0) ? 'btn-ana' : 'btn-ikinci'));
    });
    ic.appendChild(d);
    kart.appendChild(ic);
    kok.appendChild(kart);

    // Telefonda mağazayı bir kez kendiliğinden aç. Geri dönen kişi yeniden fırlatılmasın diye oturumda hatırlanır.
    if (!uygun || sorgu.has('web')) return;
    var anahtar = 'indir:' + kimlik, gitti = false;
    try { gitti = !!sessionStorage.getItem(anahtar); sessionStorage.setItem(anahtar, '1'); } catch (e) { /* kapalıysa bir kez dener */ }
    if (gitti) return;
    durum.textContent = M.aciliyor;
    if (window.cglYonlendirme) window.cglYonlendirme(cihaz, o[cihaz]);
    location.replace(adres(o, cihaz));
  }

  function listeSayfasi(kok) {
    kok.appendChild(el('h1', 'liste-baslik', M.baslik));
    kok.appendChild(el('p', 'liste-alt', cihaz === 'pc' ? M.altPc : M.alt));
    var ul = el('ul', 'liste');
    var sira = Object.keys(OYUNLAR);
    if (cihaz !== 'pc') sira.sort(function (a, b) { return !!OYUNLAR[b][cihaz] - !!OYUNLAR[a][cihaz]; });
    sira.forEach(function (k) {
      var o = OYUNLAR[k], li = el('li', 'satir');
      li.style.setProperty('--renk', o.renk);
      li.appendChild(resim(o.resim + '/icon.webp', 60, 60, 'ikon'));
      var y = el('div', 'yazi');
      y.appendChild(el('h2', '', ad(o)));
      y.appendChild(el('p', 'slogan', o[dil]));
      li.appendChild(y);
      var d = el('div', 'dugmeler');
      if (cihaz === 'pc') {
        magazalar(o).forEach(function (m) { d.appendChild(dugme(o, m, m === 'ios' ? M.appstore : M.play, 'btn-ikinci')); });
      } else if (o[cihaz]) d.appendChild(dugme(o, cihaz, M.indir, 'btn-ana'));
      else d.appendChild(el('span', 'yakinda', M.yakinda));
      li.appendChild(d);
      ul.appendChild(li);
    });
    kok.appendChild(ul);
  }

  var kok = document.getElementById('indir');
  if (!kok) return;
  document.documentElement.lang = dil;
  document.documentElement.setAttribute('data-cihaz', cihaz);
  var kimlik = kok.getAttribute('data-oyun');
  if (OYUNLAR[kimlik]) {
    oyunSayfasi(kok, kimlik);
    var h = document.getElementById('hepsi');
    if (h) h.textContent = M.hepsi;
  } else listeSayfasi(kok);
})();
