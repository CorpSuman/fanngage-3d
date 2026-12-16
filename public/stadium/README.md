# Stadium + field asset (not used yet)

Exported from `rft ball.blend` (collections `Field` and `Stadium` only; no ball, players, benches, cameras or lights).
glTF / three.js space: Y up, metres, one shared origin (pitch centre). The whole stadium is about 3.6 x 0.9 x 4.6.

| file | what |
| --- | --- |
| `stadium-field.glb` (1.8 MB) | 39 meshes: stands (concrete, seats, fascia), stadium floor, floodlight gantries + lamps, concourse lamps, banners (2 JPEG textures; the pitchside LED boards' image `T_Banner_Board_FanNgage` is the FanNgage wordmark twice on navy with an Ngage Blue line, rendered from `public/brand/fanngage-logo-white.svg` in background Blender and written into the GLB in place of the original board banner; the stand banners' image is `T_Banner_Stand_FanNgage`, the same wordmark on navy with Ngage Blue lines, swapped in for the old Real Fantasy Teams banner), turf + soil, pitch lines, goals (frames, supports, nets), corner flags, LED boards |
| `crowd-person.glb` | the one low-poly fan the crowd is made of (30 faces, at the origin) |
| `crowd-instances.bin` + `.json` | 27,390 fans: float32 x 8 each = x, y, z, yaw (around Y), scale, r, g, b (linear) |

Notes for when it is used:
- Crowd: draw with one `THREE.InstancedMesh` (person geometry, count 27390): per instance `compose(position, quaternion from yaw, scale)` and `setColorAt(r, g, b)`.
- Goal nets are the base grid (the Blender wireframe modifier was left out: 4 MB). Render them with `wireframe: true` or `EdgesGeometry`.
- Left out: the grass blades (226k geometry-nodes instances) and fog/haze volumes. The turf and crowd colours in Blender are
  procedural, so `M_Turf` comes through as a plain colour; mowing stripes would need a baked texture or a shader.
- Palette rule: the banners and crowd colours come from the Blender file (they include orange/red); retint before use.
