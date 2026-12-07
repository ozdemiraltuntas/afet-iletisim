/* Afet İletişim — web + Android (WebView) ortak uygulama */
'use strict';
var VERSION = '0.3.1';
var ANDROID = !!window.AfetAndroid;
var MESH = ANDROID && typeof AfetAndroid.meshStart === 'function';
var TORCH = ANDROID && typeof AfetAndroid.torch === 'function';

/* ---------- İkonlar ---------- */
var IC = {
  sos: '<path d="M12 2v6M12 22v-4M4.9 4.9l4.2 4.2M19.1 19.1l-4.2-4.2M2 12h6M22 12h-4"/><circle cx="12" cy="12" r="2"/>',
  kalkan: '<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  ayar: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  geri: '<path d="M15 5l-7 7 7 7"/>',
  gonder: '<path d="M4 12l16-8-6 16-3-7z"/>',
  oda: '<path d="M4 5h16v11H9l-5 4z"/>',
  radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3M21 12h-3"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  dunya: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  arti: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 7v10M7 12h10"/>',
  kutu: '<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/>',
  kilit: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>'
};
function ikonla(kok) {
  (kok || document).querySelectorAll('[data-ic]').forEach(function (el) {
    if (!el.firstChild) el.innerHTML = '<svg viewBox="0 0 24 24">' + IC[el.dataset.ic] + '</svg>';
  });
}
ikonla();

/* ---------- Yardımcılar ---------- */
function $(id) { return document.getElementById(id); }
function load(k, d) { try { var v = localStorage.getItem('afet_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem('afet_' + k, JSON.stringify(v)); } catch (e) {} }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ago(t) {
  var m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'şimdi'; if (m < 60) return m + ' dk önce';
  var h = Math.round(m / 60); if (h < 24) return h + ' sa önce';
  return Math.round(h / 24) + ' gün önce';
}
function saat(t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
var toastT;
function toast(t) { var e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { e.classList.remove('on'); }, 2600); }
function vib(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

/* ---------- Durum ---------- */
var DEV = load('dev', null);
if (!DEV) { DEV = 'd' + Math.random().toString(36).slice(2, 10); save('dev', DEV); }
var sayac = 0;
function yeniId() { sayac++; return DEV + '-' + Date.now() + '-' + sayac; }
var st = {
  rol: load('rol', null),
  ayar: load('ayar', { ad: '', ekip: '', tel: '' }),
  sos: load('sos', []),
  msgs: load('msgs', []),
  odalar: load('odalar', []),        // şifreli odalar: {id, ad, sifre}
  aktif: load('aktifSos', null),     // afetzedenin kendi açık çağrısı (id)
  aktifEski: null,
  durum: load('durum', []),
  pos: null, peers: 0, meshOn: false, oda: null
};
var ORTAK = [
  { id: 'genel', ad: 'Genel Koordinasyon', ic: 'dunya', renk: 'var(--blue)', bg: 'var(--bluebg)' },
  { id: 'saglik', ad: 'Sağlık', ic: 'arti', renk: 'var(--pink)', bg: 'var(--pinkbg)' },
  { id: 'lojistik', ad: 'Lojistik', ic: 'kutu', renk: 'var(--amber)', bg: 'var(--amberbg)' }
];

if (st.aktif && typeof st.aktif === 'object') st.aktif = st.aktif.id || null;

/* ---------- Tema ---------- */
function temaUygula(t) {
  document.documentElement.setAttribute('data-tema', t);
  document.querySelector('meta[name=theme-color]').setAttribute('content', t === 'koyu' ? '#0B1220' : '#F4F5F7');
  document.querySelectorAll('.seg [data-tema]').forEach(function (b) { b.classList.toggle('on', b.dataset.tema === t); });
  if (window.AfetAndroid && typeof AfetAndroid.statusBar === 'function') AfetAndroid.statusBar(t === 'koyu' ? '#0B1220' : '#F4F5F7', t !== 'koyu');
}
temaUygula(load('tema', 'acik'));
document.querySelectorAll('.seg [data-tema]').forEach(function (b) {
  b.onclick = function () { save('tema', b.dataset.tema); temaUygula(b.dataset.tema); };
});

/* ---------- Ekranlar ---------- */
var cur = '';
var EKIP_EKRAN = { odalar: 1, sos: 1, harita: 1, ayar: 1 };
function go(s) {
  if (s === 'ayar' && st.rol !== 'ekip') { /* afetzede de ayarlara girebilir */ }
  cur = s;
  document.querySelectorAll('.scr').forEach(function (e) { e.classList.toggle('on', e.id === 's-' + s); });
  $('nav').classList.toggle('on', st.rol === 'ekip' && !!EKIP_EKRAN[s]);
  document.querySelectorAll('#nav button').forEach(function (b) { b.classList.toggle('on', b.dataset.go === s); });
  if (s === 'odalar') odalarCiz();
  if (s === 'sos') sosCiz();
  if (s === 'harita') haritaAc();
  if (s === 'ayar') ayarDoldur();
  if (s === 'yardim') yardimCiz();
}
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-go]'); if (b) { go(b.dataset.go); return; }
  if (e.target.closest('[data-ayar]')) go('ayar');
});
function anaEkran() { go(st.rol === 'ekip' ? 'odalar' : st.rol === 'yardim' ? 'yardim' : 'rol'); }
/* Android geri tuşu */
window.afetBack = function () {
  if ($('odaOver').classList.contains('on')) { $('odaOver').classList.remove('on'); return true; }
  if (cur === 'oda') { go('odalar'); return true; }
  if (cur === 'giris') { go('rol'); return true; }
  var ana = st.rol === 'ekip' ? 'odalar' : st.rol === 'yardim' ? 'yardim' : 'rol';
  if (cur !== ana) { go(ana); return true; }
  return false;
};

