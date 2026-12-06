import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';
import { create } from 'zustand';

export interface NetworkState {
  isConnected: boolean;
  isInternetReachable: boolean | null;
  setFromNetInfo: (state: NetInfoState) => void;
}

function isOnline(
  state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>,
): boolean {
  return Boolean(state.isConnected) && state.isInternetReachable !== false;
}

export const useNetworkStore = create<NetworkState>(set => ({
  isConnected: true,
  isInternetReachable: null,
  setFromNetInfo: state => {
    set({
      isConnected: Boolean(state.isConnected),
      isInternetReachable: state.isInternetReachable,
    });
  },
}));

let unsubscribe: (() => void) | null = null;

export function startNetworkMonitor(): void {
  if (unsubscribe) {
    return;
  }
  unsubscribe = NetInfo.addEventListener(state => {
    useNetworkStore.getState().setFromNetInfo(state);
    onlineManager.setOnline(isOnline(state));
  });
  onlineManager.setEventListener(setOnline => {
    return NetInfo.addEventListener(state => {
      setOnline(isOnline(state));
    });
  });
}

export function stopNetworkMonitor(): void {
  unsubscribe?.();
  unsubscribe = null;
}
