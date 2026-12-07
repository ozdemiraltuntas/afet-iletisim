/* Afet İletişim — web sürümü */
'use strict';
var VERSION = '0.1.1';
var ANDROID = !!window.AfetAndroid;

/* ---------- İkonlar (çizgi SVG, resim yok) ---------- */
var IC = {
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
  radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3M21 12h-3"/>',
  box: '<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7M12 11v10"/>',
  mega: '<path d="M3 10v4h3l7 5V5L6 10z"/><path d="M17 9a4 4 0 010 6"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  bt: '<path d="M7 7l10 10-5 4V3l5 4L7 17"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'
};
document.querySelectorAll('[data-ic]').forEach(function (el) {
  el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + IC[el.dataset.ic] + '</svg>';
});

/* ---------- Yardımcılar ---------- */
function $(id) { return document.getElementById(id); }
function load(k, d) { try { var v = localStorage.getItem('afet_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem('afet_' + k, JSON.stringify(v)); } catch (e) {} }
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ago(t) {
  var m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'şimdi'; if (m < 60) return m + ' dk önce';
  var h = Math.round(m / 60); if (h < 24) return h + ' sa önce';
  return Math.round(h / 24) + ' gün önce';
}
var toastT;
function toast(t) { var e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { e.classList.remove('on'); }, 2200); }
function vib(p) { if (navigator.vibrate) navigator.vibrate(p); }

/* ---------- Durum ---------- */
var st = {
  ayar: load('ayar', { ad: '', ekip: '', tel: '' }),
  sos: load('sos', []),       // {id,t,durum[],kisi,yer,not,lat,lng,acik,ustlenen}
  needs: load('needs', []),   // {id,t,tur,lat,lng,karsilandi}
  ann: load('ann', []),       // {id,t,tur,metin,yazan}
  ch: load('ch', 0), joined: false, bt: false, mode: 'bas', pos: null
};
var KANALLAR = ['KANAL-1', 'KANAL-2', 'SAĞLIK', 'LOJİSTİK'];

/* ---------- Sayfa geçişi ---------- */
var cur = 'ana';
function go(s) {
  cur = s;
  document.querySelectorAll('.scr').forEach(function (e) { e.classList.toggle('on', e.id === 's-' + s); });
  document.querySelectorAll('#nav button').forEach(function (b) { b.classList.toggle('on', b.dataset.go === s); });
  if (s === 'harita') showMap();
  if (s === 'liste') drawSos();
  if (s === 'ihtiyac') drawNeeds();
  if (s === 'duyuru') drawAnn();
  if (s === 'ayar') fillAyar();
}
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-go]');
  if (b) go(b.dataset.go);
});

/* ---------- Konum, internet, pil ---------- */
function getPos(cb) {
  if (!navigator.geolocation) { cb && cb(null); return; }
  navigator.geolocation.getCurrentPosition(function (p) {
    st.pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) };
    $('gpsV').innerHTML = '<span style="color:#4FD08A">● Var</span>';
    cb && cb(st.pos);
  }, function () {
    $('gpsV').innerHTML = '<span style="color:#FF6A63">● Kapalı</span>';
    cb && cb(null);
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
}
function netUpd() {
  var on = navigator.onLine;
  $('netV').innerHTML = on ? '<span style="color:#4FD08A">● Var</span>' : '<span style="color:#FF6A63">● Yok</span>';
  $('kNet').textContent = on ? '● İNTERNET' : '● İNTERNET YOK';
  $('kNet').style.color = on ? '#4FD08A' : '#FF6A63';
}
window.addEventListener('online', netUpd); window.addEventListener('offline', netUpd);
if (navigator.getBattery) {
  navigator.getBattery().then(function (b) {
    function u() { $('batV').textContent = '%' + Math.round(b.level * 100) + (b.charging ? ' ⚡' : ''); }
    u(); b.addEventListener('levelchange', u); b.addEventListener('chargingchange', u);
  });
} else { $('batV').textContent = '—'; }

