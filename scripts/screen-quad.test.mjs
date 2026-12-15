import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectScreen } from '../assets/screen-quad.mjs';

const point = (x, y, z = 0) => ({ x, y, z });
const translate = (x, y, z) => ({
  elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
});

function fixture() {
  const panel = {
    parent: { x: 0 }, z: -4,
    updateWorldMatrix(parents) {
      assert.equal(parents, true);
      this.matrixWorld = translate(this.parent.x, 0, this.z);
    },
  };
  const camera = {
    x: 0, near: 0.1, far: 20,
    updateWorldMatrix(parents) {
      assert.equal(parents, true);
      this.matrixWorldInverse = translate(-this.x, 0, 0);
    },
    projectionMatrix: { elements: [
      0.5, 0, 0, 0, 0, 1, 0, 0, 0, 0, -0.1, 0, 0, 0, -1, 1,
    ] },
  };
  return {
    panel, camera, corners: [point(-1, .5), point(1, .5), point(1, -.5), point(-1, -.5)],
    viewport: { width: 800, height: 400, left: 23, top: 11 },
    layout: { width: 1200, height: 600 },
  };
}

// Evaluate the browser's CSS transform on a layout point, including its divide.
function check(css, x, y, expectedX, expectedY) {
  assert.match(css, /^matrix3d\(.+\)$/);
  const m = css.slice(9, -1).split(',').map(Number);
  assert.equal(m.length, 16);
  const w = m[3] * x + m[7] * y + m[15];
  assert.ok(w > 0);
  const px = (m[0] * x + m[4] * y + m[12]) / w;
  const py = (m[1] * x + m[5] * y + m[13]) / w;
  assert.ok(Math.hypot(px - expectedX, py - expectedY) < 1e-7);
}

test('orthographic panel, moving ancestors, CSS offset and independent resize', () => {
  const s = fixture();
  check(projectScreen(s), 0, 0, 223, 111);
  check(projectScreen(s), 1200, 600, 623, 311);
  s.panel.parent.x = 1;
  s.camera.x = .5;
  check(projectScreen(s), 0, 0, 323, 111);
  s.viewport.width = 400;
  s.layout.height = 1200;
  check(projectScreen(s), 1200, 1200, 373, 311);
});

test('tilted plane in perspective, corners and interior follow the same projection', () => {
  const s = fixture();
  const a = .55, b = -.33;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  s.panel.updateWorldMatrix = function () {
    this.matrixWorld = { elements: [
      ca, 0, -sa, 0, sa * sb, cb, ca * sb, 0, sa * cb, -sb, ca * cb, 0, .35, -.2, -4, 1,
    ] };
  };
  s.camera.projectionMatrix.elements = [
    1, 0, 0, 0, 0, 2, 0, 0, 0, 0, -1.01, -1, 0, 0, -.2, 0,
  ];
  const css = projectScreen(s);
  for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1], [.5, .5], [.17, .81]]) {
    const x = 2 * u - 1, y = .5 - v;
    const depth = 4 + x * sa - y * ca * sb;
    check(css, u * 1200, v * 600,
      423 + 400 * (.35 + x * ca + y * sa * sb) / depth,
      211 - 400 * (-.2 + y * cb) / depth);
  }
});

test('back-facing, concave, self-intersecting and edge-on screens are hidden', () => {
  const s = fixture();
  const [a, b, c, d] = s.corners;
  for (const corners of [[b, a, d, c], [a, b, point(-.8, .4), d], [a, c, b, d],
    [a, b, b, a], s.corners.map(p => point(p.x, p.y * 1e-7))]) {
    assert.equal(projectScreen({ ...s, corners }), null);
  }
});

test('clip planes, hidden ancestors, offscreen and partial visibility', () => {
  const s = fixture();
  for (const z of [1, 0, -.05, -30]) {
    s.panel.z = z;
    assert.equal(projectScreen(s), null);
  }
  s.panel.z = -4;
  s.corners[0].z = 3.95;
  assert.equal(projectScreen(s), null);
  s.corners[0].z = 0;
  s.panel.parent.visible = false;
  assert.equal(projectScreen(s), null);
  s.panel.parent.visible = true;
  s.panel.parent.x = 4;
  assert.equal(projectScreen(s), null);
  s.panel.parent.x = 2;
  check(projectScreen(s), 0, 0, 623, 111);
  s.panel.parent.x = 0;
  s.corners = [point(2.4, 1.8), point(3.4, 1.3), point(2.4, .8), point(1.4, 1.3)];
  assert.equal(projectScreen(s), null);
});

test('zero layout during resize or invalid numeric input cannot emit invalid CSS', () => {
  const s = fixture();
  s.viewport.width = 0;
  assert.equal(projectScreen(s), null);
  s.viewport.width = 800;
  s.layout.height = Infinity;
  assert.equal(projectScreen(s), null);
  s.layout.height = 600;
  s.corners[1].x = NaN;
  assert.equal(projectScreen(s), null);
  assert.throws(() => projectScreen({ ...s, corners: [] }), RangeError);
});
