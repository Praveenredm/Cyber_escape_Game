import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export class Renderer {
  constructor(container, scene, camera, quality = 'high') {
    this.container = container;
    this.scene = scene;
    this.camera = camera;
    this.quality = quality;

    this.webgl = new THREE.WebGLRenderer({
      antialias: quality !== 'low',
      powerPreference: 'high-performance',
      stencil: false
    });

    this.webgl.outputColorSpace = THREE.SRGBColorSpace;
    this.webgl.toneMapping = THREE.ACESFilmicToneMapping;
    this.webgl.toneMappingExposure = 1.18;
    this.webgl.shadowMap.enabled = quality !== 'low';
    this.webgl.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.innerHTML = '';
    this.container.appendChild(this.webgl.domElement);
    this.webgl.domElement.style.display = 'block';
    this.webgl.domElement.style.width = '100%';
    this.webgl.domElement.style.height = '100%';

    this.composer = null;
    this.bloomPass = null;
    this.useComposer = false;

    this.applyQuality(quality);
    this.resize();
  }

  applyQuality(quality) {
    this.quality = quality;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const dpr = window.devicePixelRatio || 1;

    if (quality === 'low') {
      this.webgl.setPixelRatio(Math.min(dpr, 1.0));
      this.webgl.shadowMap.enabled = false;
      this.useComposer = false;
    } else if (quality === 'medium') {
      this.webgl.setPixelRatio(Math.min(dpr, 1.5));
      this.webgl.shadowMap.enabled = true;
      this.useComposer = false;
    } else {
      this.webgl.setPixelRatio(Math.min(dpr, 2.0));
      this.webgl.shadowMap.enabled = true;
      this._initComposer(width, height);
      this.useComposer = true;
    }

    this.webgl.setSize(width, height, false);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
  }

  _initComposer(width, height) {
    if (this.composer) return;
    try {
      this.composer = new EffectComposer(this.webgl);
      const renderPass = new RenderPass(this.scene, this.camera);
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, width), Math.max(1, height)),
        0.38, // subtle glow strength
        0.55, // radius
        0.62  // threshold so only emissive neon blooms
      );
      this.composer.addPass(renderPass);
      this.composer.addPass(this.bloomPass);
    } catch {
      this.composer = null;
      this.useComposer = false;
    }
  }

  resize() {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.webgl.setSize(width, height, false);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(width, height);
    }
  }

  render() {
    if (this.useComposer && this.composer) {
      this.composer.render();
    } else {
      this.webgl.render(this.scene, this.camera);
    }
  }

  dispose() {
    this.composer?.dispose();
    this.webgl.dispose();
  }
}
