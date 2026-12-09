package com.castmatrix.promptify

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class HomeWidgetPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
    if (name == HomeWidgetModule.NAME) {
      return HomeWidgetModule(reactContext)
    }
    return null
  }

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider {
    return ReactModuleInfoProvider {
      mapOf(
        HomeWidgetModule.NAME to
          ReactModuleInfo(
            HomeWidgetModule.NAME,
            HomeWidgetModule::class.java.name,
            false,
            false,
            false,
            false,
          ),
      )
    }
  }
}
