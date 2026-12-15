import { MathUtils, Matrix4, Vector3 } from 'three';

/**
 * Register one or more photographs on opaque Three.js materials.
 * The caller owns the materials, textures and any redraw scheduling.
 * Optional view.surfaceFade = [startCos, fullCos] masks away grazing faces
 * independently from the camera fade. Leave it out for legacy behaviour.
 */
export function attachReferenceProjection({ root, materials, views }) {
  const toLocal = { value: new Matrix4() };
  const direction = new Vector3();
  const center = new Vector3();
  const weights = views.map(() => ({ value: 0 }));
  const cameraDirections = views.map(view => view.direction.clone().normalize());
  const strength = { value: 1 };
  const uniforms = { referenceToLocal: toLocal, referenceStrength: strength };
  const masked = views.map(v => v.surfaceFade != null);
  // Derivatives of the local position also work on unlit MeshBasicMaterial.
  // Evaluate outside per-view branches, where neighbouring pixels may diverge.
  const surfaceNormal = masked.some(Boolean) ? `
    vec3 referenceCross = cross(dFdx(referencePoint), dFdy(referencePoint));
    vec3 referenceNormal = referenceCross / max(length(referenceCross), 1e-30);
  ` : '';
  const fragmentDeclarations = [];
  const fragmentSamples = [];

  views.forEach((view, index) => {
    if (!(cameraDirections[index].lengthSq() > 0)) throw new RangeError('Expected a nonzero view direction');
    let surfaceMask = '';
    if (masked[index]) {
      const range = view.surfaceFade;
      if (!Array.isArray(range) || range.length !== 2 || !range.every(Number.isFinite) ||
          range[0] < -1 || range[0] >= range[1] || range[1] > 1) {
        throw new RangeError('surfaceFade needs two increasing cosines in [-1, 1]');
      }
      uniforms[`referenceAxis${index}`] = { value: cameraDirections[index] };
      uniforms[`referenceBand${index}`] = { value: range };
      fragmentDeclarations.push(`
        uniform vec3 referenceAxis${index};
        uniform vec2 referenceBand${index};
      `);
      surfaceMask = `mask *= smoothstep(referenceBand${index}.x, referenceBand${index}.y,
        dot(referenceNormal, referenceAxis${index}));`;
    }
    uniforms[`referenceImage${index}`] = { value: view.texture };
    uniforms[`referenceU${index}`] = { value: view.u };
    uniforms[`referenceV${index}`] = { value: view.v };
    uniforms[`referenceWeight${index}`] = weights[index];
    uniforms[`referenceWhiteKey${index}`] = { value: view.whiteKey ? 1 : 0 };
    fragmentDeclarations.push(`
      uniform sampler2D referenceImage${index};
      uniform vec4 referenceU${index};
      uniform vec4 referenceV${index};
      uniform float referenceWeight${index};
      uniform float referenceWhiteKey${index};
    `);
    fragmentSamples.push(`
      if (referenceStrength > 0.0 && referenceWeight${index} > 0.001) {
        vec4 point = vec4(referencePoint, 1.0);
        vec2 uv = vec2(dot(point, referenceU${index}), dot(point, referenceV${index}));
        if (all(greaterThanEqual(uv, vec2(0.0))) && all(lessThanEqual(uv, vec2(1.0)))) {
          vec4 photograph = texture2D(referenceImage${index}, uv);
          float lowest = min(photograph.r, min(photograph.g, photograph.b));
          float mask = 1.0 - referenceWhiteKey${index} * smoothstep(0.83, 0.96, lowest);
          ${surfaceMask}
          gl_FragColor.rgb = mix(gl_FragColor.rgb, photograph.rgb,
            referenceStrength * referenceWeight${index} * photograph.a * mask);
        }
      }
    `);
  });

  const restore = [];
  for (const material of new Set(materials)) {
    const compile = material.onBeforeCompile;
    const cacheKey = material.customProgramCacheKey;
    const baseKey = cacheKey.call(material);
    material.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer);
      if (!shader.vertexShader.includes('#include <project_vertex>') ||
          !shader.fragmentShader.includes('#include <dithering_fragment>')) {
        throw new Error('Reference projection requires Three.js stock projection and output shader chunks.');
      }
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = `
        uniform mat4 referenceToLocal;
        varying vec3 referencePoint;
      ` + shader.vertexShader.replace('#include <project_vertex>', `
        vec4 referenceVertex = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          referenceVertex = instanceMatrix * referenceVertex;
        #endif
        referencePoint = (referenceToLocal * modelMatrix * referenceVertex).xyz;
        #include <project_vertex>
      `);
      shader.fragmentShader = `
        varying vec3 referencePoint;
        uniform float referenceStrength;
        ${fragmentDeclarations.join('\n')}
      ` + shader.fragmentShader.replace('#include <dithering_fragment>', `
        ${surfaceNormal}
        ${fragmentSamples.join('\n')}
        #include <dithering_fragment>
      `);
    };
    material.customProgramCacheKey = () => `${baseKey}|reference-projection-v2:${masked.map(Number).join('')}`;
    material.needsUpdate = true;
    restore.push(() => {
      material.onBeforeCompile = compile;
      material.customProgramCacheKey = cacheKey;
      material.needsUpdate = true;
    });
  }

  return {
    setStrength(value) {
      if (!Number.isFinite(value)) throw new TypeError('Expected a finite projection strength');
      strength.value = MathUtils.clamp(value, 0, 1);
    },
    update(camera) {
      root.updateWorldMatrix(true, false);
      toLocal.value.copy(root.matrixWorld).invert();
      if (camera.isOrthographicCamera) {
        camera.getWorldDirection(direction).negate();
      } else {
        root.getWorldPosition(center);
        camera.getWorldPosition(direction).sub(center).normalize();
      }
      direction.transformDirection(toLocal.value);
      views.forEach((view, index) => {
        const facing = direction.dot(cameraDirections[index]);
        weights[index].value = (view.opacity ?? 0.73) * MathUtils.smoothstep(
          facing, view.fadeFrom ?? 0.90, view.fullAt ?? 0.999,
        );
      });
    },
    detach() {
      restore.forEach(cleanup => cleanup());
    },
  };
}
