import { apiClient } from '../../../core/api/apiClient';
import { apiContract } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import { readDistanceView, readPartnerWeather } from '../model/locationParse';
import type {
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

export async function stopLocationSharing(): Promise<DistanceView> {
  const response = await apiClient.delete(
    apiContract.couples.locationStop.path,
  );
  return readDistanceView(readSuccessData(response.data));
}
