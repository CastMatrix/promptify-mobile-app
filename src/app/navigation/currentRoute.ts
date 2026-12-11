/**
 * Tiny external store for the deepest focused route name.
 *
 * Updated by `NavigationContainer`'s `onStateChange` in
 * `RootNavigator`; read by components outside any navigator (the
 * floating chat button hides itself on the Chat screen) via
 * `useSyncExternalStore`.
 */

type Listener = () => void;

interface RouteStateLike {
  index?: number;
  routes?: Array<{ name: string; state?: RouteStateLike }>;
}

let currentRouteName: string | null = null;
const listeners = new Set<Listener>();

export function setCurrentRouteName(name: string | null): void {
  if (name === currentRouteName) {
    return;
  }
  currentRouteName = name;
  listeners.forEach(listener => listener());
}

export function subscribeCurrentRoute(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getCurrentRouteName(): string | null {
  return currentRouteName;
}

/** Walk nested navigator state down to the focused leaf route name. */
export function deepestRouteName(state: unknown): string | null {
  let node = state as RouteStateLike | undefined;
  let name: string | null = null;
  while (node?.routes?.length) {
    const index = node.index ?? node.routes.length - 1;
    const route = node.routes[index] ?? node.routes[node.routes.length - 1];
    if (!route) {
      break;
    }
    name = route.name;
    node = route.state;
  }
  return name;
}
