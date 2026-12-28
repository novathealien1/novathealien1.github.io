// STACKS Keyboard — Copyright (c) 2026 Christopher Leigh Mann / NOVA INC
plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "com.nlv.stacks"
    compileSdk = 34
    defaultConfig {
        applicationId = "com.nlv.stacks"
        minSdk = 24
        targetSdk = 34
        versionCode = 2
        versionName = "0.1.1-test"
    }
    buildTypes { release { isMinifyEnabled = false } }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}
dependencies {
    testImplementation("junit:junit:4.13.2")
}
