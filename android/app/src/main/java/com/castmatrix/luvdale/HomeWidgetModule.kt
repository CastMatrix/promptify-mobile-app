package com.castmatrix.luvdale

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import org.json.JSONObject

class HomeWidgetModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  @ReactMethod
  fun setSnapshot(raw: String) {
    val json = JSONObject(raw)
    reactApplicationContext
      .getSharedPreferences(LuvdaleWidgetProvider.PREFS, android.content.Context.MODE_PRIVATE)
      .edit()
      .putString("title", json.optString("title", "Luvdale"))
      .putString("mood", json.optString("mood", ""))
      .putString("flight", json.optString("flight", ""))
      .putString("detail", json.optString("detail", ""))
      .putBoolean("dark", json.optBoolean("dark", false))
      .commit()
    LuvdaleWidgetProvider.refresh(reactApplicationContext)
  }

  companion object {
    const val NAME = "HomeWidget"
  }
}
