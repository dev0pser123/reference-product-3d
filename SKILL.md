---
name: reference-product-3d
description: Build or refine hard-surface 3D products from references, including editable models, exports and interactive web viewers. Use for 3D likeness, multi-angle shape and material fixes, articulated parts, or a working display that follows a model. Recognize requests like «по рефу», «как 3D-скульптура», «в три четверти игрушечный», «покрутить» and «экран как одно целое» when they refer to a physical product in 3D.
---

# Reference-based product modeling

## Understand the change

Inspect the supplied views, current model, runtime and latest feedback. Resolve short follow-ups against the last accepted version. Keep what the user liked, including the product variant, working interactions and delivery format. A comparison to a different object can specify one quality, such as the reflections or the turn gesture. Borrow only that quality.

Form a short working brief before editing. Identify the object, the authoritative evidence for each feature, the output, the hardest required view or motion, what must stay intact, and what visible result would settle the complaint. Use this internally. Distinguish the reported symptom from the user's suggested diagnosis. Test the diagnosis before changing an accepted part. Ask only when an unresolved choice materially changes the work. If a view is missing, record which surfaces are inferred. Never imply measured precision from guesswork.

- **New model.** Calibrate the reference, block out the volumes, then add surface detail. For a requested scene or export, preserve units, separable parts, pivots, native materials and textures where supported. Reopen the delivered file in the intended viewer.
- **Revision.** Capture the reported failure at the user's angle or mid-motion before changing anything. Use the [feedback and measurement guide](references/shape-review.md) to choose the smallest discriminating test. Fix the earliest failing layer and recheck the same pose.
- **Interactive product.** Preserve the page's actual controls, content and selected state. Use [browser rendering and checks](references/threejs.md) for Three.js lighting, [photo projection](assets/reference-projection.mjs), input and delivery. For a moving functional display, use the [screen attachment guide](references/screen-quad.md) and [corner projection helper](assets/screen-quad.mjs). Static renders and native exports need no HTML layer.

## Build from evidence

1. **Camera and scale.** Choose consistent axes. Check the signs with an asymmetric feature. Calibrate each crop independently. Match perspective before measuring perspective images. For straight views use an orthographic comparison. Set scale from a known dimension or keep relative units. Reserve landmarks away from the alignment anchors for independent checks. For numeric comparisons see [landmark drift](references/shape-review.md#check-landmark-drift).
2. **Form.** Compare silhouette, thickness, cross-sections and negative space in neutral light with photos disabled. Outline radius and edge bevel have separate widths. Build features that change parallax, occlusion, edge highlights or contact in the requested views as geometry. Use surface maps for detail smaller than those cues. Avoid automatic rounding of every edge.
3. **Assembly.** Set a part's origin at its actual pivot. Parent trim, marks and controls to the moving part. Inspect openings, clearances, seams, normals, coplanar faces and contact at grazing angles and through travel. Keep repeated features instanced where practical.
4. **Finish.** Give the body, machined edges, polished marks, glass and soft inserts their own optical responses where present. Anchor grain to the surface and keep the light rig independent of the object. Move the camera to check that a highlight travels while the markings stay fixed. Add registered photography selectively after the bare form reads correctly.

## Prove the result

Compare the distributed result with the baseline at matched framing, pose and exposure. Include the hardest view, an adjacent angle and an untextured check when judging volume. For movement, inspect the path between endpoints. For color changes, inspect a patch of the body away from UI. For a working screen, operate a real control after the turn. Respect existing access boundaries and use test data.

Show concise evidence appropriate to the request, such as paired crops, an angular sequence or a reopened export. State what was actually checked, which details were inferred and any remaining mismatch. Keep project files, credentials, brand assets and reference photos out of reusable skill updates.
