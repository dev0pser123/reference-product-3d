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
  }],
});

// Use this order after changing the product pose or camera.
projection.update(camera);
renderer.render(scene, camera);

// When removing the effect, the caller also disposes the owned texture.
projection.detach();
photograph.dispose();
```

For a full reference image of width `W` and height `H`, use the measured image coordinate for the product origin as the offset. If an X-moving landmark corresponds to `k` image pixels per world unit, set the X term of `u` to `±k/W` and its W term to `centerPixelX/W`. Set the Y term of `v` to `±k/H` and its W term to `1 − centerPixelY/H`. A side image maps Z into `u`. Fit the sign using a known asymmetry rather than guessing a mirror.

Use `fadeFrom` and `fullAt` as cosines of the fade angles, with `fadeFrom < fullAt`. Profile shots often need a narrower angle band than a broad face. If projections overlap, look for a visible switch between views and reduce overlap. A texture should remain attached to its own mesh when the viewer turns. If fine marks vanish when projection fades, put them on the model with a decal or separate geometry.

## Light the Finish

- Start with a low-contrast environment and two broad, off-axis strips. In Three.js a small PMREM built from a scene with emissive cards gives dark metal and glass shapes something to reflect. A directional or ambient light alone may leave a polished part looking flat.
- Inspect the body and trim with the reference image disabled. Adjust roughness and coat separately. Bring photography back with room for the physical material to show through.
- For a controllable sweeping highlight on a flat panel, reflect the view ray around the world-space surface normal. Intersect it with a finite, tilted softbox plane. Smoothly attenuate toward the light's edges, exclude surfaces facing away and keep the result low enough to preserve engraving and material color. For a perspective view calculate the view ray from each point to the camera. Use this extra pass only if lighting alone cannot achieve the desired width or path.

## Build and Verify

- For an offline HTML deliverable, bundle the pinned local renderer, shaders and licensed assets into the artifact. Open the built HTML as a file with browser network access disabled. Keep origin-dependent resources inline or embedded.
- Capture rear, front, profile and three-quarter views when those views exist. Include at least one angled pose where projection has faded out, and one pose where the highlight traverses the product. Confirm that small parts still follow the model and look for texture seams while transitioning.
- Catch GLSL errors via the browser console. Check a distinctive bright or colored point against a nearby base surface in a captured reference-aligned frame. If the result is uniformly dark, verify the decoded texture, the sampler's `{ value: texture }` uniform shape, and UVs before changing the lighting.
- Verify that the canvas fits the visible desktop viewport and the narrow layout. A stage spanning fractional grid rows can grow past the viewport when the grid has no definite height. Use its measured canvas rectangle to frame the model, update the projection on resize and cap device pixel ratio.
- Exercise the distributed controls. Check the starting orientation, paused final poses, a reset from a freely rotated pose and input during a turn. In reduced motion, check the same final pose without the animated path.
