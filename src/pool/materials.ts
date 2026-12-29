import * as THREE from "three";

export type TileOpts = {
  color: string;
  grout: string;
  tile: number;
  groutW: number;
  roughness?: number;
  variation?: number;
  wainscot?: boolean;
};

export function makeTileMaterial(opts: TileOpts) {
  const mat = new THREE.MeshStandardMaterial({
    color: opts.color,
    roughness: opts.roughness ?? 0.9,
    metalness: 0,
  });
  mat.customProgramCacheKey = () => "stillwater-tile-v1";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTile = { value: opts.tile };
    shader.uniforms.uGroutW = { value: opts.groutW };
    shader.uniforms.uGroutCol = { value: new THREE.Color(opts.grout) };
    shader.uniforms.uVar = { value: opts.variation ?? 0.05 };
    shader.uniforms.uWain = { value: opts.wainscot ? 1 : 0 };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNrm;\n")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vWNrm = normalize(mat3(modelMatrix) * objectNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vWPos;
        varying vec3 vWNrm;
        uniform float uTile;
        uniform float uGroutW;
        uniform vec3 uGroutCol;
        uniform float uVar;
        uniform float uWain;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          vec3 wn = abs(normalize(vWNrm));
          vec2 uvw = wn.y > max(wn.x, wn.z) ? vWPos.xz : (wn.x > wn.z ? vWPos.zy : vWPos.xy);
          vec2 f = fract(uvw / uTile);
          float dx = min(f.x, 1.0 - f.x) * uTile;
          float dy = min(f.y, 1.0 - f.y) * uTile;
          float dist = min(dx, dy);
          float grout = 1.0 - smoothstep(uGroutW * 0.28, uGroutW, dist);
          float tx = floor(uvw.x / uTile);
          float ty = floor(uvw.y / uTile);
          float n = fract(sin(tx * 127.1 + ty * 311.7) * 43758.5453);
          diffuseColor.rgb *= mix(1.0 - uVar, 1.0, n);
          if (uWain > 0.5 && vWPos.y < 1.25 && wn.y < 0.45) {
            diffuseColor.rgb *= vec3(0.86, 0.97, 0.92);
          }
          diffuseColor.rgb = mix(diffuseColor.rgb, uGroutCol, grout);
        }`,
      );
  };
  return mat;
}

export function makeWaterMaterial() {
  const mat = new THREE.MeshStandardMaterial({
    color: "#1eb5ad",
    transparent: true,
    opacity: 0.28,
    roughness: 0.14,
    metalness: 0.04,
    depthWrite: false,
  });
  mat.customProgramCacheKey = () => "stillwater-water-v1";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    mat.userData.shader = shader;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;\n")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        transformed.z += sin(position.x * 0.55 + uTime * 0.85) * 0.03
                       + sin(position.y * 0.7 + uTime * 0.6) * 0.024;`,
      );
  };
  return mat;
}
