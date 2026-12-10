package com.castmatrix.promptify

import android.content.Context
import com.chuckerteam.chucker.api.ChuckerInterceptor
import com.facebook.react.modules.network.OkHttpClientFactory
import com.facebook.react.modules.network.OkHttpClientProvider
import okhttp3.OkHttpClient

/**
 * Records the app's HTTP calls in the debug Chucker notification.
 * Release uses the no-op artifact, so this records nothing there.
 * Authorization and cookies stay out of the saved log.
 */
class ChuckerClientFactory(private val context: Context) : OkHttpClientFactory {
  override fun createNewNetworkModuleClient(): OkHttpClient {
    return OkHttpClientProvider.createClientBuilder(context)
      .addInterceptor(
        ChuckerInterceptor.Builder(context)
          .redactHeaders("Authorization", "Cookie")
          .build(),
      )
      .build()
  }
}
