plugins {
    id("com.android.application")
}

android {
    namespace = "id.edunusa.kalenderlengkap"
    compileSdk = 36

    defaultConfig {
        applicationId = "id.edunusa.kalenderlengkap"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }

    // Signing rilis hanya dari environment variable. Keystore dan kata
    // sandinya TIDAK pernah ditulis di file ini, README, atau repo.
    val keystorePath = System.getenv("KALENDER_LENGKAP_KEYSTORE")
    signingConfigs {
        if (!keystorePath.isNullOrBlank()) {
            create("release") {
                storeFile = file(keystorePath)
                storePassword = System.getenv("KALENDER_LENGKAP_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("KALENDER_LENGKAP_KEY_ALIAS")
                keyPassword = System.getenv("KALENDER_LENGKAP_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (!keystorePath.isNullOrBlank()) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