/* ---------- Kanal ---------- */
function chUpd() {
  var n = KANALLAR[st.ch], pos = (st.ch + 1) + '/' + KANALLAR.length;
  $('lcdCh').textContent = n; $('kCh').textContent = n;
  $('lcdPos').textContent = pos; $('kPos').textContent = 'KANAL ' + pos;
  $('lcdSub').textContent = st.joined ? 'Kanaldasın' : 'Kanala katılmadın';
  $('joinBtn').textContent = st.joined ? 'Kanaldan Ayrıl' : 'Kanala Katıl';
  save('ch', st.ch);
}
$('chPrev').onclick = function () { st.ch = (st.ch + KANALLAR.length - 1) % KANALLAR.length; chUpd(); vib(15); };
$('chNext').onclick = function () { st.ch = (st.ch + 1) % KANALLAR.length; chUpd(); vib(15); };
$('joinBtn').onclick = function () { st.joined = !st.joined; chUpd(); toast(st.joined ? KANALLAR[st.ch] + ' kanalına katıldın' : 'Kanaldan ayrıldın'); };
document.querySelectorAll('[data-mode]').forEach(function (b) {
  b.onclick = function () {
    st.mode = b.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach(function (x) { x.classList.toggle('sel', x === b); });
    pttUpd(false);
  };
});
function pttUpd(live) {
  var on = live || st.mode === 'acik';
  $('ptt').classList.toggle('live', on);
  $('pttT').textContent = on ? 'YAYINDA' : (st.mode === 'eller' ? 'ELLER SERBEST' : 'BAS - KONUŞ');
  $('pttH').textContent = st.mode === 'bas' ? 'Basılı tut, konuş' : (st.mode === 'eller' ? 'Ses gelince açılır' : 'Mikrofon hep açık');
  $('kLine').textContent = on ? '● YAYINDASIN' + (st.ayar.ad ? ': ' + st.ayar.ad : '') : 'Hazır';
  $('kLine').style.color = on ? '#FF6A63' : '#4FD08A';
}
var ptt = $('ptt');
function pDown(e) { e.preventDefault(); if (st.mode === 'bas') { pttUpd(true); vib(30); } }
function pUp() { if (st.mode === 'bas') pttUpd(false); }
ptt.addEventListener('pointerdown', pDown);
ptt.addEventListener('pointerup', pUp);
ptt.addEventListener('pointerleave', pUp);
ptt.addEventListener('pointercancel', pUp);
ptt.addEventListener('contextmenu', function (e) { e.preventDefault(); });
$('spkBtn').onclick = function () { toast('Sesli konuşma sonraki güncellemede'); };

/* ---------- Şebekesiz mod ---------- */
$('btTile').onclick = function () {
  st.bt = !st.bt;
  $('btTile').classList.toggle('on', st.bt);
  $('btStrip').hidden = !st.bt;
  $('tBt').textContent = st.bt ? 'Açık' : 'Bluetooth + Wi-Fi';
  if (st.bt) toast('Bluetooth ile şebekesiz iletişim Android uygulamasında çalışacak');
};

/* ---------- Düdük (yüksek, kesik ses — enkazda duyulsun) ---------- */
var ac, whistleOn = false, wTimer;
function whistle() {
  if (whistleOn) { stopWhistle(); return; }
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch (e) { toast('Bu telefon ses çalamıyor'); return; }
  whistleOn = true; setWhistleLabel();
  var n = 0;
  function beep() {
    if (!whistleOn) return;
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.frequency.value = 3150;
    g.gain.value = 0.9; o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + 0.35);
    vib(300);
    n++;
    wTimer = setTimeout(beep, n % 3 === 0 ? 1300 : 500);
  }
  beep();
}
function stopWhistle() { whistleOn = false; clearTimeout(wTimer); setWhistleLabel(); }
function setWhistleLabel() {
  ['whistle', 'whistle3'].forEach(function (id) { $(id).textContent = whistleOn ? 'DÜDÜĞÜ DURDUR' : (id === 'whistle' ? 'DÜDÜK ÇAL (sesimi duyurun)' : 'DÜDÜK ÇAL'); });
  $('whistle2').textContent = whistleOn ? 'Durdur' : 'Düdük';
}
$('whistle').onclick = whistle; $('whistle2').onclick = whistle; $('whistle3').onclick = whistle;

/* ---------- S.O.S ---------- */
var kisi = 1;
document.querySelectorAll('#tpl .bt').forEach(function (b) { b.onclick = function () { b.classList.toggle('sel'); vib(15); }; });
$('kUp').onclick = function () { kisi++; $('kisi').textContent = kisi; };
$('kDown').onclick = function () { kisi = Math.max(1, kisi - 1); $('kisi').textContent = kisi; };
var aktifSos = load('aktifSos', null);

