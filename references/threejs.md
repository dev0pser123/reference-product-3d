# Browser Rendering and QA

## Register a Photograph on the Mesh

Use [the projection module](../assets/reference-projection.mjs) with a project that already has Three.js. It works with stock opaque materials on a rigid product. Give the product its own material instances so applying or removing projection affects only that product. Alpha-masked and white-background photographs are both supported. Prefer alpha if highlights or white details touch the background.

The shader reads encoded photograph RGB after the renderer's output color conversion. For this module use a texture with `THREE.NoColorSpace` and the renderer's normal sRGB output. The texture must be decoded and ready before projecting. The camera, textures, material instances and output lifecycle belong to the caller.

Example for a rear photograph whose visible part spans local X −0.6 to +0.6 and Y −1 to +1. Image right maps to local negative X. UV origin is bottom left with the normal Three.js texture upload.

```js
import * as THREE from 'three';
import { attachReferenceProjection } from './reference-projection.mjs';

const photograph = await new THREE.TextureLoader().loadAsync(sourceUrl);
photograph.colorSpace = THREE.NoColorSpace;
renderer.initTexture(photograph);

const projection = attachReferenceProjection({
  root: product,
  materials: [bodyMaterial, insetMaterial],
  views: [{
    texture: photograph,
    u: new THREE.Vector4(-1 / 1.2, 0, 0, 0.5),
    v: new THREE.Vector4(0, 1 / 2, 0, 0.5),
    direction: new THREE.Vector3(0, 0, -1),
    opacity: 0.73,
    whiteKey: true,
    surfaceFade: [0.45, 0.94], // Optional cosines, grazing to face-on.
  }],
});

// Use this order after changing the product pose or camera.
projection.update(camera);
renderer.render(scene, camera);

// For comparison or a different finish, render again after changing this.
projection.setStrength(0); // Restore with 1. This multiplies all view opacities.
renderer.render(scene, camera);

// When removing the effect, the caller also disposes the owned texture.
projection.detach();
photograph.dispose();
```

For a full reference image of width `W` and height `H`, use the measured image coordinate for the product origin as the offset. If an X-moving landmark corresponds to `k` image pixels per world unit, set the X term of `u` to `±k/W` and its W term to `centerPixelX/W`. Set the Y term of `v` to `±k/H` and its W term to `1 − centerPixelY/H`. A side image maps Z into `u`. Fit the sign using a known asymmetry rather than guessing a mirror.

Use `fadeFrom` and `fullAt` as cosines of the fade angles, with `fadeFrom < fullAt`. Profile shots often need a narrower angle band than a broad face. If projections overlap, look for a visible switch between views and reduce overlap. A texture should remain attached to its own mesh when the viewer turns. If fine marks vanish when projection fades, put them on the model with a decal or separate geometry.

There are two independent fades. `fadeFrom` and `fullAt` follow the camera with respect to the whole rigid group. Optional `surfaceFade: [start, full]` follows the geometric normal of **each visible triangle** in root space with respect to the photograph direction. This keeps a broad face from painting its sidewalls. Omit it for the original behavior. A coarse curved surface may show bands. Improve tessellation or use a dedicated material mask. This filter has no knowledge of the photo's occluders. Exclude unrelated panels, and give any articulated part its own projection root. Use positive, uniform scale on the root when matching angles.

`setStrength(t)` accepts a finite number and clamps to [0,1]. It only changes a uniform. Schedule a redraw when comparing with the bare model or transitioning to a color that conflicts with the original photo. The hook expects WebGLRenderer stock shader chunks with the final sRGB output. Baking an export, postprocessing a linear buffer, using WebGPU, or shadowed photographic detail may call for UV maps and a native material instead.

## Light the Finish

