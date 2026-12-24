export const TILE_SIZE = 256;

export interface MapCamera {
  latitude: number;
  longitude: number;
  zoom: number;
}

export interface MapPoint {
  id: string;
  latitude: number;
  longitude: number;
}

export interface MapCluster<T extends MapPoint> {
  id: string;
  latitude: number;
  longitude: number;
  items: T[];
}

export function clampZoom(zoom: number): number {
  return Math.min(18, Math.max(2, zoom));
}

export function lonToX(longitude: number, zoom: number): number {
  return ((longitude + 180) / 360) * TILE_SIZE * 2 ** zoom;
}

export function latToY(latitude: number, zoom: number): number {
  const sin = Math.sin((latitude * Math.PI) / 180);
  const y = 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
  return y * TILE_SIZE * 2 ** zoom;
}

export function xToLon(x: number, zoom: number): number {
  return (x / (TILE_SIZE * 2 ** zoom)) * 360 - 180;
}

export function yToLat(y: number, zoom: number): number {
  const n = Math.PI - (2 * Math.PI * y) / (TILE_SIZE * 2 ** zoom);
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

export function project(
  latitude: number,
  longitude: number,
  camera: MapCamera,
  width: number,
  height: number,
): { x: number; y: number } {
  const cx = lonToX(camera.longitude, camera.zoom);
  const cy = latToY(camera.latitude, camera.zoom);
  return {
    x: lonToX(longitude, camera.zoom) - cx + width / 2,
    y: latToY(latitude, camera.zoom) - cy + height / 2,
  };
}

export function unproject(
  x: number,
  y: number,
  camera: MapCamera,
  width: number,
  height: number,
): { latitude: number; longitude: number } {
  const cx = lonToX(camera.longitude, camera.zoom);
  const cy = latToY(camera.latitude, camera.zoom);
  return {
    longitude: xToLon(cx + x - width / 2, camera.zoom),
    latitude: yToLat(cy + y - height / 2, camera.zoom),
  };
}

export function visibleBounds(
  camera: MapCamera,
  width: number,
  height: number,
): { north: number; south: number; east: number; west: number } {
  const nw = unproject(0, 0, camera, width, height);
  const se = unproject(width, height, camera, width, height);
  return {
    north: nw.latitude,
    south: se.latitude,
    west: nw.longitude,
    east: se.longitude,
  };
}

export function clusterPoints<T extends MapPoint>(
  points: T[],
  camera: MapCamera,
  width: number,
  height: number,
  radiusPx: number = 56,
): MapCluster<T>[] {
  const clusters: MapCluster<T>[] = [];
  for (const point of points) {
    const spot = project(
      point.latitude,
      point.longitude,
      camera,
      width,
      height,
    );
    const host = clusters.find(cluster => {
      const other = project(
        cluster.latitude,
        cluster.longitude,
        camera,
        width,
        height,
      );
      const dx = other.x - spot.x;
      const dy = other.y - spot.y;
      return dx * dx + dy * dy <= radiusPx * radiusPx;
    });
    if (!host) {
      clusters.push({
        id: point.id,
        latitude: point.latitude,
        longitude: point.longitude,
        items: [point],
      });
      continue;
    }
    host.items.push(point);
    host.latitude =
      host.items.reduce((sum, item) => sum + item.latitude, 0) /
      host.items.length;
    host.longitude =
      host.items.reduce((sum, item) => sum + item.longitude, 0) /
      host.items.length;
    host.id = `cluster-${host.items.map(item => item.id).join('-')}`;
  }
  return clusters;
}

export function metersBetween(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function padBounds(
  bounds: { north: number; south: number; east: number; west: number },
  pad: number = 0.02,
): { north: number; south: number; east: number; west: number } {
  return {
    north: Math.min(90, bounds.north + pad),
    south: Math.max(-90, bounds.south - pad),
    east: Math.min(180, bounds.east + pad),
    west: Math.max(-180, bounds.west - pad),
  };
}

export function formatCoord(latitude: number, longitude: number): string {
  const ns = latitude >= 0 ? 'N' : 'S';
  const ew = longitude >= 0 ? 'E' : 'W';
  return `${Math.abs(latitude).toFixed(4)}° ${ns}, ${Math.abs(
    longitude,
  ).toFixed(4)}° ${ew}`;
}
