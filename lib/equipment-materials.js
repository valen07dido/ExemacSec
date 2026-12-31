import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, Vector4,
} from 'three';

// Tile frequency, normal strength, dye variation, roughness variation.
// Use the same physical scale on adjacent panels, even when their UVs differ.
const finishes = {
  leather: [1.05, .31, .51, .27],
  rubber: [1.24, .25, .26, .21],
  plastic: [1.46, .085, .07, .13],
  enamel: [1.1, .055, .045, .10],
  forged: [1.1, .21, .18, .23],
  satin: [1.32, .055, .05, .12],
  tape: [1.65, .24, .12, .25],
};

const size = 256;
let pixels;

// Slope in RG, grain in B, and broader variation in A. Periodic noise keeps
// the texture seamless. Only the CPU bytes are retained between models.
function grainPixels() {
  if (pixels) return pixels;
  let seed = 3629;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 - .5;
  };
  const noise = Float32Array.from({ length: size * size }, random);
  const mask = size - 1;
  const index = (x, y) => (x & mask) + (y & mask) * size;
  const smooth = x => x * x * (3 - 2 * x);
  const mix = (a, b, t) => a + (b - a) * t;
  function field(x, y, step) {
    const i = x - x % step, j = y - y % step;
    const u = smooth((x-i)/step), v = smooth((y-j)/step);
    return mix(
      mix(noise[index(i,j)], noise[index(i+step,j)], u),
      mix(noise[index(i,j+step)], noise[index(i+step,j+step)], u), v,
    );
  }
  const heights = new Float32Array(noise.length);
  const data = new Uint8ClampedArray(noise.length * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = index(x,y);
      const pores = field(x,y,4) + .46 * field(x,y,2) + .24 * noise[i];
      const cloud = field(x,y,32) + .55 * field(x,y,16) + .34 * field(x,y,8);
      heights[i] = pores + .55 * cloud;
      data[4*i+2] = 128 + 202 * pores;
      data[4*i+3] = 128 + 172 * cloud;
    }
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = index(x,y) * 4;
      data[i] = 128 + 220 * (heights[index(x-1,y)] - heights[index(x+1,y)]);
      data[i+1] = 128 + 220 * (heights[index(x,y-1)] - heights[index(x,y+1)]);
    }
  }
  pixels = new Uint8Array(data.buffer);
  return pixels;
}

const coords = `
  varying vec3 localPoint;
  varying vec3 localNormal;
`;

// Sample in object space so the grain rotates with the model. Filtering
// the slopes with mipmaps avoids sparkling on small screens and at grazing angles.
const surface = `
  vec3 p = localPoint * surfaceParams.x;
  vec3 n = normalize(localNormal);
  vec3 w = pow(abs(n), vec3(4.0));
  w /= max(dot(w, vec3(1.0)), .0001);
  vec4 sideGrain = texture2D(surfaceGrain, p.zy) - .5;
  vec4 topGrain = texture2D(surfaceGrain, p.xz) - .5;
  vec4 frontGrain = texture2D(surfaceGrain, p.xy) - .5;
  vec4 grain = w.x * sideGrain + w.y * topGrain + w.z * frontGrain;
  vec3 slope = w.x * vec3(0., sideGrain.g, sideGrain.r)
             + w.y * vec3(topGrain.r, 0., topGrain.g)
             + w.z * vec3(frontGrain.r, frontGrain.g, 0.);
  slope -= n * dot(n, slope);
  normal = normalize(normal + faceDirection * normalMatrix * slope * surfaceParams.y);
  diffuseColor.rgb *= 1. + surfaceParams.z * (.95 * grain.b + .55 * grain.a);
  roughnessFactor = clamp(roughnessFactor + (grain.a - grain.b) * surfaceParams.w, .11, .99);
`;

export function applyFinishes(model) {
  const materials = new Set();
  model.traverse(({ material }) => {
    if (material?.name && Object.hasOwn(finishes, material.name)) materials.add(material);
  });
  if (!materials.size) return null;
  const tile = new DataTexture(grainPixels(), size, size);
  tile.wrapS = tile.wrapT = RepeatWrapping;
  tile.generateMipmaps = true;
  tile.minFilter = LinearMipmapLinearFilter;
  tile.magFilter = LinearFilter;
  tile.needsUpdate = true;
  for (const material of materials) {
    material.onBeforeCompile = shader => {
      shader.uniforms.surfaceGrain = { value: tile };
      shader.uniforms.surfaceParams = { value: new Vector4(...finishes[material.name]) };
      shader.vertexShader = coords + shader.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
        localPoint = position;
        localNormal = normal;`);
      shader.fragmentShader = coords + `
        uniform mat3 normalMatrix;
        uniform sampler2D surfaceGrain;
        uniform vec4 surfaceParams;
      ` + shader.fragmentShader.replace('#include <normal_fragment_maps>', surface);
    };
  }
  return tile;
}
