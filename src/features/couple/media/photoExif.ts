export interface PhotoExif {
  latitude: number | null;
  longitude: number | null;
  altitude: number | null;
  capturedAt: string | null;
  width: number | null;
  height: number | null;
  hasGps: boolean;
  metadataAvailable: boolean;
}

const EMPTY: PhotoExif = {
  latitude: null,
  longitude: null,
  altitude: null,
  capturedAt: null,
  width: null,
  height: null,
  hasGps: false,
  metadataAvailable: false,
};

/** Reads GPS and capture time from the original photo bytes on the phone. */
export async function readPhotoExif(uri: string): Promise<PhotoExif> {
  try {
    const response = await fetch(uri);
    const buffer = await response.arrayBuffer();
    return parsePhotoExif(buffer);
  } catch {
    return EMPTY;
  }
}

export function parsePhotoExif(buffer: ArrayBuffer): PhotoExif {
  const bytes = new Uint8Array(buffer);
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return parseJpegExif(buffer);
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return parsePngExif(bytes);
  }
  const embedded = findEmbeddedExif(bytes);
  return embedded ?? EMPTY;
}

export function parseJpegExif(buffer: ArrayBuffer): PhotoExif {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return EMPTY;
  }
  let offset = 2;
  while (offset + 4 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      break;
    }
    const marker = bytes[offset + 1] ?? 0;
    const size = (bytes[offset + 2] ?? 0) * 256 + (bytes[offset + 3] ?? 0);
    if (marker === 0xe1) {
      const start = offset + 4;
      const header = String.fromCharCode(
        bytes[start] ?? 0,
        bytes[start + 1] ?? 0,
        bytes[start + 2] ?? 0,
        bytes[start + 3] ?? 0,
      );
      if (header === 'Exif') {
        return readTiff(bytes, start + 6);
      }
    }
    if (marker === 0xda) {
      break;
    }
    offset += 2 + size;
  }
  return EMPTY;
}

function readTiff(bytes: Uint8Array, tiff: number): PhotoExif {
  if (tiff + 8 >= bytes.length) {
    return EMPTY;
  }
  const little = bytes[tiff] === 0x49 && bytes[tiff + 1] === 0x49;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (at: number) =>
    little ? view.getUint16(at, true) : view.getUint16(at, false);
  const u32 = (at: number) =>
    little ? view.getUint32(at, true) : view.getUint32(at, false);
  const ifd0 = tiff + u32(tiff + 4);
  const tags = readIfd(bytes, tiff, ifd0, u16, u32);
  const exifIfd = tags.get(0x8769);
  const gpsIfd = tags.get(0x8825);
  const exifTags =
    typeof exifIfd === 'number'
      ? readIfd(bytes, tiff, tiff + exifIfd, u16, u32)
      : new Map<number, IfdValue>();
  const gpsTags =
    typeof gpsIfd === 'number'
      ? readIfd(bytes, tiff, tiff + gpsIfd, u16, u32)
      : new Map<number, IfdValue>();

  const lat = gpsCoord(gpsTags.get(2), gpsTags.get(1));
  const lon = gpsCoord(gpsTags.get(4), gpsTags.get(3));
  const altitude = rational(gpsTags.get(6));
  const captured =
    asAscii(exifTags.get(0x9003)) ??
    asAscii(exifTags.get(0x9004)) ??
    asAscii(tags.get(0x0132));
  const width = asNumber(exifTags.get(0xa002) ?? tags.get(0x0100));
  const height = asNumber(exifTags.get(0xa003) ?? tags.get(0x0101));
  const capturedAt = captured ? exifDateToIso(captured) : null;
  // Android's Photo Picker redacts EXIF GPS by zeroing the bytes to (0, 0).
  const redacted = lat === 0 && lon === 0;
  const hasGps = lat !== null && lon !== null && !redacted;
  return {
    latitude: hasGps ? lat : null,
    longitude: hasGps ? lon : null,
    altitude: hasGps ? altitude : null,
    capturedAt,
    width,
    height,
    hasGps,
    metadataAvailable: hasGps || capturedAt !== null,
  };
}

type IfdValue = number | number[] | string;

