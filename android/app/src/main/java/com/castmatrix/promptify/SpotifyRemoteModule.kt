package com.castmatrix.promptify

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.spotify.android.appremote.api.ConnectionParams
import com.spotify.android.appremote.api.Connector
import com.spotify.android.appremote.api.SpotifyAppRemote
import com.spotify.protocol.client.Subscription
import com.spotify.protocol.types.PlayerState
import java.util.concurrent.atomic.AtomicBoolean

class SpotifyRemoteModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private var appRemote: SpotifyAppRemote? = null
  private var playerSubscription: Subscription<PlayerState>? = null

  override fun getName(): String = NAME

  @ReactMethod
  fun play(clientId: String, redirectUri: String, uri: String, promise: Promise) {
    if (clientId.isBlank()) {
      promise.reject("CONFIG", "Set SPOTIFY_CLIENT_ID before controlling Spotify.")
      return
    }
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Open Promptify and try the song again.")
      return
    }
    if (!SpotifyAppRemote.isSpotifyInstalled(reactApplicationContext)) {
      promise.reject("NOT_INSTALLED", "Install the Spotify app, then try again.")
      return
    }
    activity.runOnUiThread {
      val connected = appRemote
      if (connected != null && connected.isConnected) {
        playUri(connected, uri, promise)
        return@runOnUiThread
      }
      val params =
        ConnectionParams.Builder(clientId)
          .setRedirectUri(redirectUri)
          .showAuthView(true)
          .build()
      SpotifyAppRemote.connect(
        activity,
        params,
        object : Connector.ConnectionListener {
          override fun onConnected(remote: SpotifyAppRemote) {
            appRemote = remote
            watch(remote)
            playUri(remote, uri, promise)
          }

          override fun onFailure(error: Throwable) {
            promise.reject("CONNECT", error.message ?: "Could not reach Spotify", error)
          }
        },
      )
    }
  }

  @ReactMethod
  fun pause(promise: Promise) {
    val remote = appRemote
    if (remote == null || !remote.isConnected) {
      promise.resolve(null)
      return
    }
    val settled = AtomicBoolean(false)
    remote.playerApi
      .pause()
      .setResultCallback {
        if (settled.compareAndSet(false, true)) {
          promise.resolve(null)
        }
      }
      .setErrorCallback { error ->
        if (settled.compareAndSet(false, true)) {
          promise.reject("PAUSE", error.message, error)
        }
      }
  }

  @ReactMethod
  fun addListener(eventName: String) {
    // Required by NativeEventEmitter.
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Required by NativeEventEmitter.
  }

  override fun invalidate() {
    playerSubscription?.cancel()
    playerSubscription = null
    SpotifyAppRemote.disconnect(appRemote)
    appRemote = null
    super.invalidate()
  }

  private fun playUri(remote: SpotifyAppRemote, uri: String, promise: Promise) {
    val settled = AtomicBoolean(false)
    remote.playerApi
      .play(uri)
      .setResultCallback {
        if (settled.compareAndSet(false, true)) {
          promise.resolve(null)
        }
      }
      .setErrorCallback { error ->
        if (settled.compareAndSet(false, true)) {
          promise.reject("PLAY", error.message ?: "Spotify could not play that track", error)
        }
      }
  }

  private fun watch(remote: SpotifyAppRemote) {
    playerSubscription?.cancel()
    playerSubscription =
      remote.playerApi.subscribeToPlayerState().setEventCallback { state -> emit(state) }
  }

  private fun emit(state: PlayerState) {
    val track = state.track ?: return
    val map = Arguments.createMap()
    map.putString("title", track.name ?: "")
    map.putString("artist", track.artist?.name ?: "")
    map.putString("uri", track.uri ?: "")
    map.putDouble("positionMs", state.playbackPosition.toDouble())
    map.putDouble("durationMs", track.duration.toDouble())
    map.putBoolean("paused", state.isPaused)
    if (!reactApplicationContext.hasActiveReactInstance()) {
      return
    }
    reactApplicationContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit("spotifyPlayerState", map)
  }

  companion object {
    const val NAME = "SpotifyRemote"
  }
}
