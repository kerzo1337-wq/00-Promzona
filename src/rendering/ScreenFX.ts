import * as THREE from 'three';

/**
 * Lightweight single-quad WebGL screen-space FX pass.
 * Zero film grain and zero default dark vignette — only renders active damage pulse,
 * directional muzzle/explosion flash, or subtle optical ring when looking through a scoped rifle.
 */
export class ScreenFX {
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.OrthographicCamera;
  private readonly material: THREE.ShaderMaterial;
  private readonly geometry: THREE.BufferGeometry;

  private readonly uDamage = { value: 0 };
  private readonly uFlash = { value: 0 };
  private readonly uScope = { value: 0 };
  private readonly uAspect = { value: 1.77 };

  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.geometry = new THREE.BufferGeometry();
    const positions = new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]);
    const uvs = new Float32Array([0, 0, 2, 0, 0, 2]);
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uDamage: this.uDamage,
        uFlash: this.uFlash,
        uScope: this.uScope,
        uAspect: this.uAspect,
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        varying vec2 vUv;
        uniform float uDamage;
        uniform float uFlash;
        uniform float uScope;
        uniform float uAspect;

        void main() {
          vec2 c = vUv - 0.5;
          vec2 ca = vec2(c.x * min(uAspect, 1.75) / 1.35, c.y);
          float dist = length(ca);

          vec3 col = vec3(0.0);
          float alpha = 0.0;

          // Scoped rifle peripheral optical housing shadow (only active when aiming down scopes)
          if (uScope > 0.004) {
            float scopeMask = smoothstep(0.32, 0.44, dist) * clamp(uScope, 0.0, 1.0);
            col = vec3(0.01, 0.015, 0.02);
            alpha = scopeMask * 0.86;
          }

          // Damage red edge pulse
          if (uDamage > 0.004) {
            float dmgMask = smoothstep(0.24, 0.76, dist) * clamp(uDamage, 0.0, 1.0) * 0.76;
            vec3 dmgCol = vec3(0.76, 0.11, 0.09);
            float outA = dmgMask + alpha * (1.0 - dmgMask);
            col = outA > 0.001 ? (dmgCol * dmgMask + col * alpha * (1.0 - dmgMask)) / outA : dmgCol;
            alpha = outA;
          }

          // Muzzle / explosion warm flash near barrel side
          if (uFlash > 0.004) {
            float fDist = length(vUv - vec2(0.58, 0.42));
            float fMask = (1.0 - smoothstep(0.0, 0.54, fDist)) * clamp(uFlash, 0.0, 1.0) * 0.42;
            vec3 fCol = vec3(1.0, 0.82, 0.52);
            float outA = fMask + alpha * (1.0 - fMask);
            col = outA > 0.001 ? (fCol * fMask + col * alpha * (1.0 - fMask)) / outA : fCol;
            alpha = outA;
          }

          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
    });

    const mesh = new THREE.Mesh(this.geometry, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  public setAspect(width: number, height: number): void {
    this.uAspect.value = height > 0 ? width / height : 1.77;
  }

  public render(
    renderer: THREE.WebGLRenderer,
    damage: number,
    flash: number,
    scope: number
  ): void {
    if (damage <= 0.004 && flash <= 0.004 && scope <= 0.004) {
      return;
    }
    this.uDamage.value = damage;
    this.uFlash.value = flash;
    this.uScope.value = scope;
    renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
