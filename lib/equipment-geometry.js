import {
  BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial,
  SphereGeometry, TubeGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const finish = (color, roughness = 0.5, metalness = 0, name = '') =>
  new MeshStandardMaterial({ name, color, roughness, metalness, side: DoubleSide });

export function part(group, shape, material, position = [0, 0, 0]) {
  const mesh = new Mesh(shape, material);
  mesh.position.set(...position);
  group.add(mesh);
  return mesh;
}

export function box(group, material, position, size, rounding = 0.025) {
  return part(group, new RoundedBoxGeometry(...size, 2, rounding), material, position);
}

export function stud(group, material, position, size) {
  const mesh = part(group, new SphereGeometry(1, 16, 10), material, position);
  mesh.scale.set(...size);
  return mesh;
}

export function pipe(group, material, points, radius, closed = false) {
  const path = new CatmullRomCurve3(points.map(p => new Vector3(...p)), closed);
  const segments = Math.max(radius > .1 ? 80 : 20, points.length * 2);
  const sides = radius > .1 ? 24 : 12;
  return part(group, new TubeGeometry(path, segments, radius, sides, closed), material);
}

export function sample(steps, point) {
  return Array.from({ length: steps + 1 }, (_, i) => point(i / steps));
}

// Share the very same surface function between the shell, its trim and its hardware.
export function panel(group, material, columns, rows, point) {
  const geometry = new BufferGeometry();
  const positions = [], uvs = [], indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const u = i / columns, v = j / rows;
      positions.push(...point(u, v));
      uvs.push(u, v);
      if (i === columns || j === rows) continue;
      const a = j * (columns + 1) + i, b = a + columns + 1;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return part(group, geometry, material);
}

// Pinch the thread into the leather at regular intervals along the seam.
// One indexed mesh per row of stitches keeps the draw count independent of length.
export function stitches(group, material, points, radius = .008) {
  const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p)));
  const count = Math.max(2, Math.round(curve.getLength() / .067));
  const sides = 5, steps = count * 4;
  const shape = new TubeGeometry(curve, steps, radius, sides);
  const positions = shape.getAttribute('position');
  const point = new Vector3();
  for (let i = 0; i <= steps; i += 4) {
    curve.getPointAt(i/steps, point);
    for (let j = 0; j <= sides; j++) {
      positions.setXYZ(i * (sides + 1) + j, point.x, point.y, point.z);
    }
  }
  return part(group, shape, material);
}