function readIfd(
  bytes: Uint8Array,
  tiff: number,
  ifd: number,
  u16: (at: number) => number,
  u32: (at: number) => number,
): Map<number, IfdValue> {
  const tags = new Map<number, IfdValue>();
  if (ifd + 2 > bytes.length) {
    return tags;
  }
  const count = u16(ifd);
  for (let index = 0; index < count; index += 1) {
    const entry = ifd + 2 + index * 12;
    if (entry + 12 > bytes.length) {
      break;
    }
    const tag = u16(entry);
    const type = u16(entry + 2);
    const length = u32(entry + 4);
    const valueOffset = entry + 8;
    tags.set(tag, readValue(bytes, tiff, type, length, valueOffset, u16, u32));
  }
  return tags;
}

function readValue(
  bytes: Uint8Array,
  tiff: number,
  type: number,
  length: number,
  valueOffset: number,
  u16: (at: number) => number,
  u32: (at: number) => number,
): IfdValue {
  const unit =
    type === 3
      ? 2
      : type === 4 || type === 9
      ? 4
      : type === 5 || type === 10
      ? 8
      : 1;
  const size = unit * length;
  const start = size > 4 ? tiff + u32(valueOffset) : valueOffset;
  if (type === 2) {
    let text = '';
    for (let index = 0; index < length; index += 1) {
      const code = bytes[start + index] ?? 0;
      if (code === 0) {
        break;
      }
      text += String.fromCharCode(code);
    }
    return text;
  }
  if (type === 5 || type === 10) {
    const values: number[] = [];
    for (let index = 0; index < length; index += 1) {
      const at = start + index * 8;
      const numerator = u32(at);
      const denominator = u32(at + 4) || 1;
      values.push(numerator / denominator);
    }
    return values;
  }
  if (type === 3) {
    return length === 1
      ? u16(start)
      : Array.from({ length }, (_, index) => u16(start + index * 2));
  }
  if (type === 4 || type === 9) {
    return length === 1
      ? u32(start)
      : Array.from({ length }, (_, index) => u32(start + index * 4));
  }
  return bytes[start] ?? 0;
}

function gpsCoord(
  value: IfdValue | undefined,
  ref: IfdValue | undefined,
): number | null {
  if (!Array.isArray(value) || value.length < 3) {
    return null;
  }
  const degrees =
    (value[0] ?? 0) + (value[1] ?? 0) / 60 + (value[2] ?? 0) / 3600;
  const sign = ref === 'S' || ref === 'W' ? -1 : 1;
  return Number.isFinite(degrees) ? sign * degrees : null;
}

function rational(value: IfdValue | undefined): number | null {
  if (typeof value === 'number') {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === 'number') {
    return value[0];
  }
  return null;
}

function asAscii(value: IfdValue | undefined): string | null {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : null;
}

function asNumber(value: IfdValue | undefined): number | null {
  return typeof value === 'number' ? value : null;
}

function exifDateToIso(value: string): string | null {
  const match = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(
    value,
  );
  if (!match) {
    return null;
  }
  const iso = `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}`;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function parsePngExif(bytes: Uint8Array): PhotoExif {
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const size =
      (bytes[offset] ?? 0) * 16777216 +
      (bytes[offset + 1] ?? 0) * 65536 +
      (bytes[offset + 2] ?? 0) * 256 +
      (bytes[offset + 3] ?? 0);
    const type = String.fromCharCode(
      bytes[offset + 4] ?? 0,
      bytes[offset + 5] ?? 0,
      bytes[offset + 6] ?? 0,
      bytes[offset + 7] ?? 0,
    );
    if (type === 'eXIf' && size > 8) {
      return readTiff(bytes, offset + 8);
    }
    if (type === 'IEND') {
      break;
    }
    offset += 12 + size;
  }
  return EMPTY;
}

function findEmbeddedExif(bytes: Uint8Array): PhotoExif | null {
  const limit = Math.min(bytes.length - 10, 512_000);
  for (let index = 0; index < limit; index += 1) {
    if (
      bytes[index] === 0x45 &&
      bytes[index + 1] === 0x78 &&
      bytes[index + 2] === 0x69 &&
      bytes[index + 3] === 0x66 &&
      bytes[index + 4] === 0x00 &&
      bytes[index + 5] === 0x00
    ) {
      const direct = readTiff(bytes, index + 6);
      if (direct.metadataAvailable) {
        return direct;
      }
      const skipped = readTiff(bytes, index + 10);
      if (skipped.metadataAvailable) {
        return skipped;
      }
    }
    if (bytes[index] === 0xff && bytes[index + 1] === 0xd8) {
      const jpeg = parseJpegExif(bytes.slice(index).buffer);
      if (jpeg.metadataAvailable) {
        return jpeg;
      }
    }
  }
  return null;
}
