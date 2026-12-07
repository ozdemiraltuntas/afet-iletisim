package com.ozdemir.afetiletisim

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.app.DownloadManager
import android.bluetooth.BluetoothAdapter
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.Settings
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * Afet İletişim — Android kabuğu.
 * Web uygulamasını (GitHub Pages) açar; böylece web'e gelen her yenilik APK'ya da anında gelir.
 * İnternet yoksa APK'nın içindeki kopyayı açar. Yeni APK çıkınca uygulama içinden güncelleme sunar.
 */
class MainActivity : Activity() {

    companion object {
        const val WEB_ADRES = "https://ozdemiraltuntas.github.io/afet-iletisim/"
        const val YEREL_ADRES = "file:///android_asset/web/index.html"
        const val SURUM_API = "https://api.github.com/repos/ozdemiraltuntas/afet-iletisim/releases/latest"
        const val KONUM_ISTEK = 41
        const val MESH_ISTEK = 42
    }

    private lateinit var web: WebView
    private var yerelde = false
    private var konumCevap: GeolocationPermissions.Callback? = null
    private var konumKaynak: String? = null
    private var indirmeNo = -1L
    private var indirmeAlici: BroadcastReceiver? = null
    private var mesh: Mesh? = null
    private var meshAdBekleyen: String? = null
    private var dosyaCevap: android.webkit.ValueCallback<Array<Uri>>? = null
    private val DOSYA_ISTEK = 43

    /** Web sayfasına JavaScript ile haber ver (her zaman ana iş parçacığında). */
    fun js(kod: String) {
        runOnUiThread { if (::web.isInitialized) web.evaluateJavascript("window.afetMesh && $kod", null) }
    }

    private fun meshIzinleri(): Array<String> = when {
        Build.VERSION.SDK_INT >= 33 -> arrayOf(
            Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_ADVERTISE,
            Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.NEARBY_WIFI_DEVICES,
            Manifest.permission.ACCESS_FINE_LOCATION)
        Build.VERSION.SDK_INT >= 31 -> arrayOf(
            Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_ADVERTISE,
            Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.ACCESS_FINE_LOCATION)
        else -> arrayOf(Manifest.permission.ACCESS_FINE_LOCATION)
    }

    private fun meshIzinVar(): Boolean = Build.VERSION.SDK_INT < 23 ||
        meshIzinleri().all { checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }

    private fun meshBaslat(ad: String) {
        if (!meshIzinVar()) {
            meshAdBekleyen = ad
            requestPermissions(meshIzinleri(), MESH_ISTEK)
            return
        }
        try {
            @Suppress("DEPRECATION")
            val bt = BluetoothAdapter.getDefaultAdapter()
            if (bt != null && !bt.isEnabled) {
                @Suppress("DEPRECATION")
                startActivity(Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE))
            }
        } catch (_: Exception) {}
        if (mesh == null) mesh = Mesh(this) { js(it) }
        mesh?.baslat(ad)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this)
        web.setBackgroundColor(Color.parseColor("#F4F5F7"))
        setContentView(web)

        val s = web.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        s.databaseEnabled = true
        s.setGeolocationEnabled(true)
        s.mediaPlaybackRequiresUserGesture = false
        s.cacheMode = WebSettings.LOAD_DEFAULT
        s.allowFileAccess = true
        s.userAgentString = s.userAgentString + " AfetIletisimApp/" + BuildConfig.VERSION_NAME

        web.addJavascriptInterface(Kopru(), "AfetAndroid")

        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
                disariAc(request.url)

            @Deprecated("Eski Android sürümleri için")
            override fun shouldOverrideUrlLoading(view: WebView, url: String): Boolean =
                disariAc(Uri.parse(url))

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (Build.VERSION.SDK_INT >= 23 && request.isForMainFrame) yereleGec()
            }

            @Deprecated("Eski Android sürümleri için")
            override fun onReceivedError(view: WebView, errorCode: Int, description: String?, failingUrl: String?) {
                if (failingUrl != null && failingUrl.startsWith(WEB_ADRES)) yereleGec()
            }
        }

        web.webChromeClient = object : WebChromeClient() {
            /* Odada "fotoğraf gönder": galeri / kamera seçici */
            override fun onShowFileChooser(view: WebView, cevap: android.webkit.ValueCallback<Array<Uri>>,
                                           params: FileChooserParams): Boolean {
                dosyaCevap?.onReceiveValue(null)
                dosyaCevap = cevap
                return try {
                    val sec = Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*")
                    val kamera = Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE)
                    val secici = Intent.createChooser(sec, "Fotoğraf seç")
                    @Suppress("DEPRECATION")
                    startActivityForResult(secici, DOSYA_ISTEK)
                    true
                } catch (e: Exception) { dosyaCevap = null; false }
            }

            override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) {
                if (konumIzniVar()) {
                    callback.invoke(origin, true, false)
                } else {
                    konumCevap = callback
                    konumKaynak = origin
                    konumIste()
                }
            }
        }

        if (!konumIzniVar()) konumIste()
        web.loadUrl(WEB_ADRES)
        guncellemeBak(false)
    }

    /** İnternet yoksa uygulamanın içindeki kopyayı aç. */
    private fun yereleGec() {
        if (yerelde) return
        yerelde = true
        web.loadUrl(YEREL_ADRES)
    }

    /** Kendi sayfamız uygulamada açılır; SMS, WhatsApp, harita vb. telefondaki uygulamaya gider. */
    private fun disariAc(uri: Uri): Boolean {
        val adres = uri.toString()
        if (adres.startsWith(WEB_ADRES) || adres.startsWith("file:///android_asset/")) return false
        if ((uri.scheme == "https" || uri.scheme == "http") && uri.host == "unpkg.com") return false
        return try {
            startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            true
        } catch (e: Exception) {
            Toast.makeText(this, "Bu bağlantıyı açacak uygulama yok", Toast.LENGTH_SHORT).show()
            true
        }
    }

    private fun konumIzniVar(): Boolean =
        Build.VERSION.SDK_INT < 23 ||
            checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    private fun konumIste() {
        if (Build.VERSION.SDK_INT >= 23) {
            requestPermissions(
                arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION),
                KONUM_ISTEK
            )
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == KONUM_ISTEK) {
            val izin = grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED
            konumCevap?.invoke(konumKaynak, izin, false)
            konumCevap = null
        }
        if (requestCode == MESH_ISTEK) {
            val ad = meshAdBekleyen
            meshAdBekleyen = null
            if (meshIzinVar() && ad != null) meshBaslat(ad)
            else js("afetMesh.onStatus(" + JSONObject.quote("Şebekesiz mod için Bluetooth / Yakındaki cihazlar iznini ver") + ")")
        }
    }

    @Deprecated("Activity sonucu")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        @Suppress("DEPRECATION")
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == DOSYA_ISTEK) {
            val uri = if (resultCode == RESULT_OK) data?.data else null
            dosyaCevap?.onReceiveValue(if (uri != null) arrayOf(uri) else null)
            dosyaCevap = null
        }
    }

    /** Geri tuşu: önce web uygulaması ana sayfaya döner, ana sayfadaysa uygulama kapanır. */
    @Deprecated("Activity geri tuşu")
    override fun onBackPressed() {
        web.evaluateJavascript("(window.afetBack ? afetBack() : false)") { sonuc ->
            if (sonuc != "true") {
                @Suppress("DEPRECATION")
                super.onBackPressed()
            }
        }
    }

    /** Web sayfasının çağırabildiği Android özellikleri (window.AfetAndroid). */
    inner class Kopru {
        @JavascriptInterface
        fun share(metin: String) {
            runOnUiThread {
                val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, metin)
                startActivity(Intent.createChooser(i, "S.O.S gönder"))
            }
        }

        @JavascriptInterface
        fun open(adres: String) {
            runOnUiThread {
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(adres)))
                } catch (e: Exception) {
                    Toast.makeText(this@MainActivity, "Açılamadı", Toast.LENGTH_SHORT).show()
                }
            }
        }

        @JavascriptInterface
        fun version(): String = BuildConfig.VERSION_NAME

        @JavascriptInterface
        fun konumAyar() {
            runOnUiThread {
                if (!konumIzniVar()) konumIste()
                else try { startActivity(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)) } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun torch(acik: Boolean) {
            runOnUiThread {
                try {
                    if (Build.VERSION.SDK_INT >= 23) {
                        val cm = getSystemService(Context.CAMERA_SERVICE) as android.hardware.camera2.CameraManager
                        val kamera = cm.cameraIdList.firstOrNull {
                            cm.getCameraCharacteristics(it)
                                .get(android.hardware.camera2.CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
                        }
                        if (kamera != null) cm.setTorchMode(kamera, acik)
                    }
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun statusBar(renk: String, acikTema: Boolean) {
            runOnUiThread {
                try {
                    val c = Color.parseColor(renk)
                    window.statusBarColor = c
                    window.navigationBarColor = c
                    web.setBackgroundColor(c)
                    if (Build.VERSION.SDK_INT >= 23) {
                        @Suppress("DEPRECATION")
                        var f = window.decorView.systemUiVisibility
                        f = if (acikTema) f or android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                            else f and android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR.inv()
                        @Suppress("DEPRECATION")
                        window.decorView.systemUiVisibility = f
                    }
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun meshStart(ad: String) { runOnUiThread { meshBaslat(ad) } }

        @JavascriptInterface
        fun meshStop() { runOnUiThread { mesh?.durdur() } }

        @JavascriptInterface
        fun meshSend(mesaj: String, haric: String) { runOnUiThread { mesh?.gonder(mesaj, haric.ifBlank { null }) } }

        @JavascriptInterface
        fun meshSendTo(mesaj: String, kime: String) { runOnUiThread { mesh?.gonderTek(mesaj, kime) } }

        @JavascriptInterface
        fun checkUpdate() {
            runOnUiThread { guncellemeBak(true) }
        }
    }

    // ---------------- Uygulama içi güncelleme (GitHub Releases) ----------------

    private fun guncellemeBak(elle: Boolean) {
        Thread {
            try {
                val b = URL(SURUM_API).openConnection() as HttpURLConnection
                b.setRequestProperty("Accept", "application/vnd.github+json")
                b.connectTimeout = 8000
                b.readTimeout = 8000
                val j = JSONObject(b.inputStream.bufferedReader().readText())
                val yeni = j.getString("tag_name").removePrefix("v")
                val notlar = j.optString("body", "")
                var apkAdres: String? = null
                var apkAd = "AfetIletisim.apk"
                val dosyalar = j.getJSONArray("assets")
                for (i in 0 until dosyalar.length()) {
                    val d = dosyalar.getJSONObject(i)
                    if (d.getString("name").endsWith(".apk")) {
                        apkAdres = d.getString("browser_download_url")
                        apkAd = d.getString("name")
                    }
                }
                runOnUiThread {
                    if (apkAdres != null && dahaYeni(yeni, BuildConfig.VERSION_NAME)) {
                        guncellemePenceresi(yeni, notlar, apkAdres!!, apkAd)
                    } else if (elle) {
                        Toast.makeText(this, "Uygulama güncel (" + BuildConfig.VERSION_NAME + ")", Toast.LENGTH_LONG).show()
                    }
                }
            } catch (e: Exception) {
                if (elle) runOnUiThread {
                    Toast.makeText(this, "Güncelleme kontrol edilemedi (internet?)", Toast.LENGTH_LONG).show()
                }
            }
        }.start()
    }

    private fun dahaYeni(a: String, b: String): Boolean {
        val x = a.split(".").map { it.toIntOrNull() ?: 0 }
        val y = b.split(".").map { it.toIntOrNull() ?: 0 }
        for (i in 0 until maxOf(x.size, y.size)) {
            val p = x.getOrElse(i) { 0 }
            val q = y.getOrElse(i) { 0 }
            if (p != q) return p > q
        }
        return false
    }

    private fun guncellemePenceresi(surum: String, notlar: String, adres: String, ad: String) {
        if (isFinishing) return
        AlertDialog.Builder(this)
            .setTitle("Yeni sürüm: $surum")
            .setMessage(if (notlar.isBlank()) "Afet İletişim'in yeni sürümü hazır." else notlar)
            .setPositiveButton("GÜNCELLE") { _, _ -> indir(surum, adres, ad) }
            .setNegativeButton("Sonra", null)
            .show()
    }

    private fun indir(surum: String, adres: String, ad: String) {
        if (Build.VERSION.SDK_INT >= 26 && !packageManager.canRequestPackageInstalls()) {
            Toast.makeText(this, "Bu uygulamaya yükleme izni ver, sonra tekrar GÜNCELLE'ye bas", Toast.LENGTH_LONG).show()
            startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
            return
        }
        val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        val istek = DownloadManager.Request(Uri.parse(adres))
            .setTitle("Afet İletişim $surum")
            .setDescription("Güncelleme indiriliyor")
            .setMimeType("application/vnd.android.package-archive")
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            .setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, ad)
        indirmeNo = dm.enqueue(istek)
        Toast.makeText(this, "Güncelleme indiriliyor…", Toast.LENGTH_LONG).show()

        indirmeAlici?.let { try { unregisterReceiver(it) } catch (_: Exception) {} }
        val alici = object : BroadcastReceiver() {
            override fun onReceive(c: Context, i: Intent) {
                val no = i.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1)
                if (no != indirmeNo) return
                val uri = dm.getUriForDownloadedFile(no)
                if (uri == null) {
                    Toast.makeText(c, "İndirme başarısız", Toast.LENGTH_LONG).show()
                    return
                }
                val kur = Intent(Intent.ACTION_VIEW)
                    .setDataAndType(uri, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                try { startActivity(kur) } catch (e: Exception) {
                    Toast.makeText(c, "Kurulum açılamadı", Toast.LENGTH_LONG).show()
                }
            }
        }
        indirmeAlici = alici
        val filtre = IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE)
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(alici, filtre, Context.RECEIVER_EXPORTED)
        else registerReceiver(alici, filtre)
    }

    override fun onDestroy() {
        indirmeAlici?.let { try { unregisterReceiver(it) } catch (_: Exception) {} }
        mesh?.durdur()
        web.destroy()
        super.onDestroy()
    }
}