/* ---------- Konum ve internet ---------- */
function getPos(cb) {
  if (!navigator.geolocation) { cb && cb(null); return; }
  navigator.geolocation.getCurrentPosition(function (p) {
    st.pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) };
    durumlar(); cb && cb(st.pos);
  }, function () { st.pos = null; durumlar(); cb && cb(null); },
  { enableHighAccuracy: true, timeout: 15000, maximumAge: 20000 });
}
function durumlar() {
  var net = navigator.onLine;
  $('yNet').innerHTML = net ? '<span style="color:var(--green)">Var</span>' : '<span style="color:var(--red)">Yok</span>';
  $('yGps').innerHTML = st.pos ? '<span style="color:var(--green)">±' + st.pos.acc + ' m</span>' : '<span style="color:var(--red)">Kapalı</span>';
  $('rolKonum').innerHTML = st.pos ? '● Konum açık' : '● Konum kapalı';
  $('rolKonum').style.color = st.pos ? 'var(--green)' : 'var(--red)';
  $('yMesh').textContent = !MESH ? (ANDROID ? 'Güncelle' : 'Sadece APK') : st.meshOn ? (st.peers ? st.peers + ' telefon' : 'Aranıyor') : 'Kapalı';
  $('aMesh').textContent = 'Şebekesiz mod (Bluetooth + Wi-Fi): ' + (!MESH ? 'sadece Android uygulamasında' : st.meshOn ? 'AÇIK · ' + st.peers + ' telefon' : 'KAPALI');
}
window.addEventListener('online', durumlar);
window.addEventListener('offline', function () { durumlar(); if (MESH && !st.meshOn) { meshBaslat(); toast('İnternet yok · Şebekesiz mod açıldı'); } });
function mesafe(s) {
  if (!st.pos || !s.lat) return '';
  var r = Math.PI / 180, a = (s.lat - st.pos.lat) * r, b = (s.lng - st.pos.lng) * r;
  var h = Math.sin(a / 2) * Math.sin(a / 2) + Math.cos(st.pos.lat * r) * Math.cos(s.lat * r) * Math.sin(b / 2) * Math.sin(b / 2);
  var m = 2 * 6371000 * Math.asin(Math.sqrt(h));
  return m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km';
}

/* ---------- Rol seçimi ve giriş ---------- */
$('rolYardim').onclick = function () { st.rol = 'yardim'; save('rol', 'yardim'); if (MESH) meshBaslat(); go('yardim'); };
$('rolEkip').onclick = function () { $('gAd').value = st.ayar.ad; $('gEkip').value = st.ayar.ekip; go('giris'); };
$('girisGeri').onclick = function () { go('rol'); };
$('girisBtn').onclick = function () {
  var ad = $('gAd').value.trim(), ekip = $('gEkip').value.trim();
  if (!ad || !ekip) { toast('Adını ve ekibini yaz'); return; }
  st.ayar.ad = ad; st.ayar.ekip = ekip; save('ayar', st.ayar);
  st.rol = 'ekip'; save('rol', 'ekip');
  if (MESH) meshBaslat();
  go('odalar');
};

/* =====================================================================
   AFETZEDE
   ===================================================================== */