- Start with a low-contrast environment and two broad, off-axis strips. In Three.js a small PMREM built from a scene with emissive cards gives dark metal and glass shapes something to reflect. A directional or ambient light alone may leave a polished part looking flat.
- Inspect the body and trim with the reference image disabled. Adjust roughness and coat separately. Bring photography back with room for the physical material to show through.
- For a controllable sweeping highlight on a flat panel, reflect the view ray around the world-space surface normal. Intersect it with a finite, tilted softbox plane. Smoothly attenuate toward the light's edges, exclude surfaces facing away and keep the result low enough to preserve engraving and material color. For a perspective view calculate the view ray from each point to the camera. Use this extra pass only if lighting alone cannot achieve the desired width or path.

- Keep grain in object or UV space and the studio in world space. Compute reflections with the world normal after the appropriate inverse transpose. Use a constant eye direction for orthographic views. Pair the broad key with a narrow edge strip, then test in neutral light before adding a colored rim. Check the mark, body and optical surfaces separately.
- For color variants, recolor only the affected materials. Interpolate linear colors with `1 - Math.exp(-rate * dtSeconds)`, snap to the target inside an epsilon and redraw the final frame. Use a fixed test pose for all variants.

## Moving Products

- Give the lid or moving assembly its own group. Drive its angle, camera, contact shadow, [live display](screen-quad.md) and input state from one pose. A CSS transition running separately from the hinge can lag a frame. Fit the camera to the projected union of fixed and moving bounds through travel, including at a narrow aspect ratio. Keep deliberate framing changes smooth.
- Separate a tap from a drag by displacement in CSS pixels. Capture the active pointer, cancel cleanly on lost capture and prevent release after a drag from opening the product. Preserve page scrolling where practical. Animate from the current pose on reversal. For rotations use the shortest sensible arc within real joint travel.
- For a static product request no more frames after settling. Redraw for resize, camera changes, controls, decoded textures or context restoration. Pause out of view. Release listeners, GPU resources and animation handles on teardown. Lazy-load large viewers when helpful. Match any loading poster to the initial rendered pose.
- Transfer focus into the display only once usable. Provide a keyboard path and a way back. A fallback can show the same demo directly if WebGL is unavailable. Test that the viewer can fail without blocking the rest of the page.

## Build and Verify

- For an offline HTML deliverable, bundle the pinned local renderer, shaders and licensed assets into the artifact. Open the built HTML as a file with browser network access disabled. Keep origin-dependent resources inline or embedded.
- Capture rear, front, profile and three-quarter views when those views exist. Include at least one angled pose where projection has faded out, and one pose where the highlight traverses the product. Confirm that small parts still follow the model and look for texture seams while transitioning.
- Catch GLSL errors via the browser console. Check a distinctive bright or colored point against a nearby base surface in a captured reference-aligned frame. If the result is uniformly dark, verify the decoded texture, the sampler's `{ value: texture }` uniform shape, and UVs before changing the lighting.
- Verify that the canvas fits the visible desktop viewport and the narrow layout. A stage spanning fractional grid rows can grow past the viewport when the grid has no definite height. Use its measured canvas rectangle to frame the model, update the projection on resize and cap device pixel ratio.
- Exercise the distributed controls. Check the starting orientation, paused final poses, a reset from a freely rotated pose and input during a turn. In reduced motion, check the same final pose without the animated path.
- Take a contact sheet at the initial pose, an oblique drag, early/middle/late motion, the settled display and the return. When possible sample by animation progress. Compare the same body region away from controls and focus rings. Pixel changes can detect no-op input but require visual review for quality. Inspect small-screen clipping, projected text, occlusion and keyboard focus.
- To smoke-test the projection hook against the project's Three.js build, run `import { checkProjection } from './scripts/check-projection.mjs'` then `console.table(checkProjection())` in a temporary browser entry with module resolution for `three`. Keep `scripts/` adjacent to `assets/`. It renders a synthetic box in an isolated WebGL context, checks side masking, view fade, strength and restoration, and throws on mismatch. The current helpers were tested with Three.js r180.
