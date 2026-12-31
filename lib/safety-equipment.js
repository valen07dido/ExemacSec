import { Group } from 'three';
import { box, finish, panel, pipe, sample, stud } from './equipment-geometry.js';

const { PI, cos, sin, abs, max, pow } = Math;
const tau = PI * 2;
const loop = point => sample(72, point).slice(0, -1);

export function helmet() {
  const group = new Group();
  const resin = finish(0xf9650c, .36, 0, 'plastic');
  const rim = finish(0xd84208, .39, 0, 'plastic');
  const webbing = finish(0x272b32, .78, 0, 'rubber');
  const reflective = finish(0xdadfdf, .38, .32, 'tape');
  const vent = finish(0x3e1c11);
  const base = -0.55;

  // Form three raised ribs along the crown, fading smoothly into the lower shell.
  function dome(u, v, outset = 0) {
    const t = tau * u;
    const slope = v * PI / 2;
    const x = 1.28 * sin(t) * cos(slope);
    const raised = (width, d) => 1 / (1 + pow(d / width, 6));
    const ridge = (0.115 * raised(0.245, x) + 0.085 * raised(0.084, abs(x) - 0.61)) * sin(slope) ** 2;
    const radius = 1 + (outset + ridge) * 0.7;
    return [x * radius, base + 1.56 * sin(slope) + ridge + outset, 1.55 * cos(t) * cos(slope) * radius - 0.14];
  }
  panel(group, resin, 144, 48, dome);
  function brim(u, v) {
    const angle = tau * u;
    const bill = pow(max(0, cos(angle)), 3);
    return [(1.25 + v * (0.138 + bill * 0.27)) * sin(angle),
      base + 0.006 - v * (0.045 + bill * 0.17) - v * v * 0.026,
      (1.53 + v * (0.12 + bill * 0.44)) * cos(angle) - 0.14];
  }
  panel(group, resin, 96, 6, brim);
  pipe(group, rim, loop(u => brim(u, 1)), 0.04, true);
  pipe(group, resin, loop(u => dome(u, 0.021, 0.009)), 0.047, true);
  panel(group, webbing, 80, 2, (u, v) => [1.085 * sin(tau * u), -0.86 + v * 0.34, 1.34 * cos(tau * u) - 0.12]);
  for (const side of [-1, 1]) {
    // Suspension straps curve from the sweatband to the central crown pad.
    for (const angle of [.7, 1.57, 2.44]) {
      const az = side * angle;
      panel(group, webbing, 6, 22, (u,v)=>{
        const a = 1.45*v, r = cos(a), w = (u-.5)*.215;
        return [1.07*r*sin(az)+w*cos(az), -.64+1.42*sin(a), 1.33*r*cos(az)-.12-w*sin(az)];
      });
      box(group,webbing,[1.09*sin(az),-.67,1.34*cos(az)-.12],[.245,.22,.106],.036).rotation.y=az;
    }
    // Short reflective panels, side vents and accessory slots.
    for (const start of [0.075, 0.31]) {
      panel(group, reflective, 28, 5, (u, v) => dome(side * (start + 0.124 * u + 0.008 * v), 0.07 + 0.057 * v, 0.009));
    }
    for (let i = 0; i < 5; i++) {
      const angle = 0.178 + 0.035 * i;
      pipe(group, vent, sample(6, t => dome(side * (angle + 0.022 * t), 0.315 + 0.03 * t, 0.002)), 0.029);
    }
    box(group, rim, [side * 1.29, -0.41, -0.11], [0.11, 0.28, 0.56]);
    box(group, webbing, [side * 1.31, -0.27, -0.11], [0.066, 0.022, 0.44]);
    box(group, resin, [side * 1.335, -0.42, -0.11], [0.06, 0.18, 0.45]);
  }
  stud(group, webbing, [0,.78,-.12],[.36,.05,.36]);
  // A padded front sweatband bridges the liner and peak.
  panel(group, vent, 52, 5, (u,v)=>{
    const t = (u-.5)*2.6;
    return [1.048*sin(t),-.84+.292*v,1.29*cos(t)-.12];
  });
  box(group, webbing, [0, -0.8, -1.51], [0.77, 0.31, 0.17], 0.07);
  stud(group, webbing, [0, -0.81, -1.63], [0.23, 0.23, 0.11]);
  stud(group, rim, [0, -0.81, -1.72], [0.15, 0.15, 0.036]);
  return group;
}

