import { DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType, LinearFilter, PMREMGenerator } from 'three';

const width = 512, height = width / 2;
let pixels;

// Long softboxes and dark flags give rounded metal and curved lenses readable
// reflections at any orientation. Generate the HDR panorama once per page.
function panorama() {
  if (pixels) return pixels;
  const data = new Uint16Array(width * height * 4);
  const azimuths = Float32Array.from({ length: width }, (_, x) => {
    const angle = 2 * Math.PI * ((x + .5) / width - .5);
    return Math.atan2(Math.cos(angle), Math.sin(angle));
  });
  const panels = [
    // azimuth, elevation, half-width, half-height, brightness
    [-.93, .56, .39, .32, 5.2],
    [.94, .11, .075, .53, 7.5],
    [-1.79, .05, .083, .64, 4.4],
    [2.37, .46, .32, .54, 6.1],
    [-2.65, -.14, .37, .055, 2.4],
    [.12, 1.19, 1.12, .12, 3.8],
  ];
  const edge = x => Math.min(1, Math.max(0, (1 - Math.abs(x)) * 9));
  for (let y = 0; y < height; y++) {
    const elevation = Math.PI * ((y + .5) / height - .5);
    const sky = Math.max(0, Math.sin(elevation));
    const floor = Math.max(0, -Math.sin(elevation));
    for (let x = 0; x < width; x++) {
      const azimuth = azimuths[x];
      let light = .045 + .64 * sky + .29 * floor;
      for (const [a, e, w, h, power] of panels) {
        light += power * edge((azimuth-a)/w) * edge((elevation-e)/h);
      }
      const i = 4 * (x + width * y);
      data[i] = DataUtils.toHalfFloat(light * (.95 + floor * .18));
      data[i+1] = DataUtils.toHalfFloat(light);
      data[i+2] = DataUtils.toHalfFloat(light * (1.08 + .14 * sky - .25 * floor));
      data[i+3] = DataUtils.toHalfFloat(1);
    }
  }
  pixels = data;
  return data;
}

export function studioReflection(renderer) {
  const map = new DataTexture(panorama(), width, height);
  map.type = HalfFloatType;
  map.mapping = EquirectangularReflectionMapping;
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromEquirectangular(map);
  generator.dispose();
  map.dispose();
  return target;
}
