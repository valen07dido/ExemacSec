import { CanvasTexture, Group, RepeatWrapping, SRGBColorSpace } from 'three';
import { box, finish, panel, pipe, sample, stud } from './equipment-geometry.js';

// Fine leather grain over mottled dye, reused for the bib, edging and pockets.
function leather(color) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const bytes = ctx.createImageData(512, 512);
  let seed = 1247;
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      seed = Math.imul(1664525, seed) + 1013904223 | 0;
      const wave = Math.sin(x * 0.061 + Math.sin(y * 0.037)) * Math.cos(y * 0.086 + x * 0.05);
      const shade = 205 + wave * 15 + (seed / 2147483648) * 39;
      const i = 4 * (x + 512 * y);
      bytes.data[i] = bytes.data[i + 1] = bytes.data[i + 2] = shade;
      bytes.data[i + 3] = 255;
    }
  }
  ctx.putImageData(bytes, 0, 0);
  const grain = new CanvasTexture(canvas);
  grain.colorSpace = SRGBColorSpace;
  grain.wrapS = grain.wrapT = RepeatWrapping;
  grain.repeat.set(1.2, 1.8);
  const hide = finish(color, 0.74);
  hide.map = hide.bumpMap = grain;
  hide.bumpScale = 0.012;
  return hide;
}

export function apron() {
  const group = new Group();
  const hide = leather(0xc2713d);
  const pocket = hide.clone();
  pocket.color.setHex(0x985131);
  const edge = finish(0x63351e, 0.72);
  const thread = finish(0xf6bc75, 0.72);
  const brass = finish(0xffc578, 0.3, 0.73);

  // The waist wraps around an invisible torso. The skirt falls into softer folds.
  function bib(u, v, depth = 0) {
    const t = u * 2 - 1;
    const cut = Math.max(0, (v - 0.65) / 0.35);
    const width = 1.02 - 0.165 * v - 0.43 * (1 - (1 - cut) ** 3);
    const wave = Math.sin(10 * t + 2 * v) + 0.32 * Math.sin(20 * t - 3 * v);
    const x = t * width;
    const y = v * 2.92 - 1.72 + 0.045 * wave * (1 - v) ** 4;
    const z = 0.39 - 0.76 * x * x + 0.12 * wave * (1 - v) ** 2 + 0.036 * Math.sin(15 * v + t);
    return [x, y, z + depth];
  }
  panel(group, hide, 56, 56, bib);
  for (const side of [0, 1]) {
    const sign = side ? 1 : -1;
    pipe(group, edge, sample(48, v => bib(side, v)), 0.014);
    pipe(group, edge, sample(48, u => bib(u, side)), 0.014);
    pipe(group, thread, sample(48, v => bib(side - sign * 0.027, v, 0.009)), 0.005);
    pipe(group, thread, sample(48, u => bib(u, side - sign * 0.015, 0.009)), 0.005);
    const anchor = bib(side - sign * 0.12, 0.97);
    box(group, edge, anchor, [0.125, 0.22, 0.064]);
    stud(group, brass, [anchor[0], anchor[1] - 0.04, anchor[2] + 0.045], [0.034, 0.034, 0.017]);
    stud(group, brass, bib(side - sign * 0.038, 0.625, 0.014), [0.036, 0.036, 0.025]);
  }

  // Flat straps, not solid tubes. A brass buckle joins the waist strap at the rear.
  panel(group, edge, 56, 3, (u, v) => {
    const t = (u - 0.5) * Math.PI;
    return [(0.345 + 0.1 * (v - 0.5)) * Math.sin(t), 1.16 + (0.77 + 0.09 * (v - 0.5)) * Math.cos(t), 0.315 - Math.cos(t) * 0.77];
  });
  panel(group, edge, 56, 2, (u, v) => {
    const t = Math.PI * u;
    return [0.914 * Math.cos(t), 0.029 + 0.145 * v, -0.18 - 0.83 * Math.sin(t)];
  });
  box(group, brass, [0, 0.093, -1.018], [0.26, 0.2, 0.04]);
  box(group, edge, [0, 0.093, -1.047], [0.17, 0.112, 0.024]);

  function pouch(left, right, bottom, top) {
    const at = (u, v, offset = 0) => bib(left + u * (right - left), bottom + v * (top - bottom),
      0.024 + offset + Math.sin(Math.PI * u) * (0.012 + 0.085 * v));
    panel(group, pocket, 24, 16, at);
    for (const side of [0, 1]) {
      pipe(group, thread, sample(18, t => at(0.05 + side * 0.9, t, 0.007)), 0.005);
      pipe(group, thread, sample(20, t => at(t, 0.06 + side * 0.87, 0.007)), 0.005);
      stud(group, brass, at(0.06 + side * 0.88, 0.94, 0.015), [0.026, 0.026, 0.015]);
    }
    pipe(group, edge, sample(20, t => at(t, 1)), 0.015);
  }
  pouch(0.25, 0.75, 0.741, 0.89);
  pouch(0.115, 0.49, 0.305, 0.535);
  pouch(0.51, 0.885, 0.305, 0.535);
  return group;
}
