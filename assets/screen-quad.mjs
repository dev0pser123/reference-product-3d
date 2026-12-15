// Column-major Three.js matrices. The world and view transforms are affine.
function apply({ x, y, z }, { elements: m }) {
  return {
    x: m[0] * x + m[4] * y + m[8]  * z + m[12],
    y: m[1] * x + m[5] * y + m[9]  * z + m[13],
    z: m[2] * x + m[6] * y + m[10] * z + m[14],
    w: m[3] * x + m[7] * y + m[11] * z + m[15],
  };
}

/**
 * Map a fixed HTML border box to a planar Three.js screen. Corners are panel-local
 * {x,y,z} in TL, TR, BR, BL order as seen from the active face. Use CSS pixels.
 * Returns a CSS transform (origin 0 0) or null to hide the screen this frame.
 */
export function projectScreen({ panel, camera, corners, viewport, layout }) {
  if (corners.length !== 4) throw new RangeError('Expected TL, TR, BR, BL');
  const { width, height, left = 0, top = 0 } = viewport;
  const { width: w, height: h } = layout;
  if (![width, height, w, h].every(v => Number.isFinite(v) && v > 0)) return null;
  for (let node = panel; node; node = node.parent) if (node.visible === false) return null;
  panel.updateWorldMatrix(true, false);
  camera.updateWorldMatrix(true, false);

  const quad = [];
  for (const corner of corners) {
    const view = apply(apply(corner, panel.matrixWorld), camera.matrixWorldInverse);
    // Reject the whole overlay if the depth clip would cut through the display.
    if (-view.z < camera.near || -view.z > camera.far) return null;
    const clip = apply(view, camera.projectionMatrix);
    if (!(clip.w > 0)) return null;
    const x = (1 + clip.x / clip.w) * width / 2;
    const y = (1 - clip.y / clip.w) * height / 2;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    quad.push({ x, y });
  }
  if (quad.every(p => p.x <= 0) || quad.every(p => p.x >= width) ||
      quad.every(p => p.y <= 0) || quad.every(p => p.y >= height)) return null;

  // Clockwise on the CSS surface. Reject reversed, concave or edge-on quads.
  for (let i = 0; i < 4; i++) {
    const a = quad[i], b = quad[(i + 1) % 4], c = quad[(i + 2) % 4];
    const dx = b.x - a.x, dy = b.y - a.y;
    const cross = (x, y) => dx * (y - a.y) - dy * (x - a.x);
    if (cross(c.x, c.y) <= 0.1 * Math.hypot(dx, dy)) return null;
    // Entire viewport outside this edge, even if the bounding boxes overlap.
    if (cross(dy < 0 ? width : 0, dx > 0 ? height : 0) <= 0) return null;
  }

  // Solve the unit-square homography, then scale its first two columns from
  // layout pixels. Include the CSS offset before applying the perspective terms.
  const [a, b, c, d] = quad.map(p => ({ x: p.x + left, y: p.y + top }));
  const ux = b.x - c.x, uy = b.y - c.y, vx = d.x - c.x, vy = d.y - c.y;
  const sx = a.x - b.x + c.x - d.x, sy = a.y - b.y + c.y - d.y;
  const det = ux * vy - uy * vx;
  const g = (sx * vy - sy * vx) / det, k = (ux * sy - uy * sx) / det;
  const matrix = [
    (b.x - a.x + g * b.x) / w, (b.y - a.y + g * b.y) / w, 0, g / w,
    (d.x - a.x + k * d.x) / h, (d.y - a.y + k * d.y) / h, 0, k / h,
    0, 0, 1, 0,
    a.x, a.y, 0, 1,
  ];
  return matrix.every(Number.isFinite) ? 'matrix3d(' + matrix.join(',') + ')' : null;
}
