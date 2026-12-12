import { apiClient } from '../../../core/api/apiClient';
import { apiContract } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import {
  readBatteryShare,
  readBatteryView,
  readDistanceView,
  readPartnerWeather,
} from '../model/locationParse';
import type {
  BatteryShare,
  BatteryView,
  CoordinateFix,
  DistanceView,
  PartnerWeather,
} from '../model/types';

export async function fetchDistanceView(): Promise<DistanceView> {
  const response = await apiClient.get(apiContract.couples.locationView.path);
  return readDistanceView(readSuccessData(response.data));
}

export async function reportLocation(
  fix: CoordinateFix,
): Promise<DistanceView> {
  const response = await apiClient.put(
    apiContract.couples.locationUpdate.path,
    {
      latitude: fix.latitude,
      longitude: fix.longitude,
      ...(fix.accuracyMeters != null ? { accuracy: fix.accuracyMeters } : {}),
    },
  );
  return readDistanceView(readSuccessData(response.data));
}

export async function fetchPartnerWeather(): Promise<PartnerWeather> {
  const response = await apiClient.get(apiContract.couples.partnerWeather.path);
  return readPartnerWeather(readSuccessData(response.data));
}

/** The caller's own weather at their shared fix; same shape as the partner's. */
export async function fetchMyWeather(): Promise<PartnerWeather> {
  const response = await apiClient.get(apiContract.couples.myWeather.path);
  return readPartnerWeather(readSuccessData(response.data));
}

export async function fetchBatteryView(): Promise<BatteryView> {
  const response = await apiClient.get(apiContract.couples.batteryView.path);
  return readBatteryView(readSuccessData(response.data));
}

export async function reportBattery(
  level: number,
  isCharging: boolean,
): Promise<BatteryShare> {
  const response = await apiClient.put(apiContract.couples.batteryUpdate.path, {
    level,
    isCharging,
  });
  const share = readBatteryShare(readSuccessData(response.data));
  if (!share) {
    throw new Error('The server sent an unexpected battery share.');
  }
  return share;
}

export async function stopLocationSharing(): Promise<DistanceView> {
  const response = await apiClient.delete(
    apiContract.couples.locationStop.path,
  );
  return readDistanceView(readSuccessData(response.data));
}