function aktifSos() {
  if (!st.aktif) return null;
  for (var i = 0; i < st.sos.length; i++) if (st.sos[i].id === st.aktif) return st.sos[i];
  return null;
}
document.querySelectorAll('#durum .chip').forEach(function (b) {
  b.onclick = function () {
    var d = b.dataset.d, i = st.durum.indexOf(d);
    if (i < 0) st.durum.push(d); else st.durum.splice(i, 1);
    save('durum', st.durum); yardimCiz(); vib(15);
    var s = aktifSos(); if (s) { s.durum = st.durum.slice(); kaydetSos(); yay('sos', s); }
  };
});
function yardimCiz() {
  document.querySelectorAll('#durum .chip').forEach(function (b) { b.classList.toggle('sel', st.durum.indexOf(b.dataset.d) >= 0); });
  var s = aktifSos(), big = $('sosBig');
  big.classList.toggle('sent', !!s);
  $('sosAlt').textContent = s ? 'Gönderildi · tekrar için basılı tut' : '3 saniye basılı tut';
  $('yDurum').style.display = s ? 'block' : 'none';
  $('smsBtn').style.display = s ? 'block' : 'none';
  $('iyiyimBtn').style.display = s ? 'block' : 'none';
  if (s) {
    var y = 'Son gönderim ' + ago(s.u || s.t) + '.';
    if (MESH && st.meshOn) y += st.peers ? ' Yakın modda ' + st.peers + ' telefona ulaştı, onlar da ekiplere aktarıyor.' : ' Yakındaki telefonlar aranıyor…';
    if (!s.lat) y += ' <b>Konum alınamadı — konum iznini aç.</b>';
    if (s.ustlenen) y = '<b>✓ ' + esc(s.ustlenen) + ' çağrını aldı, yardım geliyor.</b><br>' + y;
    $('yDurum').innerHTML = y;
  }
  durumlar();
}
/* 3 saniye basılı tutunca gönder (yanlışlıkla basılmasın) */
var basT = null, basN = 0;
function basBasla(e) {
  e.preventDefault(); basN = 3; $('sosAlt').textContent = '3…'; vib(40);
  basT = setInterval(function () {
    basN--;
    if (basN > 0) { $('sosAlt').textContent = basN + '…'; vib(40); }
    else { basBirak(true); sosGonder(); }
  }, 1000);
}
function basBirak(tamam) { if (basT) { clearInterval(basT); basT = null; if (tamam !== true) yardimCiz(); } }
var big = $('sosBig');
big.addEventListener('pointerdown', basBasla);
big.addEventListener('pointerup', basBirak);
big.addEventListener('pointerleave', basBirak);
big.addEventListener('pointercancel', basBirak);
big.addEventListener('contextmenu', function (e) { e.preventDefault(); });

