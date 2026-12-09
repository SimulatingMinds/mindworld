import * as THREE from "three";

function seededHash(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Generates a tileable 512x512 organic terrain bump map (grass grain + pebbles + strata)
 * purely in browser Canvas — zero external URLs, 100% deterministic in Remotion.
 */
export function createGroundBumpTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Tileable periodic trig + micro grain
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const coarse =
        0.5 +
        0.22 * Math.sin(u * 4 + Math.cos(v * 3)) +
        0.18 * Math.cos(v * 5 - Math.sin(u * 4)) +
        0.1 * Math.sin((u + v) * 9);
      const fine = seededHash(x, y, 17) * 0.26;
      const val = Math.max(0, Math.min(255, Math.floor((coarse * 0.74 + fine) * 255)));
      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.needsUpdate = true;
  return tex;
}

/** Vertical striated tree bark texture for crisp trunk detail. */
export function createBarkTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#5B4030";
  ctx.fillRect(0, 0, w, h);

  for (let x = 0; x < w; x += 2) {
    const shade = Math.floor(62 + seededHash(x, 3, 91) * 48);
    ctx.fillStyle = `rgb(${shade + 22}, ${shade + 4}, ${Math.max(20, shade - 14)})`;
    ctx.fillRect(x, 0, 2, h);
  }
  for (let i = 0; i < 140; i++) {
    const x = Math.floor(seededHash(i, 1, 55) * w);
    const y = Math.floor(seededHash(i, 2, 55) * h);
    const len = 14 + Math.floor(seededHash(i, 3, 55) * 34);
    ctx.fillStyle = "rgba(32, 20, 14, 0.45)";
    ctx.fillRect(x, y, 2, len);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}
