/* Afet İletişim 0.4 — web + Android (WebView) ortak uygulama
   Şebekesiz mod (Android): her şey Bluetooth + Wi-Fi ile telefondan telefona, köprülü aktarılır. */
'use strict';
var VERSION = '0.4.3';
/* Telsiz çağrı kodu: varsa ismin başında rozet olarak görünür */
function kodlu(kod, ad) { return (kod ? '<span class="kod">' + esc(kod) + '</span>' : '') + esc(ad || ''); }
var ANDROID = !!window.AfetAndroid;
function bridge(f) { return ANDROID && typeof AfetAndroid[f] === 'function'; }
var MESH = bridge('meshStart'), TORCH = bridge('torch');

/* ---------------- İkonlar (çizgi SVG) ---------------- */
var IC = {
  sos: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/>',
  kalkan: '<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  bilgi: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.2"/>',
  uyari: '<path d="M12 3l10 17H2z"/><path d="M12 10v4M12 17v.2"/>',
  geri: '<path d="M15 5l-7 7 7 7"/>', ileri: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  kilit: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  ayar: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  harita: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  ses: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 010 6M19 6a8 8 0 010 12"/>',
  fener: '<path d="M8 3h8l-1 6H9z"/><path d="M9 9h6v12H9zM12 13v3"/>',
  kalp: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/>',
  mesaj: '<path d="M4 5h16v11H9l-5 4z"/>', oda: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
  tik: '<path d="M5 12l5 5L20 7"/>', arti: '<path d="M12 5v14M5 12h14"/>',
  kisi: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
  kisiler: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14c2.8 0 5 2.2 5 5"/>',
  saat: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  mik: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
  kamera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  gonder: '<path d="M4 12l16-8-6 16-3-7z"/>',
  radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12l6-6"/>',
  bt: '<path d="M7 7l10 10-5 4V3l5 4L7 17"/>',
  indir: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', degis: '<path d="M4 7h13l-3-3M20 17H7l3 3"/>',
  sil: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  el: '<path d="M8 13V5a1.5 1.5 0 013 0v6M11 11V4a1.5 1.5 0 013 0v7M14 11V6a1.5 1.5 0 013 0v8c0 4-2.5 7-6 7s-5-2-6.5-4.5L3 13a1.5 1.5 0 012.5-1.5L8 14"/>',
  zil: '<path d="M6 16v-5a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20a2 2 0 004 0"/>',
  davet: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M19 8v6M16 11h6"/>',
  dunya: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  vinc: '<path d="M4 21h16M7 21V5l9-2v4M7 7h12M16 7v5M14 12h4v3h-4z"/>',
  haç: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 7v10M7 12h10"/>',
  kutu: '<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7M12 11v10"/>',
  araba: '<path d="M3 13l2-5h14l2 5v5H3z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="16.5" cy="18" r="1.5"/><path d="M3 13h18"/>',
  cadir: '<path d="M12 3L2 21h20z"/><path d="M9 21l3-7 3 7"/>',
  catal: '<path d="M7 3v8a2 2 0 004 0V3M9 11v10M17 3c-2 0-3 3-3 7h3v11"/>',
  damla: '<path d="M12 3s7 7.5 7 12a7 7 0 01-14 0c0-4.5 7-12 7-12z"/>',
  anten: '<path d="M12 10v11M8 21h8"/><circle cx="12" cy="8" r="2"/><path d="M7 4a7 7 0 000 8M17 4a7 7 0 010 8"/>',
  pati: '<circle cx="8" cy="8" r="2"/><circle cx="16" cy="8" r="2"/><circle cx="5" cy="13" r="1.8"/><circle cx="19" cy="13" r="1.8"/><path d="M12 13c-3 0-5 3-5 5s2 2 5 2 5 0 5-2-2-5-5-5z"/>'
};
function svg(n) { return '<svg viewBox="0 0 24 24">' + (IC[n] || '') + '</svg>'; }
function ikonla(kok) { (kok || document).querySelectorAll('[data-ic]').forEach(function (el) { if (!el.querySelector('svg')) el.insertAdjacentHTML('afterbegin', svg(el.dataset.ic)); }); }
ikonla();

