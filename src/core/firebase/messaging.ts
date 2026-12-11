import { logger } from '../logging/logger';
import type { NotificationPayload } from './firebaseTypes';

export type AppRoute =
  | 'Home'
  | 'Profile'
  | 'Settings'
  | 'Login'
  | 'Today'
  | 'Questions'
  | 'Mixtape'
  | 'Vault'
  | 'Play'
  | 'Chat';

const ROUTES = new Set<AppRoute>([
  'Home',
  'Profile',
  'Settings',
  'Login',
  'Today',
  'Questions',
  'Mixtape',
  'Vault',
  'Play',
  'Chat',
]);

export function resolveNotificationRoute(
  data: Record<string, string | undefined> | undefined,
): AppRoute | null {
  const route = data?.route;
  if (!route || !ROUTES.has(route as AppRoute)) {
    return null;
  }
  return route as AppRoute;
}

type OpenHandler = (route: AppRoute, payload: NotificationPayload) => void;

let onOpened: OpenHandler | null = null;

export function setNotificationOpenHandler(handler: OpenHandler): void {
  onOpened = handler;
}

export function handleNotificationOpened(payload: NotificationPayload): void {
  const route = resolveNotificationRoute(payload.data);
  if (!route || !onOpened) {
    logger.info('Notification had no routable destination', { route });
    return;
  }
  onOpened(route, payload);
}

export async function getPushToken(): Promise<string | null> {
  logger.info('FCM is not configured. Push token registration is skipped.');
  return null;
}