export function glasses() {
  const group = new Group();
  const frame = finish(0x242933, .39, 0, 'plastic');
  const grip = finish(0x1a2029, .68, 0, 'rubber');
  const orange = finish(0xff691c, 0.31);
  const titanium = finish(0xe5e6e8, 0.22, 0.7);
  const mirror = finish(0x397a9e, 0.135, .82);
  mirror.envMapIntensity = 1.5;
  const edge = finish(0x244764, 0.26, 0.4);

  for (const side of [-1, 1]) {
    // A continuous wrap at the temple with a cutout for the nose bridge.
    function lens(u, v) {
      const angle = 0.048 + 1.175 * u + 0.106 * (1 - v) ** 2 * (1 - u);
      const top = 0.45 + 0.095 * sin(u * PI) - 0.1 * u;
      const bottom = -0.48 + 0.44 * (1 - u) ** 6 + 0.37 * u ** 4;
      const bow = 0.12 * sin(PI * v);
      return [side * (1.78 + bow) * sin(angle), bottom + (top - bottom) * v, (1.61 + bow) * cos(angle) - 0.17];
    }
    panel(group, mirror, 54, 20, lens);
    pipe(group, edge, sample(36, t => lens(t, 0)), 0.025);
    pipe(group, frame, sample(36, t => lens(t, 1)), 0.083);
    pipe(group, frame, sample(12, t => lens(1, t)), 0.047);
    pipe(group, grip, sample(12, t => lens(0, t)), 0.051);
    pipe(group, orange, sample(20, t => {
      const [x, y, z] = lens(0.46 + 0.54 * t, 1);
      return [x + side * 0.047, y + 0.057, z + 0.029];
    }), 0.026);
    stud(group, grip, [side * 0.255, -0.14, 1.28], [0.074, 0.23, 0.135]).rotation.z = side * 0.38;
    const temple = [[1.66, 0.325, 0.43], [1.778, 0.31, 0.13], [1.79, 0.29, -0.45],
      [1.72, 0.27, -1.21], [1.62, 0.16, -1.73], [1.47, -0.12, -2.08]];
    const path = temple.map(([x, y, z]) => [side * x, y, z]);
    const arm = pipe(group, frame, path, 0.081);
    arm.scale.y = 1.58;
    arm.position.y = -0.185;
    pipe(group, orange, path.slice(0, 5).map(([x, y, z]) => [x + side * 0.065, y, z]), 0.046);
    pipe(group, grip, path.slice(3).map(([x, y, z]) => [x, y * 1.58 - 0.185, z]), 0.091);
    stud(group, grip, [side * 1.47, -0.375, -2.08], [0.09, 0.125, 0.1]);
    box(group, frame, [side * 1.705, 0.325, 0.366], [0.21, 0.32, 0.38], 0.065).rotation.y = -side * 0.29;
    for(let i=0; i<5; i++) {
      box(group,grip,[side*(1.77-i*.026),.226-i*.031,-1.05-i*.118],[.145,.226,.044],.018).rotation.x=-.31;
    }
    stud(group, titanium, [side * 1.816, 0.326, 0.364], [0.025, 0.058, 0.058]);
  }
  box(group, frame, [0, 0.395, 1.45], [0.46, 0.185, 0.17], 0.067);
  pipe(group, grip, [[-0.29, -0.05, 1.42], [0, 0.18, 1.54], [0.29, -0.05, 1.42]], 0.063);
  return group;
}
