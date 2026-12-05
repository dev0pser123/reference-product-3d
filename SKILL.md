---
name: reference-product-3d
description: Rebuild a hard-surface product from reference images as a 3D model with an interactive viewer or a 3D export. Use for matching front, back and profile silhouettes, modeling real thickness and raised or recessed features, applying reference photography to mesh surfaces, or tuning metal and gloss with studio reflections.
---

# Reference-Based Product Modeling

Produce a recognizable object in the requested format. Choose the simplest geometry that holds up at the required viewing angles, and reserve fine photographic detail for textures.

## Calibrate the Reference

1. Establish a common local convention. For example, +Y up, +Z toward the front, +X toward the object's right. Record which side each image shows and which features must remain asymmetric.
2. Measure the main envelope, excluding small protrusions, and at least three landmarks per useful view. Use a known dimension if supplied. Otherwise choose a scale and state that dimensions are relative. Calibrate separate images against a shared feature or dimension before combining them. A side photo may have a different crop, camera angle or scale.
3. Use an orthographic comparison camera for an orthographic reference. Match perspective and camera position before treating measurements from a perspective photo as dimensions. Mark inferred or occluded features and avoid claiming as-built dimensional accuracy.

For a straight rear view measured in image pixels, one convention is `x = (centerX - px) × unitsPerPixel` and `y = (centerY - py) × unitsPerPixel`. Confirm the sign against an asymmetric landmark. Fit profile depth on the Z axis independently. Use the same feature coordinates when building the mesh and registering its texture.

## Build the Form

- Start with the envelope, thickness and corner radius. Set edge bevel width separately from the face outline radius. Rounded corners in silhouette and the chamfer through the thickness are different design features.
- Add the major raised and recessed volumes before the trim. Layer feet, shoulders, rims and inset surfaces at distinct depths. Use lathed profiles for concentric parts and traced curves for marks that must persist through rotation. Match the silhouette with projection disabled.
- For imported or custom geometry, inspect winding, normals, seams, unexpected intersections and coplanar faces. Check contact and clearance from a grazing angle, where floating details and overlapping layers are easy to see.
- Use physically based materials. Differentiate graphite, polished edges and glass with roughness, reflectivity and coat settings. Light test surfaces with broad strips or softboxes so reflectivity reads as the camera moves. Balance the highlight against the base material from several angles.

## Texture, Animate and Deliver

- Use the supplied image as a registered texture when it adds detail. Either make a normal material texture or project the appropriate crop onto the geometry in object space. Match scale and position via landmarks. Reduce the projection before it stretches around corners. Preserve real lighting and protruding silhouettes in oblique views.
- In an interactive viewer, provide a predictable starting view and a way to return to it. Use demand rendering when static, render continuously during active transitions, and check interruption, pointer or touch, keyboard access and reduced motion where applicable. Keep the product fully framed on narrow and desktop viewports.
- For Three.js projective texturing, studio highlights and WebGL packaging, read [Browser rendering and QA](references/threejs.md). It documents the reusable [projection module](assets/reference-projection.mjs).
- For an editable or exchange model, deliver the requested native scene or export. Check scale, orientation, materials and texture packing in the destination viewer. Browser-only shader effects need a separate baked or native material treatment for interchange.

## Verify

- Compare same-scale direct and oblique views with the references. Check overall silhouette first, then landmark positions, depth and finish.
- Inspect texture-on and texture-off renders at the same pose. Use a distinctive detail or measured image region in the test. A rendered silhouette alone cannot prove the texture loaded.
- Test the distributed output itself. For a self-contained HTML file, use a browser offline and exercise the turn, reset and any screen content. Confirm that the viewer can move through all supported views and that key features remain visible.
