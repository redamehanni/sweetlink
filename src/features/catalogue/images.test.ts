import { describe, expect, it } from "vitest";
import { imageRecevable, typeImage } from "./images";

describe("images du catalogue", () => {
  it("reconnaît jpeg, png et webp à leurs octets, pas à leur nom", () => {
    expect(typeImage(Uint8Array.from([0xff, 0xd8, 0xff, 0x00]))).toBe("image/jpeg");
    expect(typeImage(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    const webp = new Uint8Array(12);
    webp.set([0x52, 0x49, 0x46, 0x46], 0);
    webp.set([0x57, 0x45, 0x42, 0x50], 8);
    expect(typeImage(webp)).toBe("image/webp");
    expect(typeImage(Uint8Array.from([0x3c, 0x73, 0x76, 0x67]))).toBeNull();
  });

  it("refuse un fichier vide", () => {
    expect(imageRecevable(new Uint8Array())).toBeNull();
  });
});