function sosText(s) {
  var t = 'S.O.S! ' + (s.durum.length ? s.durum.join(', ') : 'Yardım lazım') + '. ' + s.kisi + ' kişi.';
  if (s.yer) t += ' Yer: ' + s.yer + '.';
  if (s.not) t += ' Not: ' + s.not;
  if (s.lat) t += ' Konum: https://maps.google.com/?q=' + s.lat.toFixed(6) + ',' + s.lng.toFixed(6);
  if (st.ayar.ad) t += ' (' + st.ayar.ad + ')';
  return t + ' — Afet İletişim';
}
$('sendSos').onclick = function () {
  var durum = [];
  document.querySelectorAll('#tpl .bt.sel').forEach(function (b) { durum.push(b.dataset.t); });
  $('sendSos').textContent = 'KONUM ALINIYOR...';
  vib([200, 100, 200]);
  getPos(function (p) {
    var s = { id: Date.now(), t: Date.now(), durum: durum, kisi: kisi, yer: $('yer').value.trim(), not: $('not').value.trim(),
      lat: p ? p.lat : null, lng: p ? p.lng : null, acc: p ? p.acc : null, acik: true, ustlenen: '' };
    st.sos.unshift(s); save('sos', st.sos);
    aktifSos = s; save('aktifSos', s);
    $('sendSos').textContent = 'S.O.S GÖNDER';
    sosScreen(); counts();
  });
};
function sosScreen() {
  var on = !!aktifSos;
  $('sosForm').style.display = on ? 'none' : 'flex';
  $('sosSent').style.display = on ? 'flex' : 'none';
  if (on) {
    $('sosInfo').innerHTML = (aktifSos.lat
      ? 'Konumun eklendi (±' + aktifSos.acc + ' m).<br>'
      : '<span style="color:#FF6A63">Konum alınamadı — konum iznini aç.</span><br>') +
      'Aşağıdaki turuncu butonla SMS veya WhatsApp ile gönder.<br>Ekiplere canlı iletim sonraki güncellemede.';
  }
}
$('shareSos').onclick = function () {
  if (!aktifSos) return;
  var t = sosText(aktifSos);
  if (ANDROID) { AfetAndroid.share(t); return; }
  if (navigator.share) { navigator.share({ text: t }).catch(function () { smsAc(t); }); }
  else smsAc(t);
};
function smsAc(t) {
  var tel = (st.ayar.tel || '').replace(/\s/g, '');
  var u = 'sms:' + tel + (/iPhone|iPad/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(t);
  location.href = u;
}
$('cancelSos').onclick = function () {
  if (aktifSos) {
    st.sos.forEach(function (s) { if (s.id === aktifSos.id) s.acik = false; });
    save('sos', st.sos);
  }
  aktifSos = null; save('aktifSos', null); stopWhistle();
  document.querySelectorAll('#tpl .bt.sel').forEach(function (b) { b.classList.remove('sel'); });
  $('yer').value = ''; $('not').value = ''; kisi = 1; $('kisi').textContent = 1;
  sosScreen(); counts(); go('ana'); toast('S.O.S iptal edildi · İyiyim');
};

/* ---------- Gelen S.O.S listesi ---------- */
function drawSos() {
  $('ekipAd').textContent = st.ayar.ekip ? 'Ekip: ' + st.ayar.ekip : 'Ekip adını Ayarlar\'dan yaz';
  var acik = st.sos.filter(function (s) { return s.acik; });
  $('sosCount').textContent = acik.length + ' AÇIK';
  if (!st.sos.length) {
    $('sosList').innerHTML = '<div class="empty">Henüz S.O.S çağrısı yok.<br>Ekiplere canlı çağrı akışı sonraki güncellemede gelecek.</div>';
    return;
  }
  $('sosList').innerHTML = st.sos.slice(0, 30).map(function (s) {
    var acil = s.durum.indexOf('Enkaz altındayım') >= 0 || s.durum.indexOf('Yaralı var') >= 0;
    var tag = !s.acik ? '<span class="tag" style="background:#1E8A4F">KAPANDI</span>'
      : acil ? '<span class="tag" style="background:#E0312B">ACİL</span>' : '<span class="tag" style="background:#9A520F">ORTA</span>';
    var btns = s.acik ? '<div style="display:flex;gap:8px">' +
      '<button class="sm" data-claim="' + s.id + '" style="flex:1;color:' + (s.ustlenen ? '#fff' : '#1A0E05') + ';background:' + (s.ustlenen ? 'linear-gradient(#2DB067,#177A42)' : 'linear-gradient(#FF9A4D,#E2600F)') + ';border-bottom:3px solid rgba(0,0,0,.4)">' + (s.ustlenen ? '✓ Üstlendin' : 'Üstlen') + '</button>' +
      (s.lat ? '<button class="sm bt" data-yol="' + s.id + '" style="flex:1">Yol tarifi</button>' : '') + '</div>' : '';
    return '<div class="cd item"><div class="hd"><b style="font-size:16px">' + esc(s.durum.join(', ') || 'Yardım lazım') + ' · ' + s.kisi + ' kişi</b>' + tag + '</div>' +
      '<div class="small">' + esc(s.yer || 'Yer belirtilmedi') + ' · ' + ago(s.t) + (s.not ? '<br>' + esc(s.not) : '') + '</div>' + btns + '</div>';
  }).join('');
}
$('sosList').addEventListener('click', function (e) {
  var c = e.target.closest('[data-claim]'), y = e.target.closest('[data-yol]');
  if (c) { st.sos.forEach(function (s) { if (String(s.id) === c.dataset.claim) s.ustlenen = s.ustlenen ? '' : (st.ayar.ekip || 'Ekibim'); }); save('sos', st.sos); drawSos(); counts(); }
  if (y) { var s = st.sos.filter(function (x) { return String(x.id) === y.dataset.yol; })[0]; if (s) disAc('https://www.google.com/maps/dir/?api=1&destination=' + s.lat + ',' + s.lng); }
});

/* ---------- İhtiyaçlar ---------- */
document.querySelectorAll('#needs .bt').forEach(function (b) {
  b.onclick = function () {
    var tur = b.textContent; vib(20);
    getPos(function (p) {
      st.needs.unshift({ id: Date.now(), t: Date.now(), tur: tur, lat: p ? p.lat : null, lng: p ? p.lng : null, karsilandi: false });
      save('needs', st.needs); drawNeeds(); counts();
      toast(tur + ' ihtiyacı bildirildi' + (p ? ' · konum eklendi' : ''));
    });
  };
});
function drawNeeds() {
  if (!st.needs.length) { $('needList').innerHTML = '<div class="empty">Henüz talep yok.</div>'; return; }
  $('needList').innerHTML = st.needs.slice(0, 30).map(function (n) {
    return '<div class="cd item" style="flex-direction:row;justify-content:space-between;align-items:center"><div><b style="font-size:16px">' + esc(n.tur) + '</b><div class="small">' + ago(n.t) + (n.lat ? ' · konumlu' : '') + '</div></div>' +
      (n.karsilandi ? '<span style="color:#4FD08A;font-weight:800;font-size:13px">● Karşılandı</span>'
        : '<button class="sm" data-ok="' + n.id + '" style="color:#fff;background:linear-gradient(#2DB067,#177A42);border-bottom:3px solid #0B4A27">Karşıla</button>') + '</div>';
  }).join('');
}
$('needList').addEventListener('click', function (e) {
  var b = e.target.closest('[data-ok]'); if (!b) return;
  st.needs.forEach(function (n) { if (String(n.id) === b.dataset.ok) n.karsilandi = true; });
  save('needs', st.needs); drawNeeds(); counts();
});

/* ---------- Duyurular ---------- */
var ANN = { onemli: ['ÇOK ÖNEMLİ', '#FF9C97', '#3A1212', '#7A2A26'], ekip: ['EKİP', '#FFA05C', '#171B21', '#262C35'], halk: ['HALKA AÇIK', '#6CB2FF', '#171B21', '#262C35'] };
$('annNew').onclick = function () { var f = $('annForm'); f.style.display = f.style.display === 'flex' ? 'none' : 'flex'; };
$('annSave').onclick = function () {
  var m = $('annText').value.trim(); if (!m) { toast('Duyuru metni yaz'); return; }
  st.ann.unshift({ id: Date.now(), t: Date.now(), tur: $('annKind').value, metin: m, yazan: st.ayar.ad || 'Ben' });
  save('ann', st.ann); $('annText').value = ''; $('annForm').style.display = 'none'; drawAnn(); counts(); toast('Duyuru yayınlandı');
};
function drawAnn() {
  if (!st.ann.length) { $('annList').innerHTML = '<div class="empty">Henüz duyuru yok.<br>“+ Duyuru yap” ile ilk duyuruyu yaz.</div>'; return; }
  $('annList').innerHTML = st.ann.slice(0, 30).map(function (a) {
    var k = ANN[a.tur] || ANN.ekip;
    return '<div style="background:' + k[2] + ';border:1px solid ' + k[3] + ';border-radius:14px;padding:12px">' +
      '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800"><span style="color:' + k[1] + '">' + k[0] + '</span><span class="small">' + ago(a.t) + '</span></div>' +
      '<div style="font-size:16px;font-weight:700;margin-top:6px;line-height:1.4">' + esc(a.metin) + '</div>' +
      '<div class="small" style="margin-top:6px">' + esc(a.yazan) + '</div></div>';
  }).join('');
}

/* ---------- Harita (yalnızca açılınca yüklenir) ---------- */
var map, mapLayer, leafletYuklendi = false;
function showMap() {
  if (!navigator.onLine && !leafletYuklendi) { $('map').innerHTML = '<div class="empty">Harita için internet gerekli.</div>'; return; }
  if (!leafletYuklendi) {
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(l);
    var s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    s.onload = function () { leafletYuklendi = true; mapCiz(); };
    document.head.appendChild(s);
  } else { setTimeout(mapCiz, 50); }
}
function nokta(lat, lng, renk, yazi) {
  return L.circleMarker([lat, lng], { radius: 9, color: '#0E1115', weight: 3, fillColor: renk, fillOpacity: 1 }).bindPopup(yazi);
}
function mapCiz() {
  if (!map) {
    map = L.map('map', { zoomControl: true, preferCanvas: true }).setView([39.0, 35.0], 6);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    mapLayer = L.layerGroup().addTo(map);
  }
  map.invalidateSize();
  mapLayer.clearLayers();
  st.sos.forEach(function (s) { if (s.lat && s.acik) nokta(s.lat, s.lng, '#FF6A63', 'S.O.S: ' + esc(s.durum.join(', ') || 'Yardım') + ' · ' + s.kisi + ' kişi').addTo(mapLayer); });
  st.needs.forEach(function (n) { if (n.lat && !n.karsilandi) nokta(n.lat, n.lng, '#FFB23A', 'İhtiyaç: ' + esc(n.tur)).addTo(mapLayer); });
  getPos(function (p) {
    if (!p) { toast('Konum alınamadı'); return; }
    nokta(p.lat, p.lng, '#6CB2FF', 'Sen buradasın').addTo(mapLayer);
    map.setView([p.lat, p.lng], 16);
  });
}

/* ---------- Ayarlar ---------- */
function fillAyar() { $('setAd').value = st.ayar.ad; $('setEkip').value = st.ayar.ekip; $('setTel').value = st.ayar.tel; }
$('setSave').onclick = function () {
  st.ayar = { ad: $('setAd').value.trim(), ekip: $('setEkip').value.trim(), tel: $('setTel').value.trim() };
  save('ayar', st.ayar); toast('Kaydedildi');
};
$('ver').textContent = 'Afet İletişim · web ' + VERSION + (ANDROID ? ' · uygulama ' + AfetAndroid.version() : '');
function disAc(u) { if (ANDROID) AfetAndroid.open(u); else window.open(u, '_blank'); }
if (ANDROID) {
  $('apkBtn').textContent = 'GÜNCELLEMELERİ KONTROL ET';
  $('apkBtn').onclick = function () { AfetAndroid.checkUpdate(); };
} else {
  $('apkBtn').onclick = function () { disAc('https://github.com/ozdemiraltuntas/afet-iletisim/releases/latest'); };
}
/* Android geri tuşu: ana sayfada değilsek ana sayfaya dön */
window.afetBack = function () { if (cur !== 'ana') { go('ana'); return true; } return false; };

/* ---------- Ana sayfa sayaçları ---------- */
function counts() {
  var a = st.sos.filter(function (s) { return s.acik; }).length;
  var n = st.needs.filter(function (x) { return !x.karsilandi; }).length;
  $('tSos').textContent = a ? a + ' açık çağrı' : 'Çağrı yok';
  $('tNeed').textContent = n ? n + ' açık talep' : 'Talep yok';
  $('tAnn').textContent = st.ann.length ? st.ann.length + ' duyuru' : 'Duyuru yok';
}

/* ---------- Başlat ---------- */
netUpd(); chUpd(); counts(); sosScreen(); getPos();
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js').catch(function () {}); }
