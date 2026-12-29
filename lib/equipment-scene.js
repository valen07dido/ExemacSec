import * as gear from './category-equipment';
import { AmbientLight, DirectionalLight, HemisphereLight, OrthographicCamera, PMREMGenerator, Scene, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildGlove } from './glove-scene';
import { helmet, glasses } from './safety-equipment';
import { apron } from './leather-apron';

const poses = {
  ...Object.fromEntries(Object.entries(gear).map(([kind, build]) => [kind, {
    build, width: 2.2, height: 2.2, pitch: .22, yaw: kind === 'boot' ? -.91 : -.42, roll: -.09,
  }])),
  glove: { build: buildGlove, width: 1.72, height: 2.12, pitch: 0.14, yaw: -0.46, roll: -0.21 },
  helmet: { build: helmet, width: 2.21, height: 1.66, pitch: 0.35, yaw: -0.68, roll: -0.1 },
  glasses: { build: glasses, width: 2.83, height: 1.97, pitch: 0.39, yaw: -0.42, roll: -0.13 },
  apron: { build: apron, width: 1.39, height: 2.11, pitch: 0.1, yaw: -0.38, roll: -0.095 },
};

function disposeModel(model) {
  const resources = new Set();
  model.traverse(({ geometry, material }) => {
    if (!geometry) return;
    resources.add(geometry);
    resources.add(material);
    if (material.map) resources.add(material.map);
  });
  resources.forEach(resource => resource.dispose());
}

export function mountEquipment(canvas, kind) {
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

  const pose = poses[kind];
  let reflection;
  if (!['glove','apron'].includes(kind)) {
    const room = new RoomEnvironment();
    const pmrem = new PMREMGenerator(renderer);
    reflection = pmrem.fromScene(room, 0, 0.1, 100, { size: 128 });
    scene.environment = reflection.texture;
    scene.environmentIntensity = 0.56;
    room.dispose();
    pmrem.dispose();
  }
  const model = pose.build();
  scene.add(model);
  return {
    resize(width, height) {
      const radius = Math.max(pose.height, pose.width);
      const vertical = radius * Math.max(1, height / width);
      const horizontal = vertical * width / height;
      camera.left = -horizontal;
      camera.right = horizontal;
      camera.top = vertical;
      camera.bottom = -vertical;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
      renderer.setSize(width, height, false);
    },
    draw(angle, tilt) {
      model.rotation.set(pose.pitch + tilt, pose.yaw + angle, pose.roll, 'XYZ');
      renderer.render(scene, camera);
    },
    dispose() {
      disposeModel(model);
      reflection?.dispose();
      renderer.dispose();
    },
  };
}
