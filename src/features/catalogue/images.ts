const TAILLE_MAX = 5 * 1024 * 1024;

export type TypeImage = "image/jpeg" | "image/png" | "image/webp";

const EXTENSIONS: Record<TypeImage, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function typeImage(octets: Uint8Array): TypeImage | null {
  if (octets.length >= 3 && octets[0] === 0xff && octets[1] === 0xd8 && octets[2] === 0xff) return "image/jpeg";
  if (
    octets.length >= 8 &&
    octets[0] === 0x89 &&
    octets[1] === 0x50 &&
    octets[2] === 0x4e &&
    octets[3] === 0x47 &&
    octets[4] === 0x0d &&
    octets[5] === 0x0a &&
    octets[6] === 0x1a &&
    octets[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    octets.length >= 12 &&
    octets[0] === 0x52 &&
    octets[1] === 0x49 &&
    octets[2] === 0x46 &&
    octets[3] === 0x46 &&
    octets[8] === 0x57 &&
    octets[9] === 0x45 &&
    octets[10] === 0x42 &&
    octets[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export function extensionImage(type: TypeImage): string {
  return EXTENSIONS[type];
}

export function imageRecevable(octets: Uint8Array): TypeImage | null {
  if (octets.length === 0 || octets.length > TAILLE_MAX) return null;
  return typeImage(octets);
}
