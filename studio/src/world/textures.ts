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

/** Half-timbered plaster wall texture (warm stucco + dark oak crossbeams). */
export function createTimberPlasterTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#E8DEC8";
  ctx.fillRect(0, 0, size, size);

  // Subtle warm plaster speckle
  for (let i = 0; i < 900; i++) {
    const x = Math.floor(seededHash(i, 1, 31) * size);
    const y = Math.floor(seededHash(i, 2, 31) * size);
    const alpha = 0.06 + seededHash(i, 3, 31) * 0.08;
    ctx.fillStyle = `rgba(130, 110, 88, ${alpha})`;
    ctx.fillRect(x, y, 3, 3);
  }

  // Dark oak framing beams
  ctx.fillStyle = "#4A3222";
  ctx.fillRect(0, 0, size, 16);
  ctx.fillRect(0, size - 16, size, 16);
  ctx.fillRect(0, 0, 16, size);
  ctx.fillRect(size - 16, 0, 16, size);
  ctx.fillRect(size / 2 - 7, 0, 14, size);
  ctx.fillRect(0, size / 2 - 7, size, 14);

  // Diagonal timber braces
  ctx.strokeStyle = "#4A3222";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(12, size - 12);
  ctx.lineTo(size / 2, size / 2);
  ctx.moveTo(size - 12, size - 12);
  ctx.lineTo(size / 2, size / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Terracotta / slate shingle roof texture. */
export function createRoofTileTexture(baseHex = "#A34832"): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const rows = 10;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    ctx.fillRect(0, y + rowH - 3, size, 3);
    const offset = (r % 2) * 16;
    for (let x = -16; x < size + 16; x += 32) {
      const tint = (seededHash(x, r, 47) - 0.5) * 26;
      ctx.fillStyle =
        tint > 0
          ? `rgba(255, 240, 220, ${tint / 220})`
          : `rgba(15, 10, 10, ${-tint / 180})`;
      ctx.fillRect(x + offset, y, 30, rowH - 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

/** Cobblestone / packed earth road texture. */
export function createCobbleTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#6B655C";
  ctx.fillRect(0, 0, size, size);

  for (let row = 0; row < 12; row++) {
    const y = row * (size / 12);
    const shift = (row % 2) * 12;
    for (let col = -1; col < 11; col++) {
      const x = col * 24 + shift;
      const g = Math.floor(118 + seededHash(col, row, 73) * 44);
      ctx.fillStyle = `rgb(${g + 6}, ${g + 2}, ${g - 6})`;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, 20, size / 12 - 4, 4);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.needsUpdate = true;
  return tex;
}

/** Renders crisp agent-authored custom text onto a weathered wooden 3D signboard. */
export function createSignTexture(text: string): THREE.CanvasTexture {
  const w = 512;
  const h = 160;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Weathered timber plank backdrop
  ctx.fillStyle = "#5C3D28";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#3A2518";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  // Subtle horizontal wood grain
  for (let y = 14; y < h - 14; y += 12) {
    ctx.fillStyle = "rgba(35, 20, 12, 0.25)";
    ctx.fillRect(10, y, w - 20, 2);
  }

  ctx.fillStyle = "#FEF3C7";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = text.split("\n");
  if (lines.length === 1) {
    ctx.font = 'bold 42px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(lines[0], w / 2, h / 2, w - 44);
  } else {
    ctx.font = 'bold 34px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(lines[0], w / 2, h * 0.36, w - 44);
    ctx.font = '600 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = "#7DD3FC";
    ctx.fillText(lines[1], w / 2, h * 0.7, w - 44);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
