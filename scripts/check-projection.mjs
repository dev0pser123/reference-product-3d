// Run in a browser with the target project's Three.js module resolution.
import * as THREE from 'three';
import { attachReferenceProjection } from '../assets/reference-projection.mjs';

export function checkProjection() {
  const renderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.setSize(96, 96, false);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 20);
  const parent = new THREE.Group();
  parent.position.set(1.25, .22, -.5);
  parent.rotation.y = .18;
  const root = new THREE.Group();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshBasicMaterial({ color: 0x606060, toneMapped: false });
  root.add(new THREE.Mesh(box, material));
  parent.add(root);
  scene.add(parent);
  const photo = new THREE.DataTexture(new Uint8Array([234, 48, 36, 255]), 1, 1);
  photo.needsUpdate = true;
  const view = {
    texture: photo, direction: new THREE.Vector3(0, 0, 1),
    u: new THREE.Vector4(.75, 0, 0, .5), v: new THREE.Vector4(0, .75, 0, .5),
    opacity: 1, fadeFrom: .8, fullAt: .9,
  };
  let fx;
  function sample(angle, x = 48) {
    const a = THREE.MathUtils.degToRad(angle);
    camera.position.copy(root.localToWorld(new THREE.Vector3(Math.sin(a) * 5, 0, Math.cos(a) * 5)));
    camera.lookAt(root.getWorldPosition(new THREE.Vector3()));
    fx?.update(camera);
    renderer.render(scene, camera);
    const gl = renderer.getContext();
    const pixel = new Uint8Array(4);
    gl.readPixels(x, 48, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    return Array.from(pixel);
  }
  const red = [234, 48, 36, 255], grey = [96, 96, 96, 255];
  const results = {};
  function expect(name, actual, expected) {
    if (actual.some((v, i) => Math.abs(v - expected[i]) > 1)) {
      throw new Error(name + ' expected ' + expected + ', got ' + actual);
    }
    results[name] = actual;
  }
  try {
    fx = attachReferenceProjection({ root, materials: [material], views: [view] });
    expect('legacy side', sample(21, 68), red);
    fx.detach();
    fx = attachReferenceProjection({
      root, materials: [material], views: [{ ...view, surfaceFade: [.4, .94] }],
    });
    expect('front', sample(21), red);
    expect('masked side', sample(21, 68), grey);
    expect('camera fade', sample(45), grey);
    fx.setStrength(.5);
    expect('half', sample(0), [165, 72, 66, 255]);
    fx.setStrength(0);
    expect('bare', sample(0), grey);
    fx.setStrength(1);
    expect('restored', sample(0), red);
    fx.detach();
    fx = null;
    expect('detached', sample(0), grey);
    return results;
  } finally {
    fx?.detach();
    photo.dispose();
    box.dispose();
    material.dispose();
    renderer.dispose();
  }
}
