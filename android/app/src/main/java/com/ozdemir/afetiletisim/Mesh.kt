package com.ozdemir.afetiletisim

import android.os.Handler
import android.os.Looper
import com.google.android.gms.nearby.Nearby
import com.google.android.gms.nearby.connection.AdvertisingOptions
import com.google.android.gms.nearby.connection.ConnectionInfo
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback
import com.google.android.gms.nearby.connection.ConnectionResolution
import com.google.android.gms.nearby.connection.DiscoveredEndpointInfo
import com.google.android.gms.nearby.connection.DiscoveryOptions
import com.google.android.gms.nearby.connection.EndpointDiscoveryCallback
import com.google.android.gms.nearby.connection.Payload
import com.google.android.gms.nearby.connection.PayloadCallback
import com.google.android.gms.nearby.connection.PayloadTransferUpdate
import com.google.android.gms.nearby.connection.Strategy
import org.json.JSONObject

/**
 * Şebekesiz mod: internet ve baz istasyonu olmadan, Bluetooth + Wi-Fi ile yakındaki
 * Afet İletişim telefonlarını bulur, otomatik bağlanır ve mesaj (S.O.S, ihtiyaç, duyuru) taşır.
 * Her telefon aldığı paketi diğerlerine de aktarır (köprü), böylece menzil uzar.
 */
class Mesh(private val act: MainActivity, private val js: (String) -> Unit) {

    private val SERVIS = "com.ozdemir.afetiletisim.mesh"
    private val istemci = Nearby.getConnectionsClient(act)
    private val jeton = (100000..999999).random().toString()
    private var ad = "Afet"
    private val bagli = linkedSetOf<String>()
    private val bekleyen = mutableSetOf<String>()
    private val el = Handler(Looper.getMainLooper())
    var acik = false
        private set

    private fun benimAdim() = "AFET|$jeton|$ad"

    fun baslat(isim: String) {
        if (acik) { durumGonder(); return }
        acik = true
        ad = isim.replace("|", " ").take(20).ifBlank { "Afet" }
        val strateji = Strategy.P2P_CLUSTER
        try {
            istemci.startAdvertising(benimAdim(), SERVIS, yasam,
                AdvertisingOptions.Builder().setStrategy(strateji).build())
                .addOnFailureListener { hata("Görünür olma başlatılamadı", it) }
            istemci.startDiscovery(SERVIS, arama,
                DiscoveryOptions.Builder().setStrategy(strateji).build())
                .addOnFailureListener { hata("Telefon arama başlatılamadı", it) }
        } catch (e: Exception) {
            hata("Şebekesiz mod açılamadı (Google Play Hizmetleri gerekli)", e)
        }
        durumGonder()
    }

    fun durdur() {
        acik = false
        try {
            istemci.stopAdvertising()
            istemci.stopDiscovery()
            istemci.stopAllEndpoints()
        } catch (_: Exception) {}
        bagli.clear()
        bekleyen.clear()
        durumGonder()
    }

    /** Herkese gönder (haric: paketin geldiği telefon, ona geri yollama). */
    fun gonder(mesaj: String, haric: String?) {
        val hedef = bagli.filter { it != haric }
        if (hedef.isEmpty()) return
        try { istemci.sendPayload(hedef, Payload.fromBytes(mesaj.toByteArray(Charsets.UTF_8))) } catch (_: Exception) {}
    }

    fun gonderTek(mesaj: String, kime: String) {
        if (!bagli.contains(kime)) return
        try { istemci.sendPayload(kime, Payload.fromBytes(mesaj.toByteArray(Charsets.UTF_8))) } catch (_: Exception) {}
    }

    private fun baglan(id: String) {
        if (!acik || bagli.contains(id) || bekleyen.contains(id)) return
        bekleyen.add(id)
        istemci.requestConnection(benimAdim(), id, yasam)
            .addOnFailureListener { bekleyen.remove(id) }
    }

    private val arama = object : EndpointDiscoveryCallback() {
        override fun onEndpointFound(id: String, bilgi: DiscoveredEndpointInfo) {
            val p = bilgi.endpointName.split("|")
            if (p.size < 2 || p[0] != "AFET") return
            // İki telefon aynı anda istek atmasın: küçük jetonlu olan ister,
            // karşı taraf bizi görmezse 6 sn sonra biz de isteriz.
            if (jeton < p[1]) baglan(id)
            else el.postDelayed({ baglan(id) }, 6000)
        }

        override fun onEndpointLost(id: String) {}
    }

    private val yasam = object : ConnectionLifecycleCallback() {
        override fun onConnectionInitiated(id: String, bilgi: ConnectionInfo) {
            if (!bilgi.endpointName.startsWith("AFET|")) { istemci.rejectConnection(id); return }
            istemci.acceptConnection(id, veri)
        }

        override fun onConnectionResult(id: String, sonuc: ConnectionResolution) {
            bekleyen.remove(id)
            if (sonuc.status.isSuccess) {
                bagli.add(id)
                durumGonder()
                js("afetMesh.onPeer(" + JSONObject.quote(id) + ")")
            }
        }

        override fun onDisconnected(id: String) {
            bagli.remove(id)
            durumGonder()
        }
    }

    private val veri = object : PayloadCallback() {
        override fun onPayloadReceived(id: String, p: Payload) {
            if (p.type != Payload.Type.BYTES) return
            val b = p.asBytes() ?: return
            js("afetMesh.onMsg(" + JSONObject.quote(String(b, Charsets.UTF_8)) + "," + JSONObject.quote(id) + ")")
        }

        override fun onPayloadTransferUpdate(id: String, u: PayloadTransferUpdate) {}
    }

    private fun durumGonder() = js("afetMesh.onPeers(" + bagli.size + "," + acik + ")")

    private fun hata(metin: String, e: Exception) {
        js("afetMesh.onStatus(" + JSONObject.quote(metin + ": " + (e.message ?: "")) + ")")
    }
}
