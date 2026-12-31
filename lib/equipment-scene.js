import { applyFinishes } from './equipment-materials';
import * as gear from './category-equipment';
import { NeutralToneMapping, PCFShadowMap, DirectionalLight, HemisphereLight, OrthographicCamera, Scene, WebGLRenderer } from 'three';
import { studioReflection } from './equipment-studio';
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
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new Scene();
  const camera = new OrthographicCamera(-2, 2, 2, -2, 0.1, 30);
  camera.position.set(0, 0, 8);
  const key = new DirectionalLight(0xfff5ec, 1.85);
  key.position.set(-4, 5.4, 4.2);
  const rim = new DirectionalLight(0xcbe0ff, 1.65);
  rim.position.set(4, 2, -3.5);
  scene.add(new HemisphereLight(0xe2edff, 0x988d83, .57), key, rim);

  const pose = poses[kind];
  let reflection;
  if (kind !== 'glove') {
    reflection = studioReflection(renderer);
    scene.environment = reflection.texture;
    scene.environmentIntensity = .87;
  }
  const model = pose.build();
  const tile = applyFinishes(model);
  if (tile) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    key.castShadow = true;
    const shadow = key.shadow;
    Object.assign(shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 4, far: 12 });
    shadow.camera.updateProjectionMatrix();
    shadow.bias = -.00045;
    shadow.normalBias = .012;
    shadow.radius = 2;
    model.traverse(mesh => {
      if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = true;
    });
  } else {
    // The knitted glove uses its own shader and has no separate parts.
    scene.add(new HemisphereLight(0xf7fbff, 0xb5ab94, .92));
  }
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
      tile?.dispose();
      key.shadow.dispose();
      reflection?.dispose();
      renderer.dispose();
    },
  };
}