function kaydetSos() { if (st.sos.length > 300) st.sos.length = 300; save('sos', st.sos); }
function sosGonder() {
  vib([300, 120, 300]);
  $('sosAlt').textContent = 'Konum alınıyor…';
  if (MESH && !st.meshOn) meshBaslat();
  getPos(function (p) {
    var s = aktifSos();
    if (!s) {
      s = { id: yeniId(), t: Date.now(), dev: DEV, ad: st.ayar.ad || '', durum: st.durum.slice(), kisi: 1, acik: true, ustlenen: '' };
      st.sos.unshift(s); st.aktif = s.id; save('aktifSos', s.id);
    }
    if (p) { s.lat = p.lat; s.lng = p.lng; s.acc = p.acc; }
    s.durum = st.durum.slice(); s.acik = true;
    kaydetSos(); yay('sos', s); yardimCiz();
    toast(p ? 'S.O.S gönderildi · konumun eklendi' : 'S.O.S gönderildi · konum alınamadı');
  });
}
/* Açık çağrı varken her dakika konumu yenile ve yeniden yayınla (yeni gelen ekiplere de ulaşsın) */
setInterval(function () {
  var s = aktifSos(); if (!s || !s.acik) return;
  getPos(function (p) { if (p) { s.lat = p.lat; s.lng = p.lng; s.acc = p.acc; } kaydetSos(); yay('sos', s); yardimCiz(); });
}, 60000);
$('konumBtn').onclick = function () { sosGonder(); };
$('iyiyimBtn').onclick = function () {
  var s = aktifSos();
  if (s) { s.acik = false; kaydetSos(); yay('sos', s); }
  st.aktif = null; save('aktifSos', null); dudukDur(); yardimCiz(); toast('S.O.S kapatıldı · İyiyim bilgisi gönderildi');
};
function sosMetni(s) {
  var t = 'S.O.S! ' + (s.durum.length ? s.durum.join(', ') : 'Yardım lazım') + '.';
  if (s.lat) t += ' Konum: https://maps.google.com/?q=' + s.lat.toFixed(6) + ',' + s.lng.toFixed(6);
  if (st.ayar.ad) t += ' (' + st.ayar.ad + ')';
  return t + ' — Afet İletişim';
}
$('smsBtn').onclick = function () {
  var s = aktifSos(); if (!s) return;
  var t = sosMetni(s);
  if (ANDROID) { AfetAndroid.share(t); return; }
  if (navigator.share) { navigator.share({ text: t }).catch(function () {}); return; }
  var tel = (st.ayar.tel || '').replace(/\s/g, '');
  location.href = 'sms:' + tel + (/iPhone|iPad/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(t);
};
/* Düdük: yüksek, kesik ses */
var ac, dudukAcik = false, dT;
function duduk() {
  if (dudukAcik) { dudukDur(); return; }
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); }
  catch (e) { toast('Bu telefon ses çalamıyor'); return; }
  dudukAcik = true; $('dudukBtn').classList.add('on'); $('dudukBtn').textContent = 'Durdur';
  var n = 0;
  (function bip() {
    if (!dudukAcik) return;
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.frequency.value = 3150; g.gain.value = 0.9;
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.35);
    vib(300); n++; dT = setTimeout(bip, n % 3 === 0 ? 1300 : 500);
  })();
}
function dudukDur() { dudukAcik = false; clearTimeout(dT); $('dudukBtn').classList.remove('on'); $('dudukBtn').textContent = 'Düdük'; }
$('dudukBtn').onclick = duduk;
/* El feneri (Android): SOS ışık deseni */
var fenerAcik = false, fT;
$('fenerBtn').onclick = function () {
  if (!TORCH) { toast(ANDROID ? 'Uygulamayı güncelle (Ayarlar)' : 'El feneri sadece Android uygulamasında'); return; }
  fenerAcik = !fenerAcik;
  $('fenerBtn').classList.toggle('on', fenerAcik);
  $('fenerBtn').textContent = fenerAcik ? 'Feneri kapat' : 'El feneri';
  clearTimeout(fT);
  if (!fenerAcik) { AfetAndroid.torch(false); return; }
  /* ... --- ... (S.O.S ışık işareti) */
  var desen = [200, 200, 200, 200, 200, 600, 600, 200, 600, 200, 600, 600, 200, 200, 200, 200, 200, 1400], i = 0;
  (function adim() {
    if (!fenerAcik) return;
    AfetAndroid.torch(i % 2 === 0);
    fT = setTimeout(adim, desen[i % desen.length]); i++;
  })();
};

/* =====================================================================
   KURTARMA EKİBİ
   ===================================================================== */
function sonMesaj(odaId) {
  for (var i = st.msgs.length - 1; i >= 0; i--) if (st.msgs[i].oda === odaId) return st.msgs[i];
  return null;
}
function odalarCiz() {
  $('oKim').textContent = (st.ayar.ekip || 'Ekip') + ' · ' + (st.ayar.ad || '');
  sayilar();
  $('ortakList').innerHTML = ORTAK.map(function (o) {
    var m = sonMesaj(o.id);
    return '<button class="li" data-oda="' + o.id + '"><span class="ic" style="background:' + o.bg + '"><span data-ic="' + o.ic + '" style="display:flex;color:' + o.renk + '"></span></span>' +
      '<span style="flex:1;min-width:0"><span class="t">' + o.ad + '</span><span class="s">' + (m ? esc(m.ad) + ': ' + (m.enc ? '🔒' : esc((m.txt || '').slice(0, 40))) + ' · ' + ago(m.t) : 'Tüm ekipler') + '</span></span>' +
      (m && Date.now() - m.t < 600000 ? '<span class="dot"></span>' : '') + '</button>';
  }).join('');
  ikonla($('ortakList'));
  $('ortakList').querySelectorAll('svg').forEach(function (s) { s.style.stroke = 'currentColor'; });
  if (!st.odalar.length) $('sifreliList').innerHTML = '<div class="empty" style="padding:18px">Henüz şifreli odan yok.</div>';
  else {
    $('sifreliList').innerHTML = st.odalar.map(function (o) {
      var m = sonMesaj(o.id);
      return '<button class="li" data-oda="' + o.id + '"><span class="ic lock"><span data-ic="kilit" style="display:flex"></span></span>' +
        '<span style="flex:1;min-width:0"><span class="t">' + esc(o.ad) + '</span><span class="s">' + (m ? esc(m.ad) + ' · ' + ago(m.t) : 'Şifreli oda') + '</span></span>' +
        (m && Date.now() - m.t < 600000 ? '<span class="dot"></span>' : '') + '</button>';
    }).join('');
    ikonla($('sifreliList'));
  }
  var yakin = acikSoslar()[0];
  $('oYakin').style.display = yakin ? 'block' : 'none';
  if (yakin) $('oYakin').innerHTML = '● Yardım bekleyen: ' + esc(yakin.durum.join(', ') || 'S.O.S') + (mesafe(yakin) ? ' · ' + mesafe(yakin) : '') + ' &nbsp;<b>Gör ›</b>';
}
document.addEventListener('click', function (e) { var b = e.target.closest('[data-oda]'); if (b) odaAc(b.dataset.oda); });

