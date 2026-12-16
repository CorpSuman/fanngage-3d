// Revenue 01, Ticket Booking System: the low-poly arena (public/revenue/stadium-tiers.glb, built in Blender from the
// stadium tier picker .blend: a two-tier bowl all round the rink, VIP boxes on the north concourse), in the site
// palette. The camera sits up in the bowl and drifts slowly round it, so the stands fill the view; the edges fade into
// the page. Each seat section is a mesh named after its id (seat_lower_north, seat_upper_east, seat_vip_boxes...); the
// one under the pointer lifts and turns Ngage Blue, the others dim, and the page shows its name and price
// (src/ui/tickets.js). Drawn by the shared renderer into its host's rectangle (offscreen, composited), faded with the
// revenue scene it sits in (that scene's opacity).
import * as THREE from 'three';

const C = {
  ground: 0x07090d, boards: 0x1c2433, ice: 0x13233a, lines: 0x007bff, marks: 0xc9d0dc, structure: 0x141a24,
  seat: 0x3a465c, seatDim: 0x161c26, hot: 0x007bff,
};

export function createTicketStadium(stage, { reduced, colors = {} }) {
  const host = document.querySelector('[data-gl="tiers"]');
  if (!host) return null;
  const scene3 = host.closest('.rscene'); // its opacity fades the stadium with the scene
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 1, 1000);
  scene.add(new THREE.AmbientLight(0x9fb8e0, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(30, 80, 50); scene.add(key);
  const rim = new THREE.DirectionalLight(0x3d9bff, 1.8); rim.position.set(-60, 30, -60); scene.add(rim);

  const model = new THREE.Group();
  scene.add(model);
  const tiers = new Map(); // id -> { mesh, mat, lift, hot, centre }
  let ready = false, loading = false;
  const load = async () => {
    if (loading) return;
    loading = true;
    try {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const gltf = await new GLTFLoader().loadAsync('/revenue/stadium-tiers.glb');
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        const n = o.name;
        const tier = n.startsWith('seat_');
        const color = tier ? C.seat : n === 'bowl_structure' ? C.structure : n === 'concourse' ? C.ground : n === 'rink_boards' ? C.boards : n === 'rink_ice' ? C.ice
          : n === 'rink_markings_blue' ? C.lines : n === 'rink_markings_red' ? C.marks : C.ground; // no red: the red lines become light grey
        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, emissive: n === 'rink_markings_blue' ? C.lines : n === 'rink_ice' ? 0x0a2a5c : 0x000000, emissiveIntensity: n === 'rink_ice' ? 0.35 : 0.4, flatShading: true });
        o.material = mat;
        if (tier) {
          o.geometry.computeBoundingBox();
          const centre = o.geometry.boundingBox.getCenter(new THREE.Vector3()); centre.y = o.geometry.boundingBox.max.y;
          tiers.set(n, { mesh: o, mat, lift: 0, hot: 0, dim: 0, base: o.position.y, centre, tone: new THREE.Color(colors[n] || C.hot).multiplyScalar(0.7) });   // tone: its own colour (a little deeper, not glaring), shown when it is hovered
        }
      });
      model.add(gltf.scene);
      ready = true;
    } catch (e) {
      if (import.meta.env.DEV) console.warn('ticket stadium', e);
      host.classList.add('is-failed');
    }
  };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: '150% 0px' }).observe(host);

  // hover: the pointer over the host picks a section (raycast); the page can also set one (its buttons)
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, inside: false, cx: 0, cy: 0 };
  let picked = null, forced = null;
  const listeners = new Set();
  const emit = () => { const id = forced ?? picked; listeners.forEach((f) => f(id, forced ? null : { x: ptr.cx, y: ptr.cy })); };
  host.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    ptr.inside = true; ptr.cx = e.clientX; ptr.cy = e.clientY;
    ptr.tx = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.ty = -(((e.clientY - r.top) / r.height) * 2 - 1);
  });
  host.addEventListener('pointerleave', () => { ptr.inside = false; ptr.tx = ptr.ty = 0; if (picked) { picked = null; emit(); } });

  let rect = null, visible = false, time = 0, fade = 0;
  const rt = new THREE.WebGLRenderTarget(2, 2, { samples: 4, type: THREE.HalfFloatType });
  const outMat = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: rt.texture }, uOpacity: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D uTex; uniform float uOpacity; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(uTex, vUv);
        vec2 q = (vUv - 0.5) * 2.0;
        float v = 1.0 - smoothstep(0.55, 1.0, length(q * vec2(0.82, 1.0)));        // an oval vignette: the edges melt away
        float e = smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.82, vUv.y);       // and the top and bottom fade softly
        gl_FragColor = c;
        #include <colorspace_fragment>
        gl_FragColor *= v * e * uOpacity; // premultiplied: colour and alpha fade together
      }`,
    transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false,
  });
  const outScene = new THREE.Scene();
  outScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), outMat));
  const outCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const hot = new THREE.Color(C.hot), seat = new THREE.Color(C.seat), seatDim = new THREE.Color(C.seatDim);

  return {
    // the page's side: listen to the picked section; set one from a button (null = back to the pointer)
    onPick(f) { listeners.add(f); },
    force(id) { forced = id; emit(); },
    // a section's top centre on screen (CSS px), for the price pill when it is picked from a button
    project(id) {
      const t = tiers.get(id);
      if (!t || !rect) return null;
      const v = t.mesh.localToWorld(t.centre.clone()).project(camera);
      return { x: rect.left + (v.x * 0.5 + 0.5) * rect.width, y: rect.top + (-v.y * 0.5 + 0.5) * rect.height };
    },
    update({ dt, size }) {
      rect = host.getBoundingClientRect();
      const op = scene3 ? +getComputedStyle(scene3).opacity : 1;
      visible = ready && rect.bottom > 0 && rect.top < size.h && rect.width > 10 && op > 0.01;
      if (!visible) return;
      fade += (1 - fade) * Math.min(1, dt * 3);
      outMat.uniforms.uOpacity.value = op * fade;
      time += dt;
      const k = 1 - Math.exp(-dt * (reduced ? 60 : 5));
      ptr.x += (ptr.tx - ptr.x) * k; ptr.y += (ptr.ty - ptr.y) * k;
      // the view: from high in the south stand, looking across the ice to the far stands, drifting slowly round the
      // bowl (and a little with the pointer); further back on narrow hosts so the rink stays whole
      camera.aspect = rect.width / rect.height;
      // portrait hosts look down the rink from an end stand, higher and wider, so it still fills the frame
      const tall = camera.aspect < 1.2;
      const fit = Math.max(1, (tall ? 0.9 : 1.9) / camera.aspect);
      camera.fov = tall ? Math.min(66, 50 * fit) : 42;
      const ang = (tall ? Math.PI / 2 : 0.18) + (reduced ? 0 : Math.sin(time * 0.07) * (tall ? 0.22 : 0.42)) + ptr.x * 0.12;
      const dist = tall ? 64 : 52 * fit, high = (tall ? 34 : 26 * Math.sqrt(fit)) - ptr.y * 2;
      camera.position.set(Math.sin(ang) * dist, high, Math.cos(ang) * dist);
      camera.lookAt(tall ? -6 : 0, tall ? -2 : 1.5 - 2 * (fit - 1), tall ? 0 : -6);
      camera.updateProjectionMatrix();
      // pick
      if (ptr.inside) {
        ndc.set(ptr.tx, ptr.ty);
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects([...tiers.values()].map((t) => t.mesh), false)[0];
        const id = hit ? hit.object.name : null;
        if (id !== picked) { picked = id; host.style.cursor = id ? 'pointer' : ''; emit(); }
      }
      const on = forced ?? picked;
      tiers.forEach((t, id) => {
        const target = id === on ? 1 : 0;
        t.hot += (target - t.hot) * Math.min(1, dt * 9);
        t.dim += ((on && id !== on ? 1 : 0) - t.dim) * Math.min(1, dt * 6);
        t.mesh.position.y = t.base + t.hot * 0.9;
        // the usual grey-blue at rest, dimmer when another is picked; the hovered one lifts and turns its own colour
        t.mat.color.copy(seat).lerp(seatDim, t.dim).lerp(t.tone, t.hot);
        t.mat.emissive.copy(t.tone); t.mat.emissiveIntensity = t.hot * 0.16;
      });
    },
    renderPost(r, size) {
      if (!visible || !rect) return;
      const x = rect.left, y = size.h - rect.bottom, w = rect.width, h = rect.height;
      const pw = Math.max(1, Math.round(w * size.dpr)), ph = Math.max(1, Math.round(h * size.dpr));
      if (rt.width !== pw || rt.height !== ph) rt.setSize(pw, ph);
      r.setRenderTarget(rt);
      r.setClearColor(0x000000, 0);
      r.clear();
      r.render(scene, camera);
      r.setRenderTarget(null);
      r.setScissorTest(true);
      r.setViewport(x, y, w, h);
      r.setScissor(x, y, w, h);
      r.render(outScene, outCam);
      r.setScissorTest(false);
      r.setViewport(0, 0, size.w, size.h);
    },
  };
}
