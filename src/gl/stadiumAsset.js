// The site's one stadium, exported from the user's Ice_hockey_stadium.blend (its own glb_lib materials; never the .blend
// itself): public/stadium/stadium-soccer.glb and stadium-hockey.glb (the two states: the same bowl, roof/facade, LED boards;
// a football pitch or the ice rink; metres, Blender orientation, Y up), stadium-crowd.glb (the 12 fan variants, vertex
// coloured, decimated) and stadium-instances.bin/.json (every seat and fan as 8 bytes: uint16 x, y, z over the box, uint8
// heading, uint8 scale; seats per state, as the bowl morphs between them; the crowd, soccer state only, thinned to half for performance). Meshopt-compressed and quantised. Seats come back as
// one InstancedMesh (`Seats_Instanced`), the crowd as 12 (`Fans_Instanced_NN`). No players are exported
import * as THREE from 'three';

let loader = null, inst = null;
const glbs = {};
function gltf() {
  loader ??= Promise.all([import('three/examples/jsm/loaders/GLTFLoader.js'), import('three/examples/jsm/libs/meshopt_decoder.module.js')])
    .then(([{ GLTFLoader }, { MeshoptDecoder }]) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder));
  return loader;
}
function instances() {
  inst ??= Promise.all([fetch('/stadium/stadium-instances.json').then((r) => r.json()), fetch('/stadium/stadium-instances.bin').then((r) => r.arrayBuffer())])
    .then(([head, bin]) => ({ head, bin }));
  return inst;
}
const load = (name) => (glbs[name] ??= gltf().then((l) => l.loadAsync(`/stadium/${name}.glb`)));

// one group of the packed instances as matrices
function matrices({ head, bin }, name) {
  const g = head.groups.find((x) => x.name === name);
  const dv = new DataView(bin, g.offset, g.count * head.stride), [lo, hi] = [head.min, head.max], [s0, s1] = head.scale;
  const out = [], p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < g.count; i++) {
    const k = i * head.stride;
    for (let a = 0; a < 3; a++) p.setComponent(a, lo[a] + (dv.getUint16(k + a * 2, true) / 65535) * (hi[a] - lo[a]));
    q.setFromAxisAngle(up, (dv.getUint8(k + 6) / 256) * Math.PI * 2);
    s.setScalar(s0 + (dv.getUint8(k + 7) / 255) * (s1 - s0));
    out.push(new THREE.Matrix4().compose(p, q, s));
  }
  return out;
}
// swap a prototype node (one or more meshes at the origin) for instanced meshes
function instance(proto, mats, name) {
  const parent = proto.parent, group = new THREE.Group(); group.name = name;
  proto.updateMatrixWorld(true);
  proto.traverse((o) => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, o.material, mats.length); im.name = name;
    mats.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.frustumCulled = false;
    group.add(im);
  });
  parent.add(group); proto.removeFromParent();
  return group;
}

// state: 'soccer' | 'hockey'. A fresh scene each call (geometry and textures shared with other callers of the same state)
export async function loadStadium(state) {
  const [g, ins] = await Promise.all([load('stadium-' + state), instances()]);
  const scene = g.scene.clone(true);
  const proto = scene.getObjectByName('Seat_Proto');
  if (proto) {
    const grp = instance(proto, matrices(ins, 'seat_' + state), 'Seats_Instanced');   // the bowl moves between the states (the .blend's shape keys): each has its own seats
    if (grp.children.length === 1) { const im = grp.children[0]; grp.parent.add(im); grp.removeFromParent(); }   // one InstancedMesh, as before
  }
  return scene;
}
// the audience (only where it is wanted)
export async function loadCrowd() {
  const [g, ins] = await Promise.all([load('stadium-crowd'), instances()]);
  const scene = g.scene.clone(true);
  for (let i = 0; i < 12; i++) {
    const k = String(i).padStart(2, '0'), proto = scene.getObjectByName(`Fan_${k}_Proto`);
    if (proto) instance(proto, matrices(ins, 'fan_' + k), 'Fans_Instanced_' + k);
  }
  return scene;
}
