const types = ["image/png", "image/jpeg", "image/webp"];
export const portableMediaLimit = 4_000_000;
export const isMediaType = (mime: string) => types.includes(mime);
export const isMediaId = (id: string) => /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);

export function matchesImageType(buffer: ArrayBuffer, mime: string) {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 12) return false;
  if (mime === "image/png") return [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => byte === bytes[i]);
  if (mime === "image/jpeg") return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (mime === "image/webp") {
    return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF"
        && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  return false;
}
