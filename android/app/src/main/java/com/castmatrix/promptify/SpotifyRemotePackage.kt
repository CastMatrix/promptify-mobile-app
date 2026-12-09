package com.castmatrix.promptify

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class SpotifyRemotePackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
    if (name == SpotifyRemoteModule.NAME) {
      return SpotifyRemoteModule(reactContext)
    }
    return null
  }

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider {
    return ReactModuleInfoProvider {
      mapOf(
        SpotifyRemoteModule.NAME to
          ReactModuleInfo(
            SpotifyRemoteModule.NAME,
            SpotifyRemoteModule::class.java.name,
            false,
            false,
            false,
            false,
          ),
      )
    }
  }
}
