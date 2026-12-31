package com.dicy

import android.app.Application
import android.os.Environment
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import kotlin.concurrent.thread

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    // loadReactNative() initialises SoLoader with OpenSourceMergedSoMapping
    // and loads the new-architecture entry point.
    loadReactNative(this)
    removeCameraLeftovers()
  }

  /**
   * The camera picker writes every full-size capture ("image-<uuid>...") to
   * the app's external Pictures folder and never removes it: delete those.
   * Its cropped pictures ("<uuid>.jpg") are in the same folder and must stay:
   * players saved by earlier versions still point to them.
   */
  private fun removeCameraLeftovers() {
    thread(name = "camera-cleanup") {
      runCatching {
        getExternalFilesDir(Environment.DIRECTORY_PICTURES)
            ?.listFiles { file -> file.name.startsWith("image-") }
            ?.forEach { it.delete() }
      }
    }
  }
}
