import com.android.build.gradle.internal.api.BaseVariantOutputImpl

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Sürüm tek yerden: android/VERSION dosyası (örn. 0.1.0)
val surum = rootProject.file("VERSION").readText().trim()
val parca = surum.split(".").map { it.toIntOrNull() ?: 0 }
val surumKodu = parca[0] * 10000 + parca.getOrElse(1) { 0 } * 100 + parca.getOrElse(2) { 0 }

android {
    namespace = "com.ozdemir.afetiletisim"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.ozdemir.afetiletisim"
        minSdk = 21
        targetSdk = 34
        versionCode = surumKodu
        versionName = surum
    }

    signingConfigs {
        create("imza") {
            storeFile = rootProject.file("imza/afet.jks")
            storePassword = System.getenv("KEYSTORE_PASS") ?: ""
            keyAlias = "afet"
            keyPassword = System.getenv("KEYSTORE_PASS") ?: ""
            storeType = "pkcs12"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = if (rootProject.file("imza/afet.jks").exists())
                signingConfigs.getByName("imza") else signingConfigs.getByName("debug")
        }
    }

    buildFeatures { buildConfig = true }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }

    // APK adı: AfetIletisim-v0.1.0.apk (app-debug / app-release değil)
    applicationVariants.all {
        val v = this
        outputs.all {
            (this as BaseVariantOutputImpl).outputFileName = "AfetIletisim-v${v.versionName}.apk"
        }
    }
}

dependencies {
    // Şebekesiz mod: Bluetooth + Wi-Fi ile telefondan telefona
    implementation("com.google.android.gms:play-services-nearby:19.3.0")
}
