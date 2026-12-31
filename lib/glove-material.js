import {
  Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping, Vector3,
} from 'three';

const size = 128;
const clamp = value => Math.max(0, Math.min(1, value));

// Two slanted loops make a stitch. Adjacent rows overlap at the tips of the V.
function stitch(u, v) {
  const x = Math.abs(u % 1 - 0.5);
  const y = v % 1 - 0.5;
  let height = 0;
  for (let row = -1; row <= 1; row++) {
    const along = y + row;
    const across = x - 0.25 - 0.22 * along;
    const yarn = 1 - (across / 0.235) ** 2 - (along / 0.78) ** 2;
    height = Math.max(height, yarn);
  }
  return height;
}

// Bake the slope (RG), height (B) and fine grain (A) once, so the lighting
// follows the yarn and rubber as the glove turns. Wrap samples at every edge.
function surfaceTile(knitted) {
  const height = new Float32Array(size * size);
  const data = new Uint8Array(size * size * 4);
  let seed = 173;
  const noise = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const index = (x, y) => ((y + size) % size) * size + (x + size) % size;
  const grains = Float32Array.from(height, noise);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = index(x, y);
      const grain = grains[i];
      if (knitted) {
        const loop = stitch(x / 16, y / 16);
        height[i] = loop * 0.93 + grain * 0.07;
      } else {
        const neighbors = grains[index(x - 1, y)] + grains[index(x + 1, y)]
          + grains[index(x, y - 1)] + grains[index(x, y + 1)];
        height[i] = grain * 0.5 + neighbors * 0.125;
      }
    }
  }
  const strength = knitted ? 1.12 : 0.72;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = index(x, y);
      const dx = height[index(x - 1, y)] - height[index(x + 1, y)];
      const dy = height[index(x, y - 1)] - height[index(x, y + 1)];
      data[i * 4] = Math.round(255 * clamp(0.5 + dx * strength));
      data[i * 4 + 1] = Math.round(255 * clamp(0.5 + dy * strength));
      data[i * 4 + 2] = Math.round(255 * clamp(height[i]));
      data[i * 4 + 3] = Math.round(255 * grains[i]);
    }
  }
  const texture = new DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const coordinates = /* glsl */ `
  varying vec3 glovePosition;
  varying vec3 gloveNormal;
`;

const surfaces = /* glsl */ `
  uniform mat3 normalMatrix;
  uniform float density;
  uniform vec3 tips[5];
  uniform vec3 knitColor;
  uniform vec3 rubberColor;
  uniform sampler2D yarn;
  uniform sampler2D grip;

  // Blend three local projections to avoid seams on the sides of the fingers.
  vec4 surfaceAt(vec2 uv, float coated) {
    return mix(texture2D(yarn, uv), texture2D(grip, uv * 0.56), coated);
  }

  float coating(vec3 p) {
    float dipped = 1.0 - smoothstep(-0.04, -0.02, p.z - (p.y + 0.18) * 0.035);
    dipped *= smoothstep(-0.94, -0.91, p.y);
    for (int i = 0; i < 5; ++i) {
      vec3 d = (p - tips[i]) * vec3(1.0, 1.0, 0.66);
      dipped = max(dipped, 1.0 - smoothstep(0.305, 0.32, length(d)));
    }
    return dipped;
  }
`;

const detail = /* glsl */ `
  vec3 p = glovePosition;
  vec3 n = normalize(gloveNormal);
  vec3 weights = pow(abs(n), vec3(5.0));
  weights /= dot(weights, vec3(1.0));
  float coated = coating(p);
  float cuff = 1.0 - smoothstep(-1.03, -0.81, p.y);
  vec2 wrist = (p.xz - vec2(0.055, -0.035)) * vec2(1.0, 1.4);
  float rib = cos(24.0 * atan(wrist.y, wrist.x));
  float hem = 1.0 - smoothstep(-1.60, -1.58, p.y);

  // Follow the splay of the fingers, with longer stitches on the elastic cuff.
  vec3 weave = p;
  weave.x /= 1.0 + 0.22 * max(0.0, p.y - 0.2);
  weave.y += 0.38 * max(0.0, -p.y - 0.86);
  weave *= density * vec3(2.35, 3.1, 2.35);
  vec4 side = surfaceAt(weave.zy, coated);
  vec4 top = surfaceAt(weave.xz, coated);
  vec4 face = surfaceAt(weave.xy, coated);
  vec4 texel = weights.x * side + weights.y * top + weights.z * face;
  vec3 slope = weights.x * vec3(0.0, side.g - 0.5, side.r - 0.5)
             + weights.y * vec3(top.r - 0.5, 0.0, top.g - 0.5)
             + weights.z * vec3(face.r - 0.5, face.g - 0.5, 0.0);

  float height = texel.b - 0.5;
  float grain = texel.a - 0.5;
  vec3 fabric = knitColor * (1.0 + 0.68 * height + 0.16 * grain);
  fabric *= 1.0 + cuff * (0.18 * rib - 0.10);
  fabric = mix(fabric, vec3(0.77, 0.82, 0.65) * (0.85 + height), hem);
  if (p.y < -1.39 && length(wrist) < 0.41) fabric *= 0.19;
  vec3 rubber = rubberColor * (1.0 + height + 0.45 * grain);
  // Subtle folds at the wrist and flex lines across the rubber palm.
  float band = p.y + .028*sin(11.*p.x) + .08*p.x;
  float gathers = sin(56.*band)*exp(-44.*(p.y+.86)*(p.y+.86));
  fabric *= 1. + .095*gathers;
  float crease = p.y - .19*p.x - .16*cos(3.*p.x);
  float palm = smoothstep(.23,.32,-p.z);
  rubber *= 1.0 - .23*palm*(exp(-550.*crease*crease) + exp(-800.*(crease+.31)*(crease+.31)));
  slope.y += .07*gathers;
  diffuseColor.rgb = mix(fabric, rubber, coated);
  roughnessFactor = mix(0.88, 0.65 + 0.16 * grain, coated);
  normal = normalize(normalMatrix * (n + slope * mix(1.10, 0.85, coated)));
`;

export function gloveMaterial(scale, fingers) {
  const yarn = surfaceTile(true);
  const grip = surfaceTile(false);
  const material = new MeshStandardMaterial();
  // Keep individual stitches legible in smaller drawing buffers.
  const density = { value: 1 };
  material.onBeforeRender = renderer => {
    density.value = Math.min(1, Math.max(0.66, renderer.domElement.height / 400));
  };
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      density,
      gloveScale: { value: scale },
      tips: { value: fingers.map(points => new Vector3().fromArray(points[2])) },
      knitColor: { value: new Color(0x9fd927) },
      rubberColor: { value: new Color(0x272c2e) },
      yarn: { value: yarn },
      grip: { value: grip },
    });
    shader.vertexShader = coordinates + 'uniform float gloveScale;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
        glovePosition = position * gloveScale;
        gloveNormal = normalize(normal);`,
    );
    shader.fragmentShader = coordinates + surfaces + shader.fragmentShader.replace('#include <normal_fragment_maps>', detail);
  };
  material.addEventListener('dispose', () => {
    yarn.dispose();
    grip.dispose();
  });
  return material;
}
