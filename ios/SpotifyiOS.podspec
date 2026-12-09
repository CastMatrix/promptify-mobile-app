Pod::Spec.new do |spec|
  spec.name = 'SpotifyiOS'
  spec.version = '5.0.1'
  spec.summary = 'Spotify iOS SDK'
  spec.homepage = 'https://github.com/spotify/ios-sdk'
  spec.license = { :type => 'Proprietary', :text => 'Spotify iOS SDK license' }
  spec.author = 'Spotify'
  spec.platform = :ios, '15.1'
  spec.source = { :http => 'https://github.com/spotify/ios-sdk/archive/refs/tags/v5.0.1.zip' }
  spec.prepare_command = <<-CMD
    framework=$(find . -name 'SpotifyiOS.xcframework' -print -quit)
    if [ -n "$framework" ] && [ "$framework" != "./SpotifyiOS.xcframework" ]; then
      rm -rf ./SpotifyiOS.xcframework
      mv "$framework" ./SpotifyiOS.xcframework
    fi
  CMD
  spec.vendored_frameworks = 'SpotifyiOS.xcframework'
end
