# A live screen on a moving panel

Use [projectScreen](../assets/screen-quad.mjs) when real HTML must stay attached to a flat display as the camera or hinge moves. A rendered texture suffices for passive content. One transform cannot wrap a curved or folding display. Split a hinged surface into planes if needed.

Store four **active display** corners in the local coordinates of the moving panel, clockwise from top left when seen from its readable side. Use the rectangular bounds before rounding or cutting the notch. Keep their order through every pose, including when the lid faces away.

Place the canvas and screen in a shared, clipped, positioned stage. Give the HTML box absolute positioning at `left:0; top:0`, `transform-origin:0 0`, and stable border-box dimensions in CSS pixels. Avoid perspective or transform transitions on its wrapper. Project the whole box so layout and scroll stay stable. Measure the untransformed stage and box on resize. The canvas drawing buffer size includes device pixel ratio and is unsuitable here.

```js
import { projectScreen } from './screen-quad.mjs';

const layout = { width: 1200, height: 750 }; // Match the HTML border box.
const corners = [[-1, .625], [1, .625], [1, -.625], [-1, -.625]]
  .map(([x, y]) => new THREE.Vector3(x, y, 0)); // Example local plane.

function draw(viewport, settledOpen, screenElement) {
  // Apply the pose and update camera projection first.
  const css = projectScreen({ panel: lid, camera, corners, viewport, layout });
  screenElement.inert = !css || !settledOpen;
  screenElement.style.visibility = css ? 'visible' : 'hidden';
  screenElement.style.transform = css ?? 'none';
  aperture.visible = Boolean(css);
  renderer.render(scene, camera);
}
```

`viewport` is the canvas content rectangle in stage CSS pixels, with `width`, `height` and optional `left`, `top` offsets. The helper updates object and camera world matrices. It returns `null` for a back face, collapsed projection, invisible ancestor, offscreen panel or depth crossing. Hide the DOM and restore opaque glass in the same frame. Run the same draw path at rest, on resize and when skipping motion. Return focus to the opener before hiding focused content.

Other meshes still need to occlude the HTML. One solution places the HTML **behind** a transparent WebGL canvas. Render an opaque panel with its trim, then a depth-tested mesh shaped like the active pixels, with depth writes disabled. Clear RGBA in the visible aperture using custom blending with zero source and destination factors. Keep the notch closer to the camera. Route pointer events through the canvas when open and keep controls inside the visible aperture. If an opaque canvas requires HTML above, explicitly clip the display and mask occluders.

At a halfway pose and after a narrow resize, compare all four corners and an interior landmark to the mesh. Check for mirrored text near edge-on, a one-frame jump at rest, clipped controls and clicks leaking through the closed lid.