/* ---------------- Yardımcılar ---------------- */
function $(id) { return document.getElementById(id); }
function load(k, d) { try { var v = localStorage.getItem('afet_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem('afet_' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ago(t) { var m = Math.round((Date.now() - t) / 60000); if (m < 1) return 'şimdi'; if (m < 60) return m + ' dk önce'; var h = Math.round(m / 60); if (h < 24) return h + ' sa önce'; return Math.round(h / 24) + ' gün önce'; }
function saat(t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
var toastT;
function toast(t) { var e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { e.classList.remove('on'); }, 2800); }
function vib(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
function bas(ad) { return (ad || '?').trim().split(/\s+/).slice(0, 2).map(function (x) { return x.charAt(0); }).join('').toUpperCase(); }
var RENKLER = ['#2563EB', '#DB2777', '#059669', '#D97706', '#7C3AED', '#0891B2', '#E5352B', '#4F46E5'];
function renk(s) { var h = 0; s = s || ''; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return RENKLER[Math.abs(h) % RENKLER.length]; }
function kapat(id) { $(id).classList.remove('on'); }
document.addEventListener('click', function (e) {
  var k = e.target.closest('[data-kapat]'); if (k) { kapat(k.dataset.kapat); if (k.dataset.kapat === 'cagri') zilDur(); return; }
  var g = e.target.closest('[data-go]'); if (g) go(g.dataset.go);
});

/* ---------------- Veriler ---------------- */
var DEV = load('dev', null);
if (!DEV) { DEV = 'd' + Math.random().toString(36).slice(2, 10); save('dev', DEV); }
var sayac = 0;
function yeniId() { sayac++; return DEV + '-' + Date.now().toString(36) + '-' + sayac; }
var SINIR = { sos: 300, msg: 400, oda: 100, istek: 200, kim: 200, ozel: 100 };
var db = {};
Object.keys(SINIR).forEach(function (k) { db[k] = load('db_' + k, []); });
function dbKaydet(k) {
  var a = db[k];
  if (a.length > SINIR[k]) { a.sort(function (x, y) { return (y.u || y.t || 0) - (x.u || x.t || 0); }); a.length = SINIR[k]; }
  if (!save('db_' + k, a) && k === 'msg') {             /* depo doluysa eski fotoğrafları at */
    a.sort(function (x, y) { return x.t - y.t; });
    for (var i = 0; i < a.length / 2; i++) { if (a[i].f) a[i].f = null; }
    save('db_' + k, a);
  }
}
function bul(k, id) { for (var i = 0; i < db[k].length; i++) if (db[k][i].id === id) return db[k][i]; return null; }
/* Ekle ya da güncelle: daha yeni (u) ise yaz. Dönüş: 'yeni' | 'guncel' | '' */
function ekle(k, d) {
  var a = db[k];
  for (var i = 0; i < a.length; i++) if (a[i].id === d.id) {
    if ((d.u || 0) > (a[i].u || 0)) { a[i] = d; dbKaydet(k); return 'guncel'; }
    return '';
  }
  a.push(d); dbKaydet(k); return 'yeni';
}
var st = {
  rol: load('rol', null),
  profil: load('profil', { ad: '', kurum: '', ekip: '', gorev: '', tel: '' }),
  bilgi: load('bilgi', null),          /* vatandaşın acil durum bilgileri (KVKK: sadece S.O.S ile paylaşılır) */
  ekipOdalar: load('ekipOdalar', []), /* {id, ad, sifre} — şifre sadece bu telefonda */
  aktif: load('aktifSos', null),
  durum: load('durum', []),
  okundu: load('okundu', {}),
  pos: null, peers: 0, meshOn: false, oda: null, sonOda: load('sonOda', 'g-koordinasyon')
};
if (st.aktif && typeof st.aktif === 'object') st.aktif = st.aktif.id || null;

/* ---------------- Odalar ---------------- */
var GOREV = [
  ['koordinasyon', 'Koordinasyon', 'dunya', '#3B82F6', '#1E40AF'], ['arama', 'Arama Tarama', 'radar', '#F43F5E', '#B91C1C'],
  ['enkaz', 'Enkaz Kaldırma', 'vinc', '#FB923C', '#C2410C'], ['saglik', 'Sağlık', 'haç', '#EC4899', '#BE185D'],
  ['lojistik', 'Lojistik', 'kutu', '#F59E0B', '#B45309'], ['ulasim', 'Ulaşım', 'araba', '#06B6D4', '#0E7490'],
  ['barinma', 'Barınma', 'cadir', '#8B5CF6', '#6D28D9'], ['iase', 'İaşe / Gıda', 'catal', '#84CC16', '#4D7C0F'],
  ['su', 'Su ve Hijyen', 'damla', '#38BDF8', '#0369A1'], ['guvenlik', 'Güvenlik', 'kalkan', '#64748B', '#334155'],
  ['iletisim', 'Haberleşme', 'anten', '#6366F1', '#4338CA'], ['psiko', 'Psikososyal Destek', 'kalp', '#FB7185', '#E11D48'],
  ['hayvan', 'Hayvan Kurtarma', 'pati', '#CA8A04', '#854D0E'], ['gonullu', 'Gönüllü Yönetimi', 'kisiler', '#10B981', '#047857']
].map(function (g) { return { id: 'g-' + g[0], ad: g[1], ic: g[2], c1: g[3], c2: g[4] }; });
function odaBul(id) {
  if (!id) return null;
  for (var i = 0; i < GOREV.length; i++) if (GOREV[i].id === id) return GOREV[i];
  if (/^k-\d+$/.test(id)) { var n = +id.slice(2); if (n >= 1 && n <= 100) return { id: id, ad: 'Kanal ' + n, ic: 'anten', c1: '#3B82F6', c2: '#2348C9', kanal: n }; }
  for (var j = 0; j < st.ekipOdalar.length; j++) if (st.ekipOdalar[j].id === id) { var o = st.ekipOdalar[j]; return { id: o.id, ad: o.ad, sifre: o.sifre, ic: 'kilit', c1: '#334155', c2: '#0F172A', ekip: true }; }
  return null;
}

/* ---------------- Tema ---------------- */
function temaUygula(t) {
  document.documentElement.setAttribute('data-tema', t);
  document.querySelector('meta[name=theme-color]').setAttribute('content', t === 'koyu' ? '#0A0F1C' : '#F2F4F8');
  document.querySelectorAll('#temaSeg button').forEach(function (b) { b.classList.toggle('on', b.dataset.tema === t); });
  if (bridge('statusBar')) AfetAndroid.statusBar(t === 'koyu' ? '#0A0F1C' : '#F2F4F8', t !== 'koyu');
}
temaUygula(load('tema', 'acik'));
document.querySelectorAll('#temaSeg button').forEach(function (b) { b.onclick = function () { save('tema', b.dataset.tema); temaUygula(b.dataset.tema); }; });

/* ---------------- Ekran yönetimi ---------------- */
var cur = '';
var NAV = { odalar: 1, sos: 1, harita: 1, kisiler: 1, ayar: 1 };
function go(s) {
  if (s === 'vk') vkDoldur();
  if (s === 'ek') ekDoldur();
  cur = s;
  document.querySelectorAll('.scr').forEach(function (e) { e.classList.toggle('on', e.id === 's-' + s); });
  $('nav').classList.toggle('on', st.rol === 'ekip' && !!NAV[s]);
  document.querySelectorAll('#nav button').forEach(function (b) { b.classList.toggle('on', b.dataset.go === s); });
  if (s !== 'oda') { st.oda = null; varligiYay(); }
  if (s === 'odalar') odalarCiz();
  if (s === 'sos') sosCiz();
  if (s === 'harita') haritaAc();
  if (s === 'kisiler') kisilerCiz();
  if (s === 'ayar') ayarCiz();
  if (s === 'yardim') yardimCiz();
}
function anaEkran() { go(st.rol === 'ekip' ? 'odalar' : st.rol === 'yardim' ? 'yardim' : 'rol'); }
window.afetBack = function () {
  var acik = document.querySelector('.over.on, .tam.on, .foto.on');
  if (acik) { acik.classList.remove('on'); zilDur(); return true; }
  if (cur === 'oda') { go('odalar'); return true; }
  if (cur === 'vk' || cur === 'ek') { if (st.rol) anaEkran(); else go('rol'); return true; }
  var ana = st.rol === 'ekip' ? 'odalar' : st.rol === 'yardim' ? 'yardim' : 'rol';
  if (cur !== ana) { go(ana); return true; }
  return false;
};

/* ---------------- Konum, internet, durum etiketleri ---------------- */
function getPos(cb) {
  if (!navigator.geolocation) { cb && cb(null); return; }
  navigator.geolocation.getCurrentPosition(function (p) {
    st.pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) };
    etiketler(); cb && cb(st.pos);
  }, function () { st.pos = null; etiketler(); cb && cb(null); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 20000 });
}
function cam(el, renkSinif, metin) { el.innerHTML = '<i class="' + renkSinif + '"></i>' + metin; }
function etiketler() {
  var net = navigator.onLine;
  var mesh = !MESH ? ['k', ANDROID ? 'Yakın mod: güncelle' : 'Yakın mod: sadece APK'] : st.meshOn ? (st.peers ? ['', 'Yakın mod: ' + st.peers + ' telefon'] : ['s', 'Yakın mod: aranıyor']) : ['k', 'Yakın mod kapalı'];
  var gps = st.pos ? ['', 'Konum ±' + st.pos.acc + ' m'] : ['k', 'Konum kapalı'];
  [['yNet', 'yMesh', 'yGps'], ['oNet', 'oMesh', 'oKisi']].forEach(function (g) {
    cam($(g[0]), net ? '' : 'k', net ? 'İnternet var' : 'İnternet yok');
    cam($(g[1]), mesh[0], mesh[1]);
  });
  cam($('yGps'), gps[0], gps[1]);
  var yakin = kisilerListe().length;
  cam($('oKisi'), yakin ? '' : 's', yakin + ' ekip üyesi yakında');
  $('konumUyari').style.display = st.pos ? 'none' : 'flex';
  $('aMeshS').textContent = !MESH ? (ANDROID ? 'Uygulamayı güncelle' : 'Sadece Android uygulamasında') : st.meshOn ? 'Açık · ' + st.peers + ' telefona bağlı (dokun: kapat)' : 'Kapalı (dokun: aç)';
  $('aKonumS').textContent = st.pos ? 'Açık · ±' + st.pos.acc + ' m' : 'Kapalı — dokun ve aç';
}
window.addEventListener('online', etiketler);
window.addEventListener('offline', function () { etiketler(); if (MESH && !st.meshOn) { meshBaslat(); toast('İnternet yok · Şebekesiz mod açıldı'); } });
function konumAc() { if (bridge('konumAyar')) AfetAndroid.konumAyar(); else toast('Telefon ayarlarından konumu ve tarayıcıya konum iznini aç'); setTimeout(function () { getPos(); }, 4000); }
$('konumAcBtn').onclick = konumAc; $('aKonum').onclick = function () { if (st.pos) toast('Konum açık'); else konumAc(); };
function mesafeM(a) { if (!st.pos || !a || !a.lat) return null; var r = Math.PI / 180, x = (a.lat - st.pos.lat) * r, y = (a.lng - st.pos.lng) * r; var h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(st.pos.lat * r) * Math.cos(a.lat * r) * Math.sin(y / 2) * Math.sin(y / 2); return 2 * 6371000 * Math.asin(Math.sqrt(h)); }
function mesafe(a) { var m = mesafeM(a); return m == null ? '' : m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km'; }

/* =================== GİRİŞ AKIŞI =================== */
$('rolYardim').onclick = function () { if (load('vkGordu', false)) { rolSec('yardim'); } else { st.vkIlk = true; go('vk'); } };
$('rolEkip').onclick = function () { go('ek'); };
function rolSec(r) { st.rol = r; save('rol', r); if (MESH) meshBaslat(); anaEkran(); getPos(); }

/* Vatandaş: acil durum bilgileri */
var kanSec = '';
document.querySelectorAll('#vKan button').forEach(function (b) { b.onclick = function () { kanSec = kanSec === b.textContent ? '' : b.textContent; vkKan(); }; });
function vkKan() { document.querySelectorAll('#vKan button').forEach(function (b) { b.classList.toggle('sel', b.textContent === kanSec); }); }
function vkDoldur() {
  var b = st.bilgi || {};
  $('vAd').value = b.ad || ''; kanSec = b.kan || ''; vkKan();
  $('vYas').value = b.yas || ''; $('vKisi').value = b.kisi || ''; $('vSaglik').value = b.saglik || '';
  $('vAlerji').value = b.alerji || ''; $('vEngel').value = b.engel || ''; $('vYakin').value = b.yakin || '';
  $('vRiza').checked = !!st.bilgi;
}
$('vKaydet').onclick = function () {
  var b = { ad: $('vAd').value.trim(), kan: kanSec, yas: $('vYas').value, kisi: $('vKisi').value, saglik: $('vSaglik').value.trim(),
    alerji: $('vAlerji').value.trim(), engel: $('vEngel').value.trim(), yakin: $('vYakin').value.trim() };
  var dolu = Object.keys(b).some(function (k) { return b[k]; });
  if (dolu && !$('vRiza').checked) { toast('Paylaşım için onay kutusunu işaretle ya da “Bilgi vermeden devam et”'); return; }
  st.bilgi = dolu ? b : null; save('bilgi', st.bilgi); save('vkGordu', true);
  var s = aktifSos(); if (s) { s.bilgi = st.bilgi; yayinla('sos', s); }
  toast(dolu ? 'Acil durum bilgilerin kaydedildi' : 'Kaydedildi');
  if (st.rol !== 'yardim') rolSec('yardim'); else go('yardim');
};
$('vAtla').onclick = function () { save('vkGordu', true); if (st.rol !== 'yardim') rolSec('yardim'); else go('yardim'); };
$('vkGeri').onclick = function () { if (st.rol) anaEkran(); else go('rol'); };

/* Ekip kaydı */
function ekDoldur() {
  var p = st.profil; $('eAd').value = p.ad || ''; $('eKurum').value = p.kurum || ''; $('eEkip').value = p.ekip || '';
  $('eGorev').value = p.gorev || ''; $('eTel').value = p.tel || ''; $('eKod').value = p.kod || ''; $('eBeyan').checked = st.rol === 'ekip';
  $('eKaydet').textContent = st.rol === 'ekip' ? 'KAYDET' : 'EKİP OLARAK GİRİŞ YAP';
}
$('ekGeri').onclick = function () { if (st.rol === 'ekip') go('ayar'); else go('rol'); };
$('eKaydet').onclick = function () {
  var p = { ad: $('eAd').value.trim(), kurum: $('eKurum').value, ekip: $('eEkip').value.trim(), gorev: $('eGorev').value, tel: $('eTel').value.trim(), kod: $('eKod').value.trim().toUpperCase() };
  if (!p.ad || !p.kurum || !p.ekip || !p.gorev) { toast('Ad, kurum, ekip ve görev zorunlu'); return; }
  if (!$('eBeyan').checked) { toast('Devam etmek için beyan kutusunu işaretle'); return; }
  st.profil = p; save('profil', p);
  if (st.rol !== 'ekip') { rolSec('ekip'); toast('Hoş geldin ' + p.ad.split(' ')[0]); } else { toast('Kaydedildi'); go('ayar'); }
  varligiYay();
};

/* =================== AFETZEDE =================== */
function aktifSos() { return st.aktif ? bul('sos', st.aktif) : null; }
document.querySelectorAll('#durum .chip').forEach(function (b) {
  b.onclick = function () {
    var d = b.dataset.d, i = st.durum.indexOf(d);
    if (i < 0) st.durum.push(d); else st.durum.splice(i, 1);
    save('durum', st.durum); vib(15); yardimCiz();
    var s = aktifSos(); if (s) { s.durum = st.durum.slice(); yayinla('sos', s); }
  };
});
function yardimCiz() {
  document.querySelectorAll('#durum .chip').forEach(function (b) { b.classList.toggle('sel', st.durum.indexOf(b.dataset.d) >= 0); });
  var s = aktifSos();
  $('sosBig').classList.toggle('sent', !!s);
  $('sosAlt').textContent = s ? 'Gönderildi · yenilemek için basılı tut' : '3 saniye basılı tut';
  ['yDurum', 'smsBtn', 'iyiyimBtn'].forEach(function (id) { $(id).style.display = s ? 'flex' : 'none'; });
  var b = st.bilgi;
  $('yBilgi').textContent = b ? [b.kan, b.saglik ? 'sağlık bilgisi' : '', b.yakin ? 'yakını' : ''].filter(Boolean).join(' · ') || 'Eklendi' : 'Eklenmedi · kan grubu, sağlık, yakının';
  if (s) {
    var y = '<b>Çağrın yayında.</b> Son gönderim ' + ago(s.u || s.t) + '. ';
    if (MESH && st.meshOn) y += st.peers ? 'Yakın modda ' + st.peers + ' telefona ulaştı, onlar da ekiplere aktarıyor.' : 'Yakındaki telefonlar aranıyor…';
    else if (!MESH) y += 'Şebekesiz iletim için Android uygulamasını kullan.';
    if (!s.lat) y += ' <b>Konum alınamadı — konumu aç.</b>';
    if (s.ustlenen) y = '<b>✓ ' + esc(s.ustlenen) + ' çağrını aldı, yardım geliyor.</b> ' + y;
    $('yDurum').innerHTML = svg('tik') + '<span>' + y + '</span>';
  }
  etiketler();
}
/* 3 saniye basılı tut → gönder */
var basT = null, basN = 0, big = $('sosBig');
function basBasla(e) {
  e.preventDefault(); basN = 3; big.classList.add('basili'); $('sosAlt').textContent = 'Bırakma… 3'; vib(50);
  basT = setInterval(function () { basN--; if (basN > 0) { $('sosAlt').textContent = 'Bırakma… ' + basN; vib(50); } else { basBirak(true); sosGonder(); } }, 1000);
}
function basBirak(tamam) { big.classList.remove('basili'); if (basT) { clearInterval(basT); basT = null; if (tamam !== true) yardimCiz(); } }
['pointerup', 'pointerleave', 'pointercancel'].forEach(function (e) { big.addEventListener(e, basBirak); });
big.addEventListener('pointerdown', basBasla);
big.addEventListener('contextmenu', function (e) { e.preventDefault(); });
function sosGonder() {
  vib([300, 120, 300]); $('sosAlt').textContent = 'Konum alınıyor…';
  if (MESH && !st.meshOn) meshBaslat();
  getPos(function (p) {
    var s = aktifSos();
    if (!s) { s = { id: yeniId(), t: Date.now(), dev: DEV, acik: true, ustlenen: '' }; st.aktif = s.id; save('aktifSos', s.id); }
    if (p) { s.lat = p.lat; s.lng = p.lng; s.acc = p.acc; }
    s.durum = st.durum.slice(); s.acik = true; s.bilgi = st.bilgi || null; s.ad = (st.bilgi && st.bilgi.ad) || '';
    yayinla('sos', s); yardimCiz();
    toast(p ? 'S.O.S gönderildi · konumun eklendi' : 'S.O.S gönderildi · konum alınamadı!');
  });
}
setInterval(function () {  /* açık çağrıda her dakika konumu yenile, yeni gelen ekiplere de ulaşsın */
  var s = aktifSos(); if (!s || !s.acik) return;
  getPos(function (p) { if (p) { s.lat = p.lat; s.lng = p.lng; s.acc = p.acc; } yayinla('sos', s); if (cur === 'yardim') yardimCiz(); });
}, 60000);
$('konumBtn').onclick = sosGonder;
$('iyiyimBtn').onclick = function () {
  var s = aktifSos();
  if (s) { s.acik = false; s.bilgi = null; yayinla('sos', s); }  /* KVKK: kapanınca kişisel bilgiler kaldırılır */
  st.aktif = null; save('aktifSos', null); dudukDur(); fenerDur(); yardimCiz(); toast('S.O.S kapatıldı · “İyiyim” bilgisi gönderildi');
};
function sosMetni(s) {
  var t = 'S.O.S! ' + (s.durum && s.durum.length ? s.durum.join(', ') : 'Yardım lazım') + '.';
  if (s.lat) t += ' Konum: https://maps.google.com/?q=' + s.lat.toFixed(6) + ',' + s.lng.toFixed(6);
  if (st.bilgi && st.bilgi.ad) t += ' (' + st.bilgi.ad + (st.bilgi.kan ? ', kan: ' + st.bilgi.kan : '') + ')';
  return t + ' — Afet İletişim';
}
$('smsBtn').onclick = function () {
  var s = aktifSos(); if (!s) return; var t = sosMetni(s);
  if (bridge('share')) { AfetAndroid.share(t); return; }
  if (navigator.share) { navigator.share({ text: t }).catch(function () {}); return; }
  location.href = 'sms:' + ((st.bilgi && st.bilgi.yakin) || '').replace(/\s/g, '') + (/iPhone|iPad/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(t);
};
/* Düdük */
var ac, dudukAcik = false, dT;
function sesBaglam() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } }
function bip(fr, sure, guc) { var c = sesBaglam(); if (!c) return; var o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = fr; g.gain.value = guc || .8; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + sure); }
function duduk() {
  if (dudukAcik) { dudukDur(); return; }
  if (!sesBaglam()) { toast('Bu telefon ses çalamıyor'); return; }
  dudukAcik = true; $('dudukBtn').classList.add('on'); $('dudukT').textContent = 'Durdur';
  var n = 0; (function d() { if (!dudukAcik) return; bip(3150, .35, .9); vib(300); n++; dT = setTimeout(d, n % 3 === 0 ? 1300 : 500); })();
}
function dudukDur() { dudukAcik = false; clearTimeout(dT); $('dudukBtn').classList.remove('on'); $('dudukT').textContent = 'Düdük'; }
$('dudukBtn').onclick = duduk;
/* El feneri: S.O.S ışık işareti (… --- …) */
var fenerAcik = false, fT;
function fenerDur() { fenerAcik = false; clearTimeout(fT); if (TORCH) AfetAndroid.torch(false); $('fenerBtn').classList.remove('on'); $('fenerT').textContent = 'El feneri'; }
$('fenerBtn').onclick = function () {
  if (!TORCH) { toast(ANDROID ? 'Uygulamayı güncelle (Ayarlar)' : 'El feneri Android uygulamasında çalışır'); return; }
  if (fenerAcik) { fenerDur(); return; }
  fenerAcik = true; $('fenerBtn').classList.add('on'); $('fenerT').textContent = 'Kapat';
  var desen = [200, 200, 200, 200, 200, 600, 600, 200, 600, 200, 600, 600, 200, 200, 200, 200, 200, 1400], i = 0;
  (function a() { if (!fenerAcik) return; AfetAndroid.torch(i % 2 === 0); fT = setTimeout(a, desen[i % desen.length]); i++; })();
};

/* =================== ŞİFRELEME (ekip odaları) =================== */
var SUBTLE = window.crypto && window.crypto.subtle, enc = window.TextEncoder ? new TextEncoder() : null, dec = window.TextDecoder ? new TextDecoder() : null;
var anahtar = {}, cozCache = {};
function hex(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
function b64(b) { var s = '', a = new Uint8Array(b); for (var i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return btoa(s); }
function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
function odaAnahtar(o) {
  if (anahtar[o.id]) return Promise.resolve(anahtar[o.id]);
  return SUBTLE.importKey('raw', enc.encode(o.sifre), 'PBKDF2', false, ['deriveKey']).then(function (k) {
    return SUBTLE.deriveKey({ name: 'PBKDF2', salt: enc.encode('afet-iletisim|' + o.ad.toLowerCase()), iterations: 20000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }).then(function (k) { anahtar[o.id] = k; return k; });
}
function sifrele(o, obj) {
  var iv = window.crypto.getRandomValues(new Uint8Array(12));
  return odaAnahtar(o).then(function (k) { return SUBTLE.encrypt({ name: 'AES-GCM', iv: iv }, k, enc.encode(JSON.stringify(obj))); })
    .then(function (ct) { return { iv: b64(iv), ct: b64(ct) }; });
}
function coz(o, e) {
  var key = o.id + e.iv; if (cozCache[key] !== undefined) return Promise.resolve(cozCache[key]);
  return odaAnahtar(o).then(function (k) { return SUBTLE.decrypt({ name: 'AES-GCM', iv: unb64(e.iv) }, k, unb64(e.ct)); })
    .then(function (p) { cozCache[key] = JSON.parse(dec.decode(p)); return cozCache[key]; }, function () { cozCache[key] = null; return null; });
}
function cozHazir(o, e) { var v = o && e ? cozCache[o.id + e.iv] : undefined; return v; }

/* Ekip odası üyelik bilgisi (şifreli "oda" kaydı) */
function metaKayit(id) { return bul('oda', id); }
function meta(o) { var m = metaKayit(o.id); return m ? cozHazir(o, m.enc) : null; }
function benUye(m) { return m && (m.sahip === DEV || m.uye.some(function (x) { return x.dev === DEV; })); }
function benYonetici(m) { return m && (m.sahip === DEV || (m.yon || []).indexOf(DEV) >= 0); }
function metaYaz(o, m) { return sifrele(o, m).then(function (e) { var kayit = { id: o.id, enc: e }; cozCache[o.id + e.iv] = m; yayinla('oda', kayit); }); }
function hepsiniCoz() {   /* elimizdeki tüm şifreli kayıtları çöz, sonra ekranı yenile */
  if (!SUBTLE) return Promise.resolve();
  var is = [];
  st.ekipOdalar.forEach(function (eo) {
    var o = odaBul(eo.id), m = metaKayit(eo.id);
    if (m && cozHazir(o, m.enc) === undefined) is.push(coz(o, m.enc));
    db.istek.forEach(function (r) { if (r.oda === eo.id && cozHazir(o, r.enc) === undefined) is.push(coz(o, r.enc)); });
  });
  return Promise.all(is);
}
function hex20(s) { return SUBTLE.digest('SHA-256', enc.encode(s)).then(function (h) { return hex(h).slice(0, 20); }); }
var odaMod = 'kur';
$('odaKurBtn').onclick = function () { odaSheet('kur'); };
$('odaKatilBtn').onclick = function () { odaSheet('katil'); };
function odaSheet(mod, ad) {
  odaMod = mod; $('odaAdIn').value = ad || ''; $('odaSifreIn').value = '';
  $('odaOverT').textContent = mod === 'kur' ? 'Ekip odası kur' : 'Ekip odasına katıl';
  $('odaOverS').textContent = mod === 'kur' ? 'Odanın yöneticisi sen olursun. Şifreyi sadece ekibinle paylaş; katılmak isteyenleri sen onaylarsın.' : 'Yöneticiden aldığın oda adını ve şifreyi yaz. Yönetici onaylayınca mesajları görürsün.';
  $('odaOver').classList.add('on'); setTimeout(function () { $(ad ? 'odaSifreIn' : 'odaAdIn').focus(); }, 200);
}
$('odaKaydet').onclick = function () {
  var ad = $('odaAdIn').value.trim(), sifre = $('odaSifreIn').value;
  if (!ad || sifre.length < 4) { toast('Oda adı ve en az 4 karakterlik şifre yaz'); return; }
  if (!SUBTLE) { toast('Bu cihaz şifrelemeyi desteklemiyor'); return; }
  hex20('oda|' + ad.toLowerCase() + '|' + sifre).then(function (h) {
    var id = 'e-' + h;
    if (!odaBul(id)) { st.ekipOdalar.push({ id: id, ad: ad, sifre: sifre }); save('ekipOdalar', st.ekipOdalar); }
    var o = odaBul(id); kapat('odaOver');
    var mk = metaKayit(id);
    var devam = mk ? coz(o, mk.enc) : Promise.resolve(null);
    devam.then(function (m) {
      if (odaMod === 'kur' && !m) {
        m = { ad: ad, sahip: DEV, yon: [DEV], uye: [{ dev: DEV, ad: st.profil.ad, ekip: st.profil.ekip, kod: st.profil.kod || '' }], red: [] };
        return metaYaz(o, m).then(function () { toast('Oda kuruldu · yöneticisi sensin'); odaAc(id); });
      }
      if (m && benUye(m)) { odaAc(id); return; }
      return sifrele(o, { ad: st.profil.ad, kod: st.profil.kod || '', ekip: st.profil.ekip, kurum: st.profil.kurum, gorev: st.profil.gorev }).then(function (e) {
        yayinla('istek', { id: id + '|' + DEV, oda: id, dev: DEV, enc: e, t: Date.now() });
        toast(m ? 'Katılım isteğin yöneticiye gönderildi' : 'Oda bulunamadı henüz; istek yakındaki telefonlara iletildi');
        odaAc(id);
      });
    });
  });
};

/* =================== ODALAR =================== */
var oSeg = 'gorev';
document.querySelectorAll('#oSeg button').forEach(function (b) { b.onclick = function () { oSeg = b.dataset.s; odalarCiz(); }; });
function simdi() { return Date.now(); }
function odadakiler(odaId) {   /* son 10 dakikada bu odada görünen ekip üyeleri */
  return db.kim.filter(function (k) { return k.oda === odaId && k.dev !== DEV && simdi() - (k.u || 0) < 600000; });
}
function sonMsg(odaId) { var s = null; db.msg.forEach(function (m) { if (m.oda === odaId && (!s || m.t > s.t)) s = m; }); return s; }
function okunmamis(odaId) { var t = st.okundu[odaId] || 0; return db.msg.filter(function (m) { return m.oda === odaId && m.t > t && m.dev !== DEV; }).length; }
function odalarCiz() {
  $('oKim').textContent = (st.profil.kod ? st.profil.kod + ' · ' : '') + (st.profil.ekip || '') + ' · ' + (st.profil.ad || '');
  sayilar(); etiketler();
  document.querySelectorAll('#oSeg button').forEach(function (b) { b.classList.toggle('on', b.dataset.s === oSeg); });
  $('oGorev').style.display = oSeg === 'gorev' ? 'grid' : 'none';
  $('oKanal').style.display = oSeg === 'kanal' ? 'grid' : 'none';
  $('oEkip').style.display = oSeg === 'ekip' ? 'flex' : 'none';
  if (oSeg === 'gorev') {
    $('oGorev').innerHTML = GOREV.map(function (g) {
      var k = odadakiler(g.id).length, n = okunmamis(g.id), s = sonMsg(g.id), canli = s && simdi() - s.t < 600000;
      return '<button class="gorev" data-oda="' + g.id + '">' + (canli ? '<span class="canli"></span>' : '') +
        '<span class="ic" style="background:linear-gradient(135deg,' + g.c1 + ',' + g.c2 + ')">' + svg(g.ic) + '</span>' +
        '<span><b>' + g.ad + '</b><small>' + (n ? '<span style="color:var(--red)">' + n + ' yeni mesaj</span>' : k ? k + ' kişi odada' : s ? 'son mesaj ' + ago(s.t) : 'Tüm ekiplere açık') + '</small></span></button>';
    }).join('');
  } else if (oSeg === 'kanal') {
    var h = '';
    for (var i = 1; i <= 100; i++) {
      var id = 'k-' + i, k = odadakiler(id).length, n = okunmamis(id), s = sonMsg(id), aktif = k || (s && simdi() - s.t < 1800000);
      h += '<button class="kanal' + (aktif ? ' aktif' : '') + '" data-oda="' + id + '">' + i + '<small>' + (n ? n + ' yeni' : k ? k + ' kişi' : '&nbsp;') + '</small></button>';
    }
    $('oKanal').innerHTML = h;
  } else {
    if (!st.ekipOdalar.length) { $('ekipList').innerHTML = '<div class="empty" style="padding:18px">Henüz ekip odan yok. Oda kur ya da yöneticinden aldığın şifreyle katıl.</div>'; }
    else {
      $('ekipList').innerHTML = st.ekipOdalar.map(function (eo) {
        var o = odaBul(eo.id), m = meta(o), uye = benUye(m), yon = benYonetici(m), n = okunmamis(eo.id);
        var bek = yon ? istekler(o).length : 0;
        var alt = !m ? 'Yönetici bekleniyor' : !uye ? 'Onay bekleniyor' : (m.uye.length + ' üye' + (yon ? ' · yöneticisin' : '') + (bek ? ' · <b style="color:var(--amber)">' + bek + ' istek</b>' : '') + (n ? ' · <b style="color:var(--red)">' + n + ' yeni</b>' : ''));
        return '<button class="li" data-oda="' + eo.id + '"><span class="ic" style="background:linear-gradient(135deg,#334155,#0F172A);color:#fff">' + svg('kilit') + '</span><span style="flex:1;min-width:0"><span class="t">' + esc(eo.ad) + '</span><span class="s">' + alt + '</span></span>' + svg('ileri').replace('<svg', '<svg style="width:18px;height:18px;color:var(--muted)"') + '</button>';
      }).join('');
    }
  }
  var yakin = acikSoslar().filter(function (s) { return !s.ustlenen; })[0];
  $('oYakin').style.display = yakin ? 'flex' : 'none';
  if (yakin) $('oYakin').innerHTML = svg('sos') + '<span><b>Yardım bekleyen var:</b> ' + esc((yakin.durum || []).join(', ') || 'S.O.S') + (mesafe(yakin) ? ' · ' + mesafe(yakin) : '') + ' — <b>Gör ›</b></span>';
}
document.addEventListener('click', function (e) { var b = e.target.closest('[data-oda]'); if (b) odaAc(b.dataset.oda); });

/* =================== ODA İÇİ =================== */
function odaAc(id) {
  var o = odaBul(id); if (!o) return;
  st.oda = o; st.sonOda = id; save('sonOda', id); go('oda'); st.oda = o;
  $('odaAd').textContent = o.ad;
  $('odaIc').style.background = 'linear-gradient(135deg,' + o.c1 + ',' + o.c2 + ')'; $('odaIc').innerHTML = svg(o.ic);
  varligiYay(); odaCiz();
  if (o.ekip) hepsiniCoz().then(function () { if (st.oda && st.oda.id === id) odaCiz(); });
}
function istekler(o) {
  var m = meta(o); if (!m) return [];
  return db.istek.filter(function (r) { return r.oda === o.id && !m.uye.some(function (x) { return x.dev === r.dev; }) && (m.red || []).indexOf(r.dev) < 0; });
}
function odaCiz() {
  var o = st.oda; if (!o) return;
  var m = o.ekip ? meta(o) : null, uye = !o.ekip || benUye(m), yon = o.ekip && benYonetici(m);
  $('odaAlt').textContent = o.ekip ? (m ? m.uye.length + ' üye · şifreli ekip odası' + (yon ? ' · yöneticisin' : '') : 'Şifreli ekip odası') : (odadakiler(o.id).length + 1) + ' kişi odada · tüm ekiplere açık';
  $('odaBekle').style.display = uye ? 'none' : 'flex';
  $('msgs').style.display = uye ? 'flex' : 'none';
  $('odaAlt2').style.display = uye ? 'flex' : 'none';
  var ist = yon ? istekler(o) : [];
  $('istekBar').style.display = ist.length ? 'flex' : 'none';
  if (ist.length) $('istekBar').innerHTML = svg('davet') + '<span><b>' + ist.length + ' katılım isteği</b> onay bekliyor — dokun</span>';
  if (uye) { mesajlarCiz(); st.okundu[o.id] = Date.now(); save('okundu', st.okundu); }
}
$('istekBar').onclick = function () { uyeSheet(); };
function mesajlarCiz() {
  var o = st.oda; if (!o) return;
  var liste = db.msg.filter(function (m) { return m.oda === o.id; }).sort(function (a, b) { return a.t - b.t; }).slice(-80);
  if (!liste.length) { $('msgs').innerHTML = '<div class="empty">' + (o.ekip ? 'Şifreli ekip odası. Mesajları sadece onaylı üyeler okuyabilir.' : 'Bu oda tüm ekiplere açık.') + '<br>İlk mesajı sen yaz.</div>'; return; }
  var bekle = [];
  $('msgs').innerHTML = liste.map(function (m) {
    var icerik = m;
    if (m.enc) { icerik = cozHazir(o, m.enc); if (icerik === undefined) { bekle.push(m); icerik = { txt: '…' }; } else if (icerik === null) icerik = { txt: '(çözülemedi)' }; }
    var ben = m.dev === DEV;
    return '<div class="msg' + (ben ? ' ben' : '') + (m.duyuru ? ' duyuru' : '') + '"><div class="k">' + (m.duyuru ? 'DUYURU · ' : '') + (ben ? kodlu(m.kod, 'Sen') : kodlu(m.kod, m.ad) + (m.ekip ? ' · ' + esc(m.ekip) : '')) + ' · ' + saat(m.t) + '</div>' +
      (icerik.f ? '<img src="data:image/jpeg;base64,' + icerik.f + '" data-foto alt="Fotoğraf">' : '') + (icerik.txt ? '<div class="m">' + esc(icerik.txt) + '</div>' : '') + '</div>';
  }).join('');
  $('msgs').scrollTop = $('msgs').scrollHeight;
  if (bekle.length && SUBTLE) Promise.all(bekle.map(function (m) { return coz(o, m.enc); })).then(function () { if (st.oda === o) mesajlarCiz(); });
}
$('msgs').addEventListener('click', function (e) { var i = e.target.closest('[data-foto]'); if (i) { $('fotoImg').src = i.src; $('fotoBak').classList.add('on'); } });
$('fotoBak').onclick = function () { kapat('fotoBak'); };
function mesajGonder(txt, foto) {
  var o = st.oda; if (!o || (!txt && !foto)) return;
  var m = { id: yeniId(), oda: o.id, t: Date.now(), dev: DEV, ad: st.profil.ad || 'Ekip', kod: st.profil.kod || '', ekip: st.profil.ekip || '', duyuru: $('duyuruMu').checked };
  $('duyuruMu').checked = false;
  if (o.ekip) {
    if (!SUBTLE) { toast('Bu cihaz şifrelemeyi desteklemiyor'); return; }
    sifrele(o, { txt: txt || '', f: foto || null }).then(function (e) { m.enc = e; cozCache[o.id + e.iv] = { txt: txt, f: foto }; yayinla('msg', m); mesajlarCiz(); });
  } else { if (txt) m.txt = txt; if (foto) m.f = foto; yayinla('msg', m); mesajlarCiz(); }
}
$('msgGonder').onclick = function () { var t = $('msgIn').value.trim(); $('msgIn').value = ''; mesajGonder(t); };
$('msgIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('msgGonder').onclick(); } });
/* Fotoğraf: Bluetooth paketine sığsın diye küçültülür (~15 KB) */
$('fotoBtn').onclick = function () { $('fotoIn').value = ''; $('fotoIn').click(); };
$('fotoIn').onchange = function () {
  var f = this.files && this.files[0]; if (!f) return;
  toast('Fotoğraf hazırlanıyor…');
  var r = new FileReader();
  r.onload = function () {
    var img = new Image();
    img.onload = function () {
      var boy = 520, kalite = .6, veri;
      for (var deneme = 0; deneme < 8; deneme++) {
        var o = Math.min(1, boy / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * o); c.height = Math.round(img.height * o);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        veri = c.toDataURL('image/jpeg', kalite).split(',')[1];
        if (veri.length < 20000) break;
        if (kalite > .35) kalite -= .1; else boy = Math.round(boy * .8);
      }
      mesajGonder($('msgIn').value.trim(), veri); $('msgIn').value = '';
    };
    img.src = r.result;
  };
  r.readAsDataURL(f);
};
/* Bas-konuş: ses sunucusu (Oracle) bağlanınca çalışacak */
var ptt = $('ptt');
ptt.addEventListener('pointerdown', function (e) { e.preventDefault(); ptt.classList.add('live'); $('pttT').textContent = 'KONUŞUYORSUN…'; vib(30); });
function pttBirak() { if (!ptt.classList.contains('live')) return; ptt.classList.remove('live'); $('pttT').textContent = 'BAS · KONUŞ'; toast('Sesli telsiz bir sonraki güncellemede (Oracle sunucusu)'); }
['pointerup', 'pointerleave', 'pointercancel'].forEach(function (e) { ptt.addEventListener(e, pttBirak); });
ptt.addEventListener('contextmenu', function (e) { e.preventDefault(); });

/* Oda kişileri, davet ve onay */
$('uyeBtn').onclick = function () { uyeSheet(); };
function kisiSatir(k, sag) {
  return '<button class="li" data-kisi="' + esc(k.dev) + '"><span class="av" style="background:' + renk(k.dev) + '">' + esc(bas(k.ad)) + '</span><span style="flex:1;min-width:0"><span class="t">' + kodlu(k.kod, k.ad || 'İsimsiz') + (k.dev === DEV ? ' (sen)' : '') + '</span><span class="s">' + esc([k.ekip, k.gorev].filter(Boolean).join(' · ')) + (k.u ? ' · ' + ago(k.u) : '') + (mesafe(k) ? ' · ' + mesafe(k) : '') + '</span></span>' + (sag || '') + '</button>';
}
function uyeSheet() {
  var o = st.oda; if (!o) return;
  var m = o.ekip ? meta(o) : null, yon = o.ekip && benYonetici(m), liste;
  $('uyeT').textContent = o.ad;
  var ist = yon ? istekler(o) : [];
  $('istekKutu').innerHTML = ist.length ? '<div class="lb">Katılım istekleri</div><div class="list">' + ist.map(function (r) {
    var b = cozHazir(o, r.enc) || {};
    return '<div class="li"><span class="av" style="background:' + renk(r.dev) + '">' + esc(bas(b.ad)) + '</span><span style="flex:1;min-width:0"><span class="t">' + kodlu(b.kod, b.ad || '…') + '</span><span class="s">' + esc([b.kurum, b.ekip, b.gorev].filter(Boolean).join(' · ')) + '</span></span>' +
      '<button class="sm" data-onay="' + esc(r.dev) + '" style="flex:none;background:var(--greenbg);color:var(--greentx)">Onayla</button><button class="sm" data-red="' + esc(r.dev) + '" style="flex:none;background:var(--redbg);color:var(--redtx)">Reddet</button></div>';
  }).join('') + '</div>' : '';
  if (o.ekip) liste = m ? m.uye.map(function (x) { var k = bul('kim', x.dev) || {}; return { dev: x.dev, ad: x.ad, kod: x.kod || k.kod, ekip: x.ekip, gorev: k.gorev, u: k.u, lat: k.lat, lng: k.lng, yon: x.dev === m.sahip || (m.yon || []).indexOf(x.dev) >= 0 }; }) : [];
  else liste = [{ dev: DEV, ad: st.profil.ad, ekip: st.profil.ekip, gorev: st.profil.gorev }].concat(odadakiler(o.id));
  $('uyeList').innerHTML = liste.length ? liste.map(function (k) { return kisiSatir(k, k.yon ? '<span class="tag" style="background:#334155">YÖNETİCİ</span>' : ''); }).join('') : '<div class="empty">Kimse yok</div>';
  var icerde = {}; liste.forEach(function (k) { icerde[k.dev] = 1; });
  var davet = kisilerListe().filter(function (k) { return !icerde[k.dev]; });
  $('davetList').innerHTML = davet.length ? davet.map(function (k) { return kisiSatir(k, '<span class="sm" style="flex:none;background:var(--bluebg);color:var(--bluetx)">' + svg('davet') + 'Davet</span>').replace('data-kisi=', 'data-davet='); }).join('')
    : '<div class="empty" style="padding:16px">Yakında davet edilecek ekip üyesi görünmüyor.</div>';
  $('uyeOver').classList.add('on');
  if (o.ekip && ist.some(function (r) { return cozHazir(o, r.enc) === undefined; })) hepsiniCoz().then(uyeSheet);
}
$('uyeOver').addEventListener('click', function (e) {
  var on = e.target.closest('[data-onay]'), red = e.target.closest('[data-red]'), dv = e.target.closest('[data-davet]'), k = e.target.closest('[data-kisi]');
  var o = st.oda;
  if (on || red) {
    var m = JSON.parse(JSON.stringify(meta(o))), dev = (on || red).dataset[on ? 'onay' : 'red'];
    var r = bul('istek', o.id + '|' + dev), b = r ? (cozHazir(o, r.enc) || {}) : {};
    if (on) m.uye.push({ dev: dev, ad: b.ad || '', kod: b.kod || '', ekip: b.ekip || '' }); else { m.red = m.red || []; m.red.push(dev); }
    metaYaz(o, m).then(function () { toast(on ? (b.ad || 'Kişi') + ' odaya alındı' : 'İstek reddedildi'); uyeSheet(); odaCiz(); });
    if (on) ozelGonder(dev, 'onay', o);
    return;
  }
  if (dv) { davetEt(dv.dataset.davet, o); return; }
  if (k && k.dataset.kisi !== DEV) kisiSheet(k.dataset.kisi, true);
});
function davetEt(dev, o) {
  o = o || odaBul(st.sonOda); if (!o) return;
  var k = bul('kim', dev) || {};
  if (o.ekip) {
    var m = meta(o);
    if (!benYonetici(m)) { toast('Ekip odasına sadece yönetici davet edebilir'); return; }
    if (!m.uye.some(function (x) { return x.dev === dev; })) { m = JSON.parse(JSON.stringify(m)); m.uye.push({ dev: dev, ad: k.ad || '', kod: k.kod || '', ekip: k.ekip || '' }); metaYaz(o, m); }
  }
  ozelGonder(dev, 'davet', o); toast((k.ad || 'Kişi') + ' ' + o.ad + ' odasına davet edildi'); kapat('uyeOver'); kapat('kisiOver');
}

/* =================== KİŞİLER (Bluetooth ile görülen ekipler) =================== */
function kisilerListe() { return db.kim.filter(function (k) { return k.dev !== DEV && k.rol === 'ekip' && simdi() - (k.u || 0) < 3600000; }).sort(function (a, b) { return (mesafeM(a) || 1e9) - (mesafeM(b) || 1e9) || b.u - a.u; }); }
function kisilerCiz() {
  var l = kisilerListe();
  $('kisiList').innerHTML = l.length ? l.map(function (k) { return kisiSatir(k, '<span data-ic="ileri" style="display:flex;color:var(--muted)">' + svg('ileri') + '</span>'); }).join('')
    : '<div class="empty">Yakında ekip üyesi görünmüyor.<br>' + (MESH ? (st.meshOn ? 'Şebekesiz mod açık, telefonlar aranıyor…' : 'Ayarlar’dan şebekesiz modu aç.') : 'Ekipleri görmek için Android uygulamasını kullan.') + '</div>';
}
$('kisiList').addEventListener('click', function (e) { var k = e.target.closest('[data-kisi]'); if (k) kisiSheet(k.dataset.kisi, false); });
var kisiSecili = null;
function kisiSheet(dev, odadan) {
  var k = bul('kim', dev) || { dev: dev, ad: '' }; kisiSecili = k;
  $('kAv').style.background = renk(dev); $('kAv').textContent = bas(k.ad);
  $('kAd').innerHTML = kodlu(k.kod, k.ad || 'İsimsiz'); $('kAlt').textContent = [k.kurum, k.ekip, k.gorev].filter(Boolean).join(' · ') + (k.u ? ' · ' + ago(k.u) : '') + (mesafe(k) ? ' · ' + mesafe(k) : '');
  var o = st.oda && st.oda.ekip ? st.oda : null, m = o ? meta(o) : null;
  $('kYonetici').style.display = odadan && o && m && m.sahip === DEV && (m.yon || []).indexOf(dev) < 0 && m.uye.some(function (x) { return x.dev === dev; }) ? 'flex' : 'none';
  kapat('uyeOver'); $('kisiOver').classList.add('on');
}
$('kDurt').onclick = function () { ozelGonder(kisiSecili.dev, 'durt'); toast((kisiSecili.ad || 'Kişi') + ' dürtüldü'); kapat('kisiOver'); };
$('kCagir').onclick = function () { var o = odaBul(st.sonOda) || GOREV[0]; ozelGonder(kisiSecili.dev, 'cagri', o); toast((kisiSecili.ad || 'Kişi') + ' çağrıldı · ' + o.ad); kapat('kisiOver'); };
$('kDavet').onclick = function () { davetEt(kisiSecili.dev, odaBul(st.sonOda)); };
$('kHarita').onclick = function () { kapat('kisiOver'); if (!kisiSecili.lat) { toast('Bu kişinin konumu yok'); return; } st.odak = kisiSecili; go('harita'); };
$('kYonetici').onclick = function () { var o = st.oda, m = JSON.parse(JSON.stringify(meta(o))); m.yon = m.yon || []; m.yon.push(kisiSecili.dev); metaYaz(o, m).then(function () { toast('Yönetici yapıldı'); kapat('kisiOver'); }); };

/* Özel bildirimler: dürt / çağrı / davet / onay */
function ozelGonder(kime, tur, o) {
  yayinla('ozel', { id: yeniId(), t: Date.now(), dev: DEV, ad: st.profil.ad, kod: st.profil.kod || '', ekip: st.profil.ekip, kime: kime, tur: tur, oda: o ? o.id : '', odaAd: o ? o.ad : '', ekipOda: !!(o && o.ekip) });
}
var zilT = null;
function zil() { zilDur(); var n = 0; (function c() { bip(880, .25, .5); setTimeout(function () { bip(660, .25, .5); }, 300); vib([400, 200, 400]); if (++n < 12) zilT = setTimeout(c, 2200); })(); }
function zilDur() { clearTimeout(zilT); zilT = null; }
var cagriOda = null;
function ozelGeldi(z) {
  if (z.kime !== DEV || simdi() - z.t > 900000) return;
  if (z.tur === 'durt') { vib([150, 80, 150, 80, 150]); bip(1200, .12, .4); toast((z.kod ? z.kod + ' ' : '') + (z.ad || 'Bir ekip üyesi') + ' seni dürttü'); return; }
  if (z.tur === 'onay') { toast(z.odaAd + ' odasına katılımın onaylandı'); bip(1000, .15, .4); return; }
  cagriOda = z;
  $('cagriUst').textContent = z.tur === 'cagri' ? 'ÖZEL ÇAĞRI' : 'ODA DAVETİ';
  $('cagriIc').innerHTML = svg(z.tur === 'cagri' ? 'zil' : 'davet');
  $('cagriAd').innerHTML = kodlu(z.kod, z.ad || 'Bir ekip üyesi');
  $('cagriT').textContent = (z.ekip ? z.ekip + ' · ' : '') + (z.tur === 'cagri' ? 'seni ' : 'seni davet ediyor: ') + z.odaAd + (z.tur === 'cagri' ? ' odasına çağırıyor' : '') + (z.ekipOda ? ' (şifreyi ekip yöneticinden al)' : '');
  $('cagri').classList.add('on'); if (z.tur === 'cagri') zil(); else { vib([300, 100, 300]); bip(900, .2, .5); }
}
$('cagriGit').onclick = function () {
  kapat('cagri'); zilDur(); var z = cagriOda; if (!z) return;
  if (z.ekipOda && !odaBul(z.oda)) { go('odalar'); oSeg = 'ekip'; odaSheet('katil', z.odaAd); return; }
  odaAc(z.oda);
};

/* =================== GELEN S.O.S (ekip) =================== */
var sSeg = 'acik';
document.querySelectorAll('#sSeg button').forEach(function (b) { b.onclick = function () { sSeg = b.dataset.s; sosCiz(); }; });
function acikSoslar() { return db.sos.filter(function (s) { return s.acik && s.dev !== DEV; }).sort(function (a, b) { if (!!a.ustlenen !== !!b.ustlenen) return a.ustlenen ? 1 : -1; return (mesafeM(a) || 1e9) - (mesafeM(b) || 1e9) || (b.u || b.t) - (a.u || a.t); }); }
function sosCiz() {
  var acik = acikSoslar(), kap = db.sos.filter(function (s) { return !s.acik && s.dev !== DEV; }).slice(0, 20);
  $('sSay').textContent = acik.length ? acik.length + ' açık çağrı' : 'Çağrı yok';
  document.querySelectorAll('#sSeg button').forEach(function (b) { b.classList.toggle('on', b.dataset.s === sSeg); });
  var l = sSeg === 'acik' ? acik : kap;
  if (!l.length) { $('sosList').innerHTML = '<div class="empty">' + (sSeg === 'acik' ? 'Şu an açık çağrı yok.<br>Yakın moddaki telefonlardan gelen çağrılar burada görünür.' : 'Kurtarılan yok.') + '</div>'; return; }
  $('sosList').innerHTML = l.map(function (s) {
    var d = s.durum || [], acil = d.indexOf('Enkaz altındayım') >= 0 || d.indexOf('Yaralıyım') >= 0 || d.indexOf('Nefes almakta zorlanıyorum') >= 0;
    var etiket = !s.acik ? '<span class="tag" style="background:#059669">KURTULDU</span>' : s.ustlenen ? '<span class="tag" style="background:#2563EB">ÜSTLENİLDİ</span>' : acil ? '<span class="tag" style="background:#DC2626">ACİL</span>' : '<span class="tag" style="background:#D97706">YARDIM</span>';
    var benim = s.ustlenen && s.ustlenen === st.profil.ekip, b = s.bilgi;
    var bilgi = b ? '<div class="kv">' + [['Ad', b.ad], ['Kan', b.kan], ['Yaş', b.yas], ['Hanede', b.kisi ? b.kisi + ' kişi' : ''], ['Sağlık', b.saglik], ['Alerji', b.alerji], ['Özel ihtiyaç', b.engel], ['Yakını', b.yakin]].filter(function (x) { return x[1]; }).map(function (x) { return '<span>' + x[0] + '</span><b>' + esc(x[1]) + '</b>'; }).join('') + '</div>' : '';
    return '<div class="card" style="padding:14px;display:flex;flex-direction:column;gap:10px"><div class="row sp"><b style="font-size:16px">' + esc(d.join(', ') || 'Yardım istiyor') + '</b>' + etiket + '</div>' +
      '<div class="sub" style="font-weight:600">' + (mesafe(s) ? '<b style="color:var(--text)">' + mesafe(s) + '</b> · ' : '') + (s.lat ? '±' + (s.acc != null ? s.acc : '?') + ' m · ' : '<span style="color:var(--red)">konum yok</span> · ') + ago(s.u || s.t) + (s.ustlenen ? ' · <b style="color:var(--blue)">' + esc(s.ustlenen) + ' üstlendi</b>' : '') + '</div>' + bilgi +
      (s.acik ? '<div class="row" style="gap:8px">' + (!s.ustlenen || benim ? '<button class="sm" data-ustlen="' + s.id + '" style="background:' + (benim ? 'var(--greenbg);color:var(--greentx)' : 'linear-gradient(135deg,#FF4B3E,#D61F26);color:#fff') + '">' + svg(benim ? 'tik' : 'kalkan') + (benim ? 'Ekibin üstlendi' : 'Üstlen') + '</button>' : '') +
        (s.lat ? '<button class="sm" data-yol="' + s.id + '" style="background:var(--bluebg);color:var(--bluetx)">' + svg('pin') + 'Yol tarifi</button>' : '') + '</div>' : '') + '</div>';
  }).join('');
}
$('sosList').addEventListener('click', function (e) {
  var u = e.target.closest('[data-ustlen]'), y = e.target.closest('[data-yol]'); if (!u && !y) return;
  var s = bul('sos', (u || y).dataset[u ? 'ustlen' : 'yol']); if (!s) return;
  if (u) { s.ustlenen = s.ustlenen ? '' : (st.profil.ekip || st.profil.ad); yayinla('sos', s); sosCiz(); toast(s.ustlenen ? 'Üstlendin · afetzede “yardım geliyor” görecek' : 'Üstlenme geri alındı'); }
  else disAc('https://www.google.com/maps/dir/?api=1&destination=' + s.lat + ',' + s.lng);
});
function disAc(u) { if (bridge('open')) AfetAndroid.open(u); else window.open(u, '_blank'); }
function sayilar() { var n = acikSoslar().filter(function (s) { return !s.ustlenen; }).length; $('oSosSay').textContent = n ? n + ' S.O.S' : 'S.O.S yok'; $('navSos').style.display = n ? 'block' : 'none'; $('navSos').textContent = n; }
function sosAlarm(s) {
  if (st.rol !== 'ekip') return;
  vib([700, 200, 700, 200, 700]); bip(1400, .3, .7); setTimeout(function () { bip(1400, .3, .7); }, 450);
  $('alarmT').textContent = ((s.durum || []).join(', ') || 'Yardım istiyor') + (mesafe(s) ? ' · ' + mesafe(s) + ' uzakta' : '') + (s.bilgi && s.bilgi.kan ? ' · Kan: ' + s.bilgi.kan : '');
  $('alarm').classList.add('on');
}
$('alarmGor').onclick = function () { kapat('alarm'); sSeg = 'acik'; go('sos'); };

/* =================== HARİTA =================== */
var map, katman, leaflet = false;
function haritaAc() {
  if (!leaflet) {
    if (!navigator.onLine) { $('map').innerHTML = '<div class="empty">Harita için internet gerekli.<br>Konumlar yine de S.O.S ve Ekipler listesinde mesafe olarak görünür.</div>'; return; }
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(l);
    var s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; s.onload = function () { leaflet = true; haritaCiz(); }; document.head.appendChild(s);
  } else setTimeout(haritaCiz, 60);
}
function nokta(lat, lng, r, yazi, buyuk) { return L.circleMarker([lat, lng], { radius: buyuk ? 11 : 8, color: '#fff', weight: 3, fillColor: r, fillOpacity: 1 }).bindPopup(yazi); }
function haritaCiz() {
  if (!map) { map = L.map('map', { preferCanvas: true }).setView([39, 35], 6); L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map); katman = L.layerGroup().addTo(map); }
  map.invalidateSize(); katman.clearLayers();
  kisilerListe().forEach(function (k) { if (k.lat) nokta(k.lat, k.lng, '#0EA5E9', '<b>' + (k.kod ? esc(k.kod) + ' · ' : '') + esc(k.ad) + '</b><br>' + esc(k.ekip || '')).addTo(katman); });
  db.sos.forEach(function (s) { if (s.lat && s.acik && s.dev !== DEV) nokta(s.lat, s.lng, s.ustlenen ? '#059669' : '#E5352B', '<b>' + esc((s.durum || []).join(', ') || 'S.O.S') + '</b>' + (s.ustlenen ? '<br>' + esc(s.ustlenen) + ' üstlendi' : ''), true).addTo(katman); });
  var odak = st.odak; st.odak = null;
  getPos(function (p) { if (p) nokta(p.lat, p.lng, '#2563EB', 'Sen').addTo(katman); if (odak) map.setView([odak.lat, odak.lng], 17); else if (p) map.setView([p.lat, p.lng], 15); });
}

/* =================== AYARLAR =================== */
function ayarCiz() {
  $('ayarHero').className = 'hero ' + (st.rol === 'ekip' ? 'mavi' : 'kirmizi');
  $('ayarGeri').style.display = st.rol === 'ekip' ? 'none' : 'flex';
  $('aProfilT').textContent = st.rol === 'ekip' ? 'Ekip bilgilerim' : 'Acil durum bilgilerim';
  $('aProfilS').textContent = st.rol === 'ekip' ? [st.profil.ad, st.profil.kurum, st.profil.ekip].filter(Boolean).join(' · ') : (st.bilgi ? 'Kayıtlı · sadece S.O.S ile paylaşılır' : 'Eklenmedi');
  temaUygula(load('tema', 'acik')); etiketler();
}
$('ayarGeri').onclick = anaEkran;
$('aProfil').onclick = function () { go(st.rol === 'ekip' ? 'ek' : 'vk'); };
$('aRol').onclick = function () { st.rol = null; save('rol', null); go('rol'); };
$('aMesh').onclick = function () {
  if (!MESH) { toast(ANDROID ? 'Uygulamayı güncelle' : 'Şebekesiz mod sadece Android uygulamasında'); return; }
  if (st.meshOn) { AfetAndroid.meshStop(); save('meshPref', false); } else { meshBaslat(); save('meshPref', true); }
};
$('aSil').onclick = function () {
  if (!confirm('Acil durum bilgilerin, adın ve telefonun bu cihazdan silinsin mi?')) return;
  st.bilgi = null; save('bilgi', null); st.profil = { ad: '', kurum: st.profil.kurum, ekip: st.profil.ekip, gorev: st.profil.gorev, tel: '' }; save('profil', st.profil);
  var s = aktifSos(); if (s) { s.bilgi = null; s.ad = ''; yayinla('sos', s); }
  toast('Kişisel bilgilerin silindi'); ayarCiz();
};
if (bridge('checkUpdate')) { $('apkT').textContent = 'Güncellemeleri kontrol et'; $('apkBtn').onclick = function () { AfetAndroid.checkUpdate(); }; }
else $('apkBtn').onclick = function () { disAc('https://github.com/ozdemiraltuntas/afet-iletisim/releases/latest'); };
$('ver').textContent = 'Afet İletişim · web ' + VERSION + (bridge('version') ? ' · uygulama ' + AfetAndroid.version() : '');

/* =================== ŞEBEKESİZ MOD (Bluetooth + Wi-Fi) =================== */
function meshBaslat() { if (MESH) AfetAndroid.meshStart(st.profil.ad || (st.rol === 'ekip' ? 'Ekip' : 'Afetzede')); }
function gonder(k, d) { if (MESH && st.meshOn && st.peers) { var p = JSON.stringify({ k: k, d: d, ttl: 10 }); if (p.length < 32000) AfetAndroid.meshSend(p, ''); } }
/* Yerel değişikliği kaydet ve yakındaki telefonlara yay */
function yayinla(k, d) { d.u = Date.now(); ekle(k, d); gonder(k, d); }
/* Ekip üyeleri her 45 sn'de ad, ekip, oda ve KONUM bilgisini Bluetooth ile yayar */
function varligiYay() {
  if (st.rol !== 'ekip') return;
  var o = st.oda && !st.oda.ekip ? st.oda.id : '';
  var k = { id: DEV, dev: DEV, rol: 'ekip', ad: st.profil.ad, kod: st.profil.kod || '', ekip: st.profil.ekip, kurum: st.profil.kurum, gorev: st.profil.gorev, oda: o };
  if (st.pos) { k.lat = st.pos.lat; k.lng = st.pos.lng; k.acc = st.pos.acc; }
  yayinla('kim', k);
}
setInterval(function () { if (st.rol === 'ekip') getPos(function () { varligiYay(); }); }, 45000);
var yenileT = null;
function yenile() {  /* gelen veriden sonra ekranı topluca yenile */
  clearTimeout(yenileT);
  yenileT = setTimeout(function () {
    if (st.rol === 'ekip') sayilar();
    if (cur === 'odalar') odalarCiz(); else if (cur === 'sos') sosCiz(); else if (cur === 'oda') odaCiz();
    else if (cur === 'yardim') yardimCiz(); else if (cur === 'kisiler') kisilerCiz(); else if (cur === 'harita' && map) haritaCiz();
  }, 250);
}
function al(p, kimden) {
  var d = p.d; if (!d || !d.id || !SINIR[p.k]) return;
  var sonuc = ekle(p.k, d); if (!sonuc) return;
  if ((p.ttl || 0) > 1 && st.peers > 1) AfetAndroid.meshSend(JSON.stringify({ k: p.k, d: d, ttl: p.ttl - 1 }), kimden || '');
  if (p.k === 'sos' && sonuc === 'yeni' && d.acik && d.dev !== DEV) sosAlarm(d);
  if (p.k === 'sos' && d.id === st.aktif && d.ustlenen && sonuc === 'guncel') { vib([200, 100, 200]); toast('✓ ' + d.ustlenen + ' çağrını aldı, yardım geliyor'); }
  if (p.k === 'ozel' && sonuc === 'yeni') ozelGeldi(d);
  if (p.k === 'msg' && sonuc === 'yeni' && st.rol === 'ekip' && d.dev !== DEV) {
    var o = odaBul(d.oda);
    if (o && !(cur === 'oda' && st.oda && st.oda.id === o.id)) {
      if (d.duyuru) { vib([300, 100, 300]); toast('DUYURU · ' + o.ad + ': ' + (d.txt || 'yeni duyuru')); }
      else if (o.ekip || (st.okundu[o.id])) toast(o.ad + ' · ' + d.ad + ': ' + (d.enc ? 'yeni mesaj' : d.f && !d.txt ? 'fotoğraf' : (d.txt || '').slice(0, 50)));
    }
  }
  if ((p.k === 'oda' || p.k === 'istek') && odaBul(d.id || d.oda)) hepsiniCoz().then(yenile);
  yenile();
}
window.afetMesh = {
  onPeers: function (n, acik) { st.peers = n; st.meshOn = acik; etiketler(); if (cur === 'yardim') yardimCiz(); if (n) varligiYay(); },
  onPeer: function (id) {   /* yeni bağlanan telefona elimizdekileri gönder */
    ['kim', 'sos', 'oda', 'istek', 'ozel', 'msg'].forEach(function (k) {
      db[k].slice().sort(function (a, b) { return (b.u || 0) - (a.u || 0); }).slice(0, k === 'msg' ? 120 : 60).forEach(function (d) {
        var p = JSON.stringify({ k: k, d: d, ttl: 10 }); if (p.length < 32000) AfetAndroid.meshSendTo(p, id);
      });
    });
  },
  onMsg: function (s, kimden) { try { al(JSON.parse(s), kimden); } catch (e) {} },
  onStatus: function (t) { toast(t); }
};

/* =================== BAŞLAT =================== */
anaEkran(); getPos(function () { varligiYay(); }); etiketler();
if (MESH && st.rol && (load('meshPref', true) || !navigator.onLine || st.aktif)) meshBaslat();
hepsiniCoz().then(yenile);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {});
