export type AnalyticsEventName =
  | 'app_opened'
  | 'login_succeeded'
  | 'registration_completed'
  | 'screen_viewed'
  | 'logout'
  | 'notification_opened';

export interface AnalyticsParams {
  [key: string]: string | number | boolean | undefined;
}

export interface RemoteConfigValues {
  maintenanceMode: boolean;
  minSupportedVersion: string;
  forceUpdate: boolean;
  registrationEnabled: boolean;
}

export const remoteConfigDefaults: RemoteConfigValues = {
  maintenanceMode: false,
  minSupportedVersion: '1.0.0',
  forceUpdate: false,
  registrationEnabled: false,
};

export interface NotificationPayload {
  title?: string;
  body?: string;
  data?: Record<string, string | undefined>;
}
