# From feedback to a visible test

Read the words in context. A request to “make this turn like the phone” on a product page usually concerns motion and controls. A request to “build this for Blender” changes the artifact. Preserve the user's explicit constraints when the two overlap.

## Diagnose the complaint

| Signal in the request | What to isolate first | Evidence to bring back |
| --- | --- | --- |
| «По рефу», «1 в 1», “match this” | Identify exact version, date or distinctive variant if evident. Label images as shape, finish or interaction references. Separate a screenshot of a defect from the target. | Same-pose comparison with a few independent landmarks and any view inferred from one photo. |
| «Сбоку норм, в три четверти мыло», “toy-like” | Reproduce the bad angle. Render a neutral opaque pass with projection, bloom and depth of field off. If contours are wrong, check field of view, thickness, cross-sections, radius breaks and negative spaces. If they hold, inspect shading normals, roughness and texture filtering. | Matched direct, problem and adjacent views. A sharper photo alone cannot establish that the form improved. |
| «Как 3D-скульптура», «объёмно» | Find details that should break the silhouette or reveal a second surface when tilted. Test relief and contact under a moving strip light. Keep an existing functional surface usable. | Grazing crop with projection off. A visible rim occludes the farther surface as the model turns. |
| «Сделай каждую деталь отдельно» | Determine whether the deliverable needs individually editable parts or simply clearer relief. For editable parts use names, local origins and a sensible hierarchy. Keep a clean assembled pose. | Inspect one joint and move an individual part, then restore it. Avoid adding an exploded animation unless requested. |
| «Металл как пластик», “more gloss” | Lock exposure and use a neutral environment with dark gaps between light cards. Check whether a baked photo is hiding the material. Change one material at a time. | Two angles with the same lighting. Distinct highlight widths on adjacent finishes and a stable logo. |
| «Плавает», «поверх экрана», “the screen slips” | Freeze the hinge halfway. Compare four active corners and the center. Check local versus world units, CSS versus buffer pixels, clipping, and separate animation clocks. | Mid-motion capture, narrow resize and a successful tap inside the open display. |
| «Оставь как было, только…» | Save the accepted view and behavior, isolate the requested surface or state. Do not silently restore a previously rejected effect. | The changed case plus one unchanged case at the same camera. |

## Recover proportions

- Prefer an explicitly dimensioned span for absolute scale. Locate the ends it actually measures. Separate body bounds, attached features and total bounds. A side photo may have a different crop, scale or orientation. Check asymmetries before combining a front and rear.
- For a straight rear view with +X right when seen from the front, +Y up, +Z toward the front, let `s` be model units per pixel. Then `x = (centerX - px) * s` and `y = (centerY - py) * s`. Solve Z from a compatible profile. Reuse these coordinates for both mesh landmarks and registered photography.
- If a silhouette matches but the object feels inflated, compare sections across the width at several heights. Preserve flat spans, taper and inflection points between corners. A constant-radius extrusion can reproduce one outline and miss every profile.
- If adjacent panels separate only at oblique angles, inspect shared boundary curves and normals in a grazing pass. Reuse a common profile and offset the seam from it. Check for cap faces covering wells, doubled surfaces and open ends before altering shadows.

## Check landmark drift

Use the same pose and camera projection. Choose two far-apart, reliable anchors and reserve separate landmarks for scoring. Record each as `[[referenceX,referenceY],[renderX,renderY]]` from the top left of each image, in pixels.

```json
{
  "anchors": [[[10,20],[0,0]], [[110,20],[50,0]]],
  "checks": {"dial":[[60,70],[26,25]]}
}
```

Save as `points.json` and run `node scripts/check-landmarks.mjs points.json` from the skill folder. Use `-` for stdin or `--help` for the format. This example places the dial 2 reference pixels too far right, 2% of anchor separation. Positive Y means down. Results include signed offsets, the worst check and RMS over checks only.

The fit removes translation, uniform scale and roll. Mirroring and uneven scaling remain visible in off-axis checks. Absolute size and the anchor spacing itself cannot be verified with this fit. Use additional views to check depth. Judge errors against the reference resolution, measurement uncertainty and requested tolerance.

## Two transferable examples

**A dark camera body.** Match the exterior and profile first. Build the lens seat, stepped barrel, rim and inset glass at distinct depths. Inspect the occlusion edge of the glass as the model turns. Separate the engraving from a reflection. Use a single texture for tiny printed markings. When the finish changes, mute incompatible photographic color while preserving neutral inserts.

**A folding display.** Place the hinge in the base frame. Build the panel, trim, sensor cutout and active area in the lid frame. A recessed keyboard needs an opening in the deck, a lower floor, and key tops with clearance under the closed lid. Verify early, middle and late poses including the underside of the lid. Interpolate the camera toward the display normal only if the final task is reading or interaction.

## Interpret the checks

Use `node --test scripts/check-landmarks.test.mjs scripts/screen-quad.test.mjs` from the skill folder to check the two numerical helpers. These tests cover known synthetic geometry. A test passing does not tell you how close a new model looks. Reserve one visible detail and one view beyond the fitting data for review.