/* Şifreli oda: aynı ad + şifre = aynı oda. Mesajlar AES-GCM ile şifrelenir. */
var SUBTLE = window.crypto && window.crypto.subtle;
var anahtarlar = {};
function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
var enc = new TextEncoder(), dec = new TextDecoder();
function odaAnahtar(o) {
  if (anahtarlar[o.id]) return Promise.resolve(anahtarlar[o.id]);
  return SUBTLE.importKey('raw', enc.encode(o.sifre), 'PBKDF2', false, ['deriveKey']).then(function (k) {
    return SUBTLE.deriveKey({ name: 'PBKDF2', salt: enc.encode('afet-iletisim|' + o.ad.toLowerCase()), iterations: 20000, hash: 'SHA-256' },
      k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }).then(function (key) { anahtarlar[o.id] = key; return key; });
}
$('odaKurBtn').onclick = function () { $('odaAdIn').value = ''; $('odaSifreIn').value = ''; $('odaOver').classList.add('on'); };
$('odaIptal').onclick = function () { $('odaOver').classList.remove('on'); };
$('odaKaydet').onclick = function () {
  var ad = $('odaAdIn').value.trim(), sifre = $('odaSifreIn').value;
  if (!ad || sifre.length < 4) { toast('Oda adı ve en az 4 karakterlik şifre yaz'); return; }
  if (!SUBTLE) { toast('Bu cihaz şifrelemeyi desteklemiyor'); return; }
  SUBTLE.digest('SHA-256', enc.encode('oda|' + ad.toLowerCase() + '|' + sifre)).then(function (h) {
    var id = 's-' + hex(h).slice(0, 20);
    for (var i = 0; i < st.odalar.length; i++) if (st.odalar[i].id === id) { $('odaOver').classList.remove('on'); odaAc(id); return; }
    st.odalar.push({ id: id, ad: ad, sifre: sifre }); save('odalar', st.odalar);
    $('odaOver').classList.remove('on'); toast('Şifreli odaya girdin: ' + ad); odaAc(id);
  });
};
function odaBul(id) {
  for (var i = 0; i < ORTAK.length; i++) if (ORTAK[i].id === id) return ORTAK[i];
  for (var j = 0; j < st.odalar.length; j++) if (st.odalar[j].id === id) return st.odalar[j];
  return null;
}
function odaAc(id) {
  var o = odaBul(id); if (!o) return;
  st.oda = o; go('oda');
  $('odaAd').textContent = (o.sifre ? '🔒 ' : '') + o.ad;
  $('odaAlt').textContent = o.sifre ? 'Şifreli ekip odası' : 'Ortak oda · tüm ekipler';
  mesajlarCiz();
}
var cozulmus = {};
function mesajlarCiz() {
  var o = st.oda; if (!o) return;
  var liste = st.msgs.filter(function (m) { return m.oda === o.id; }).slice(-80);
  if (!liste.length) { $('msgs').innerHTML = '<div class="empty">Henüz mesaj yok.<br>İlk mesajı sen yaz.</div>'; return; }
  var bekle = [];
  $('msgs').innerHTML = liste.map(function (m) {
    var metin = m.txt;
    if (m.enc) { metin = cozulmus[m.id]; if (metin == null) { metin = '…'; bekle.push(m); } }
    var cls = 'msg' + (m.dev === DEV ? ' ben' : '') + (m.duyuru ? ' duyuru' : '');
    return '<div class="' + cls + '"><div class="k">' + (m.duyuru ? 'DUYURU · ' : '') + esc(m.ad) + (m.ekip ? ' · ' + esc(m.ekip) : '') + ' · ' + saat(m.t) + '</div><div class="m">' + esc(metin) + '</div></div>';
  }).join('');
  $('msgs').scrollTop = $('msgs').scrollHeight;
  if (bekle.length && o.sifre && SUBTLE) {
    odaAnahtar(o).then(function (key) {
      return Promise.all(bekle.map(function (m) {
        return SUBTLE.decrypt({ name: 'AES-GCM', iv: unb64(m.enc.iv) }, key, unb64(m.enc.ct))
          .then(function (p) { cozulmus[m.id] = dec.decode(p); }, function () { cozulmus[m.id] = '(çözülemedi)'; });
      }));
    }).then(function () { if (cur === 'oda') mesajlarCiz(); });
  }
}
function mesajGonder() {
  var t = $('msgIn').value.trim(), o = st.oda; if (!t || !o) return;
  var m = { id: yeniId(), oda: o.id, t: Date.now(), dev: DEV, ad: st.ayar.ad || 'Ekip', ekip: st.ayar.ekip || '', duyuru: $('duyuruMu').checked };
  $('msgIn').value = ''; $('duyuruMu').checked = false;
  function bitir() { st.msgs.push(m); kaydetMsg(); yay('msg', m); mesajlarCiz(); }
  if (o.sifre) {
    if (!SUBTLE) { toast('Bu cihaz şifrelemeyi desteklemiyor'); return; }
    var iv = window.crypto.getRandomValues(new Uint8Array(12));
    odaAnahtar(o).then(function (key) { return SUBTLE.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(t)); })
      .then(function (ct) { m.enc = { iv: b64(iv), ct: b64(ct) }; cozulmus[m.id] = t; bitir(); });
  } else { m.txt = t; bitir(); }
}
function kaydetMsg() { if (st.msgs.length > 600) st.msgs = st.msgs.slice(-600); save('msgs', st.msgs); }
$('msgGonder').onclick = mesajGonder;
$('msgIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); mesajGonder(); } });
/* Bas-konuş: ses sunucusu (Oracle) bağlanınca çalışacak */
var ptt = $('ptt');
ptt.addEventListener('pointerdown', function (e) { e.preventDefault(); ptt.classList.add('live'); ptt.textContent = 'KONUŞUYORSUN…'; vib(30); });
function pttBirak() { if (!ptt.classList.contains('live')) return; ptt.classList.remove('live'); ptt.textContent = 'BAS · KONUŞ'; toast('Sesli telsiz bir sonraki güncellemede (Oracle sunucusu)'); }
ptt.addEventListener('pointerup', pttBirak); ptt.addEventListener('pointerleave', pttBirak); ptt.addEventListener('pointercancel', pttBirak);
ptt.addEventListener('contextmenu', function (e) { e.preventDefault(); });

/* Gelen S.O.S listesi */
function acikSoslar() {
  return st.sos.filter(function (s) { return s.acik && s.dev !== DEV; }).sort(function (a, b) {
    if (!!a.ustlenen !== !!b.ustlenen) return a.ustlenen ? 1 : -1; return (b.u || b.t) - (a.u || a.t);
  });
}
function sosCiz() {
  var acik = acikSoslar(), kapali = st.sos.filter(function (s) { return !s.acik && s.dev !== DEV; }).slice(0, 10);
  $('sSay').textContent = acik.length + ' AÇIK';
  if (!acik.length && !kapali.length) {
    $('sosList').innerHTML = '<div class="empty">Şu an çağrı yok.<br>Yakın moddaki telefonlardan gelen yardım çağrıları burada görünür.</div>'; return;
  }
  $('sosList').innerHTML = acik.concat(kapali).map(function (s) {
    var acil = s.durum.indexOf('Enkaz altındayım') >= 0 || s.durum.indexOf('Yaralıyım') >= 0;
    var etiket = !s.acik ? '<span class="tag" style="background:#059669">KURTULDU</span>' : s.ustlenen ? '<span class="tag" style="background:#0369A1">ÜSTLENİLDİ</span>' : acil ? '<span class="tag" style="background:#DC2626">ACİL</span>' : '<span class="tag" style="background:#B45309">YARDIM</span>';
    var benim = s.ustlenen && s.ustlenen === st.ayar.ekip;
    return '<div class="card sos"><div class="row sp"><b style="font-size:16px">' + esc(s.durum.join(', ') || 'Yardım istiyor') + '</b>' + etiket + '</div>' +
      '<div class="sub" style="font-weight:500">' + (s.ad ? esc(s.ad) + ' · ' : '') + (mesafe(s) ? mesafe(s) + ' · ' : '') + (s.lat ? '±' + (s.acc || '?') + ' m · ' : 'konum yok · ') + ago(s.u || s.t) +
      (s.ustlenen ? '<br><b style="color:var(--blue)">' + esc(s.ustlenen) + ' üstlendi</b>' : '') + '</div>' +
      (s.acik ? '<div class="row" style="gap:8px">' +
        (!s.ustlenen || benim ? '<button class="sm" data-ustlen="' + s.id + '" style="background:' + (benim ? '#059669' : 'var(--red)') + ';color:#fff">' + (benim ? '✓ Ekibin üstlendi' : 'Üstlen') + '</button>' : '') +
        (s.lat ? '<button class="sm" data-yol="' + s.id + '" style="background:var(--bluebg);color:var(--blue)">Yol tarifi</button>' : '') + '</div>' : '') + '</div>';
  }).join('');
}
$('sosList').addEventListener('click', function (e) {
  var u = e.target.closest('[data-ustlen]'), y = e.target.closest('[data-yol]');
  var id = (u || y || {}).dataset; if (!id) return;
  var s = null; for (var i = 0; i < st.sos.length; i++) if (st.sos[i].id === (id.ustlen || id.yol)) s = st.sos[i];
  if (!s) return;
  if (u) { s.ustlenen = s.ustlenen ? '' : (st.ayar.ekip || st.ayar.ad); kaydetSos(); yay('sos', s); sosCiz(); toast(s.ustlenen ? 'Çağrıyı üstlendin · afetzede görecek' : 'Üstlenme geri alındı'); }
  if (y) disAc('https://www.google.com/maps/dir/?api=1&destination=' + s.lat + ',' + s.lng);
});
function disAc(u) { if (ANDROID) AfetAndroid.open(u); else window.open(u, '_blank'); }
function sayilar() {
  var n = acikSoslar().filter(function (s) { return !s.ustlenen; }).length;
  $('oSosSay').textContent = n + ' S.O.S';
  $('navSos').style.display = n ? 'inline' : 'none'; $('navSos').textContent = n;
}
function sosAlarm(s) {
  if (st.rol !== 'ekip') return;
  vib([700, 200, 700, 200, 700]);
  $('alarmT').textContent = (s.durum.join(', ') || 'Yardım istiyor') + (mesafe(s) ? ' · ' + mesafe(s) : '');
  $('alarm').classList.add('on');
}
$('alarmGor').onclick = function () { $('alarm').classList.remove('on'); go('sos'); };
$('alarmKapat').onclick = function () { $('alarm').classList.remove('on'); };

/* Harita (yalnızca açılınca yüklenir) */
var map, katman, leaflet = false;
function haritaAc() {
  if (!leaflet) {
    if (!navigator.onLine) { $('map').innerHTML = '<div class="empty">Harita için internet gerekli.</div>'; return; }
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(l);
    var s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    s.onload = function () { leaflet = true; haritaCiz(); }; document.head.appendChild(s);
  } else setTimeout(haritaCiz, 60);
}
function nokta(lat, lng, renk, yazi) { return L.circleMarker([lat, lng], { radius: 10, color: '#fff', weight: 3, fillColor: renk, fillOpacity: 1 }).bindPopup(yazi); }
function haritaCiz() {
  if (!map) {
    map = L.map('map', { preferCanvas: true }).setView([39, 35], 6);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    katman = L.layerGroup().addTo(map);
  }
  map.invalidateSize(); katman.clearLayers();
  st.sos.forEach(function (s) { if (s.lat && s.acik && s.dev !== DEV) nokta(s.lat, s.lng, s.ustlenen ? '#059669' : '#E8432F', esc(s.durum.join(', ') || 'S.O.S') + (s.ustlenen ? '<br>' + esc(s.ustlenen) + ' üstlendi' : '')).addTo(katman); });
  getPos(function (p) { if (p) { nokta(p.lat, p.lng, '#1D4ED8', 'Sen').addTo(katman); map.setView([p.lat, p.lng], 16); } });
}

/* ---------- Ayarlar ---------- */
function ayarDoldur() {
  $('aAd').value = st.ayar.ad; $('aEkip').value = st.ayar.ekip; $('aTel').value = st.ayar.tel;
  $('aEkipL').style.display = st.rol === 'ekip' ? 'block' : 'none';
  $('ayarGeri').style.display = st.rol === 'ekip' ? 'none' : 'flex';
  temaUygula(load('tema', 'acik')); durumlar();
}
$('aKaydet').onclick = function () {
  st.ayar = { ad: $('aAd').value.trim(), ekip: $('aEkip').value.trim(), tel: $('aTel').value.trim() };
  save('ayar', st.ayar); toast('Kaydedildi'); anaEkran();
};
$('ayarGeri').onclick = function () { anaEkran(); };
$('aRol').onclick = function () { st.rol = null; save('rol', null); go('rol'); };
$('aMesh').onclick = function () {
  if (!MESH) { toast(ANDROID ? 'Uygulamayı güncelle' : 'Şebekesiz mod sadece Android uygulamasında'); return; }
  if (st.meshOn) { AfetAndroid.meshStop(); save('meshPref', false); } else { meshBaslat(); save('meshPref', true); }
};
if (ANDROID) { $('apkBtn').textContent = 'Güncellemeleri kontrol et'; $('apkBtn').onclick = function () { AfetAndroid.checkUpdate(); }; }
else $('apkBtn').onclick = function () { disAc('https://github.com/ozdemiraltuntas/afet-iletisim/releases/latest'); };
$('ver').textContent = 'Afet İletişim · web ' + VERSION + (ANDROID ? ' · uygulama ' + AfetAndroid.version() : '');

/* =====================================================================
   ŞEBEKESİZ MOD (Bluetooth + Wi-Fi, Android) — telefondan telefona, köprülü
   ===================================================================== */
function meshBaslat() { if (MESH) AfetAndroid.meshStart(st.ayar.ad || (st.rol === 'ekip' ? 'Ekip' : 'Afetzede')); }
function yay(k, d) {
  d.u = Date.now();
  if (MESH && st.meshOn && st.peers) AfetAndroid.meshSend(JSON.stringify({ k: k, d: d, ttl: 10 }), '');
}
function al(p, kimden) {
  var d = p.d; if (!d || !d.id) return;
  var arr = p.k === 'sos' ? st.sos : p.k === 'msg' ? st.msgs : null; if (!arr) return;
  var i = -1, yeni = false;
  for (var j = 0; j < arr.length; j++) if (arr[j].id === d.id) { i = j; break; }
  if (i < 0) { arr.push(d); yeni = true; }
  else if ((d.u || 0) > (arr[i].u || 0)) arr[i] = d;
  else return;
  arr.sort(function (a, b) { return p.k === 'sos' ? b.t - a.t : a.t - b.t; });
  if (p.k === 'sos') kaydetSos(); else kaydetMsg();
  if ((p.ttl || 0) > 1 && st.peers > 1) AfetAndroid.meshSend(JSON.stringify({ k: p.k, d: d, ttl: p.ttl - 1 }), kimden || '');
  if (p.k === 'sos' && yeni && d.acik && d.dev !== DEV) sosAlarm(d);
  if (p.k === 'msg' && yeni && st.rol === 'ekip' && d.dev !== DEV) {
    var o = odaBul(d.oda);
    if (o && d.duyuru) { vib([300, 100, 300]); toast('DUYURU · ' + o.ad + ': ' + (d.txt || 'şifreli mesaj')); }
    else if (o && !(cur === 'oda' && st.oda && st.oda.id === o.id)) toast(o.ad + ' · ' + d.ad + ': ' + (d.enc ? 'yeni mesaj' : (d.txt || '').slice(0, 50)));
  }
  yenile();
}
function yenile() {
  if (st.rol === 'ekip') sayilar();
  if (cur === 'odalar') odalarCiz(); else if (cur === 'sos') sosCiz(); else if (cur === 'oda') mesajlarCiz();
  else if (cur === 'yardim') yardimCiz(); else if (cur === 'harita' && map) haritaCiz();
}
window.afetMesh = {
  onPeers: function (n, acik) { st.peers = n; st.meshOn = acik; durumlar(); if (cur === 'yardim') yardimCiz(); },
  onPeer: function (id) {
    st.sos.slice(0, 60).forEach(function (d) { AfetAndroid.meshSendTo(JSON.stringify({ k: 'sos', d: d, ttl: 10 }), id); });
    st.msgs.slice(-150).forEach(function (d) { AfetAndroid.meshSendTo(JSON.stringify({ k: 'msg', d: d, ttl: 10 }), id); });
  },
  onMsg: function (s, kimden) { try { al(JSON.parse(s), kimden); } catch (e) {} },
  onStatus: function (t) { toast(t); }
};

/* ---------- Başlat ---------- */
if (st.msgs.length && st.msgs[0].t > st.msgs[st.msgs.length - 1].t) st.msgs.reverse();
anaEkran(); getPos(); durumlar();
if (MESH && st.rol && (load('meshPref', true) || !navigator.onLine || st.aktif)) meshBaslat();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
