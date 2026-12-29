package com.castmatrix.promptify

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class PhotoExifPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
    if (name == PhotoExifModule.NAME) {
      return PhotoExifModule(reactContext)
    }
    return null
  }

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider {
    return ReactModuleInfoProvider {
      mapOf(
        PhotoExifModule.NAME to
          ReactModuleInfo(
            PhotoExifModule.NAME,
            PhotoExifModule::class.java.name,
            false,
            false,
            false,
            false,
          ),
      )
    }
  }
}
