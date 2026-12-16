// The one WebGL renderer: a transparent full-screen canvas behind the page, an orthographic camera in CSS pixels
// (x right, y up; layers place things at y = -screenY), and one frame function driven by the GSAP ticker.
import * as THREE from 'three';

export function createStage(canvas, { lowPower = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null; // no WebGL: the page works without the decoration
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, 0.1, 4000);
  camera.position.z = 1000;
  const size = { w: 1, h: 1, dpr: 1 };
  const layers = [];

  function resize() {
    size.w = window.innerWidth;
    size.h = window.innerHeight;
    size.dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 2);
    renderer.setPixelRatio(size.dpr);
    renderer.setSize(size.w, size.h, false);
    camera.right = size.w;
    camera.bottom = -size.h;
    camera.updateProjectionMatrix();
    layers.forEach((l) => l.resize?.(size));
  }
  window.addEventListener('resize', resize);
  resize();

  let last = performance.now();
  return {
    renderer, scene, camera, size, exclusive: null,
    add(layer) { layers.push(layer); layer.resize?.(size); return layer; },
    layout() { layers.forEach((l) => l.layout?.(size)); },
    frame() {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const scrollY = window.scrollY;
      // an exclusive layer (the opening logo reveal) owns the canvas while it plays
      if (this.exclusive) { this.exclusive.render(renderer, { t: now / 1000, dt, size }); return; }
      renderer.clear();
      for (const l of layers) l.update?.({ t: now / 1000, dt, scrollY, size });
      for (const l of layers) l.renderPre?.(renderer); // full-screen passes drawn under the scene (cursor trail)
      renderer.render(scene, camera);
      for (const l of layers) l.renderPost?.(renderer, size); // scenes drawn into an element's rectangle (phone wall)
    },
  };
}
