// The 3D FanNgage logo, built from public/brand/fanngage-logo-white.svg: the blue N as one solid extruded mesh and
// each white letter as its own mesh (so the letters can ease out from behind the N). Shared by the film loader
// (src/gl/filmLoader.js) and the 3D fallback loader (src/gl/logoLoader.js).
// root: a group with its origin at the N's centre and svg y flipped (give it scale (s, -s, s); three flips the face
// winding for us). Svg units: the N is ~50 wide and 28 tall; the whole logo is 309 wide.
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const LOGO = { NX: 133.6, NY: 14, CX: 154.5, W: 309, N_H: 28, DEPTH: 7 };

export async function buildLogo3D() {
  const { NX, NY, DEPTH } = LOGO;
  const res = await fetch('/brand/fanngage-logo-white.svg');
  const svg = new SVGLoader().parse(await res.text());
  const markGeos = [], letterGeos = [];
  svg.paths.forEach((p) => {
    const blue = /007bff/i.test(p.userData?.style?.fill || p.color?.getHexString?.() || '');
    SVGLoader.createShapes(p).forEach((shape) => {
      if (blue) {
        const g = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.3, bevelSegments: 2, curveSegments: 8 });
        g.translate(0, 0, -DEPTH / 2);
        markGeos.push(g);
      } else {
        const g = new THREE.ExtrudeGeometry(shape, { depth: DEPTH * 0.55, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.25, bevelSegments: 2, curveSegments: 8 });
        g.translate(0, 0, -DEPTH * 0.275);
        letterGeos.push(g);
      }
    });
  });
  const root = new THREE.Group();
  const blue = new THREE.Color('#007BFF');
  const nMat = new THREE.MeshStandardMaterial({ color: blue, metalness: 0.3, roughness: 0.35, transparent: true, opacity: 0, side: THREE.DoubleSide,
    emissive: blue, emissiveIntensity: 0.18 });
  const nGeo = mergeGeometries(markGeos.map((g) => g.toNonIndexed()));
  markGeos.forEach((g) => g.dispose());
  nGeo.translate(-NX, -NY, 0);
  nGeo.computeVertexNormals();
  const nMesh = new THREE.Mesh(nGeo, nMat);
  root.add(nMesh);
  const letterMat = new THREE.MeshStandardMaterial({ color: 0xfcfcfc, metalness: 0.2, roughness: 0.4, transparent: true, opacity: 0, side: THREE.DoubleSide });
  const letters = letterGeos.map((g) => {
    g.computeBoundingBox();
    const cx = (g.boundingBox.min.x + g.boundingBox.max.x) / 2;
    g.translate(-NX, -NY, 0);
    const m = new THREE.Mesh(g, letterMat.clone());
    root.add(m);
    return { mesh: m, cx, dist: Math.abs(cx - NX), side: Math.sign(cx - NX) };
  });
  letterMat.dispose();
  const maxDist = Math.max(...letters.map((l) => l.dist));
  return { root, nMesh, nMat, letters, maxDist };
}
