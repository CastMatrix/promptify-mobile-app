declare module 'react-native-config' {
  export interface NativeConfig {
    APP_ENV?: string;
    API_BASE_URL?: string;
    API_TIMEOUT_MS?: string;
  }

  export const Config: NativeConfig;
  export default Config;
}
