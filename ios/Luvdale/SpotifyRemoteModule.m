#import <React/RCTEventEmitter.h>

@interface RCT_EXTERN_MODULE(SpotifyRemote, RCTEventEmitter)
RCT_EXTERN_METHOD(play:(NSString *)clientId
                  redirectUri:(NSString *)redirectUri
                  uri:(NSString *)uri
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(pause:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
@end
