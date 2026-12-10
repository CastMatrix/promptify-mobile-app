export interface CoordinateFix {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
}

/**
 * One member's view of the shared distance, as computed by the server.
 * `partner*` fields always describe the other member of the home.
 */
export interface DistanceView {
  sharing: boolean;
  partnerSharing: boolean;
  distanceKm: number | null;
  partnerCity: string | null;
  lastUpdatedAt: string | null;
  isPartnerOnline: boolean;
  serverTime: number;
}
