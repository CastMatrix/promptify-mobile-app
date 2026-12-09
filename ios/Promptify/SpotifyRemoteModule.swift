import Foundation
import React
import SpotifyiOS

@objc(SpotifyRemote)
class SpotifyRemote: RCTEventEmitter, SPTAppRemoteDelegate, SPTAppRemotePlayerStateDelegate {
  private var appRemote: SPTAppRemote?
  private var pendingResolve: RCTPromiseResolveBlock?
  private var pendingReject: RCTPromiseRejectBlock?
  private static weak var current: SpotifyRemote?

  override init() {
    super.init()
    SpotifyRemote.current = self
  }

  override static func requiresMainQueueSetup() -> Bool {
    true
  }

  override func supportedEvents() -> [String]! {
    ["spotifyPlayerState"]
  }

  @objc func addListener(_ eventName: String) {}

  @objc func removeListeners(_ count: Double) {}

  @objc(handleOpenURL:)
  static func handle(url: URL) {
    current?.completeAuthorization(url)
  }

  @objc(play:redirectUri:uri:resolver:rejecter:)
  func play(
    _ clientId: String,
    redirectUri: String,
    uri: String,
    resolver: @escaping RCTPromiseResolveBlock,
    rejecter: @escaping RCTPromiseRejectBlock
  ) {
    guard !clientId.isEmpty, let redirect = URL(string: redirectUri) else {
      rejecter("CONFIG", "Set SPOTIFY_CLIENT_ID before controlling Spotify.", nil)
      return
    }
    let remote = remote(clientId: clientId, redirect: redirect)
    if remote.isConnected {
      remote.playerAPI?.play(uri) { _, error in
        if let error {
          rejecter("PLAY", error.localizedDescription, error)
        } else {
          resolver(nil)
        }
      }
      return
    }
    pendingResolve = resolver
    pendingReject = rejecter
    remote.authorizeAndPlayURI(uri) { installed in
      if !installed {
        self.finish(error: "Install the Spotify app, then try again.", code: "NOT_INSTALLED")
      }
    }
  }

  @objc(pause:rejecter:)
  func pause(
    _ resolver: @escaping RCTPromiseResolveBlock,
    rejecter: @escaping RCTPromiseRejectBlock
  ) {
    guard let remote = appRemote, remote.isConnected else {
      resolver(nil)
      return
    }
    remote.playerAPI?.pause { _, error in
      if let error {
        rejecter("PAUSE", error.localizedDescription, error)
      } else {
        resolver(nil)
      }
    }
  }

  func appRemoteDidEstablishConnection(_ appRemote: SPTAppRemote) {
    appRemote.playerAPI?.delegate = self
    appRemote.playerAPI?.subscribe(toPlayerState: { _, _ in })
    pendingResolve?(nil)
    pendingResolve = nil
    pendingReject = nil
  }

  func appRemote(_ appRemote: SPTAppRemote, didFailConnectionAttemptWithError error: Error?) {
    finish(
      error: error?.localizedDescription ?? "Could not reach Spotify",
      code: "CONNECT"
    )
  }

  func appRemote(_ appRemote: SPTAppRemote, didDisconnectWithError error: Error?) {}

  func playerStateDidChange(_ playerState: SPTAppRemotePlayerState) {
    let track = playerState.track
    let artist = (track.artist as? SPTAppRemoteArtist)?.name ?? ""
    sendEvent(
      withName: "spotifyPlayerState",
      body: [
        "title": track.name,
        "artist": artist,
        "uri": track.uri,
        "positionMs": playerState.playbackPosition,
        "durationMs": track.duration,
        "paused": playerState.isPaused,
      ]
    )
  }

  private func remote(clientId: String, redirect: URL) -> SPTAppRemote {
    if let appRemote {
      return appRemote
    }
    let configuration = SPTConfiguration(clientID: clientId, redirectURL: redirect)
    let created = SPTAppRemote(configuration: configuration, logLevel: .info)
    created.delegate = self
    appRemote = created
    return created
  }

  private func completeAuthorization(_ url: URL) {
    guard let remote = appRemote else {
      return
    }
    let parameters = remote.authorizationParameters(from: url)
    if let token = parameters?[SPTAppRemoteAccessTokenKey] {
      remote.connectionParameters.accessToken = token
      remote.connect()
      return
    }
    if let message = parameters?[SPTAppRemoteErrorDescriptionKey] {
      finish(error: message, code: "AUTH")
    }
  }

  private func finish(error: String, code: String) {
    pendingReject?(code, error, nil)
    pendingResolve = nil
    pendingReject = nil
  }
}
