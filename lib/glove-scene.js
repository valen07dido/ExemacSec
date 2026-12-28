import { AmbientLight, DirectionalLight, HemisphereLight, OrthographicCamera, Scene, WebGLRenderer } from 'three';
import { gloveMaterial } from './glove-material';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

const clamp = (value) => Math.max(0, Math.min(1, value));
function smoothUnion(a, b, radius) {
  const blend = Math.max(radius - Math.abs(a - b), 0) / radius;
  return Math.min(a, b) - blend * blend * radius * 0.25;
}

function segment([ax, ay, az, startRadius], [bx, by, bz, endRadius]) {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = (bz - az) * 1.16;
  const length = dx * dx + dy * dy + dz * dz;
  return { ax, ay, az, dx, dy, dz, length, startRadius, taper: endRadius - startRadius };
}

const fingers = [
  [[-0.51, -0.38, 0.06, 0.27], [-0.91, -0.03, -0.02, 0.22], [-1.26, 0.33, -0.18, 0.165]],
  [[-0.49, 0.34, 0.04, 0.225], [-0.65, 0.99, 0.07, 0.185], [-0.72, 1.49, -0.17, 0.142]],
  [[-0.11, 0.44, 0.08, 0.222], [-0.15, 1.15, 0.12, 0.188], [-0.15, 1.76, -0.10, 0.149]],
  [[0.27, 0.41, 0.07, 0.208], [0.37, 1.01, 0.09, 0.172], [0.42, 1.54, -0.16, 0.134]],
  [[0.58, 0.28, 0.035, 0.18], [0.77, 0.80, 0.02, 0.147], [0.88, 1.17, -0.19, 0.117]],
];
const segments = fingers.flatMap(points => [segment(points[0], points[1]), segment(points[1], points[2])]);

function ellipsoid(x, y, z, rx, ry, rz) {
  return (Math.sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2) - 1) * Math.min(rx, ry, rz);
}

function gloveSurface(x, y, z) {
  let surface = ellipsoid(x - 0.025, y + 0.18, z - 0.055, 0.72, 0.86, 0.40);
  surface = smoothUnion(surface, ellipsoid(x + 0.43, y + 0.39, z + 0.13, 0.33, 0.56, 0.33), 0.15);
  for (const { ax, ay, az, dx, dy, dz, length, startRadius, taper } of segments) {
    const px = x - ax;
    const py = y - ay;
    const pz = (z - az) * 1.16;
    const step = clamp((px * dx + py * dy + pz * dz) / length);
    const distance = Math.sqrt((px - dx * step) ** 2 + (py - dy * step) ** 2 + (pz - dz * step) ** 2);
    surface = smoothUnion(surface, distance - startRadius - taper * step, 0.062);
  }

  const wristX = x - 0.055;
  const wristZ = z + 0.035;
  const cuffRatio = clamp((-y - 0.72) / 0.9);
  const width = 0.47 + 0.07 * cuffRatio;
  const depth = 0.33 + 0.055 * cuffRatio;
  const rib = Math.cos(Math.atan2(wristZ / depth, wristX / width) * 24) * 0.011;
  const cuffWall = (Math.sqrt((wristX / width) ** 2 + (wristZ / depth) ** 2) - 1) * depth - rib;
  const cuff = Math.max(cuffWall, -y - 1.65, y + 0.65);
  const opening = Math.max((Math.sqrt((wristX / 0.40) ** 2 + (wristZ / 0.245) ** 2) - 1) * 0.245, y + 1.39);
  return Math.max(smoothUnion(surface, cuff, 0.16), -opening);
}

function buildGlove() {
  const size = 2.10;
  const material = gloveMaterial(size, fingers);
  const resolution = 68;
  const glove = new MarchingCubes(resolution, material, false, false, 42000);
  for (let z = 0; z < resolution; z++) {
    for (let y = 0; y < resolution; y++) {
      for (let x = 0; x < resolution; x++) {
        glove.field[x + resolution * (y + resolution * z)] = -gloveSurface(
          (x / resolution * 2 - 1) * size,
          (y / resolution * 2 - 1) * size,
          (z / resolution * 2 - 1) * size,
        );
      }
    }
  }
  glove.isolation = 0;
  glove.update();
  glove.scale.setScalar(size);
  return glove;
}

export function mountGlove(canvas) {
  const renderer = new WebGLRenderer({
    canvas, alpha: true, antialias: true, powerPreference: 'low-power',
  });
  const scene = new Scene();
  const camera = new OrthographicCamera(-2, 2, 2, -2, 0.1, 30);
  camera.position.set(0, 0, 8);
  const key = new DirectionalLight(0xf2f9ff, 2.4);
  key.position.set(-3.5, 3.8, 5);
  const rim = new DirectionalLight(0xd9ecff, 2.3);
  rim.position.set(4, 2, -3.5);
  scene.add(new HemisphereLight(0xe3eeff, 0x44513a, 1.35), new AmbientLight(0xffffff, 0.24), key, rim);

  const model = buildGlove();
  scene.add(model);

  return {
    resize(width, height) {
      const vertical = 2.18;
      const horizontal = vertical * width / height;
      camera.left = -horizontal;
      camera.right = horizontal;
      camera.top = vertical;
      camera.bottom = -vertical;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);
    },
    draw(angle) {
      model.rotation.set(0.14, angle, -0.21, 'ZYX');
      renderer.render(scene, camera);
    },
    dispose() {
      model.geometry.dispose();
      model.material.dispose();
      renderer.dispose();
    },
  };
}
