# The site's stadium

Exported from the user's `Blender Works/Ice_hockey_stadium.blend` (scene Day, its own `glb_lib` text for the EXP_ materials;
the .blend is never loaded by the site and never saved by the export) by a background Blender script + gltf-transform
(meshopt, quantised, textures webp <= 1024 px). Loaded by `src/gl/stadiumAsset.js`. Metres, Y up, the pitch centre at the origin.

| file | what |
| --- | --- |
| `stadium-soccer.glb` (0.9 MB) | soccer state (frame 1): bowl, aisles, voms, railings, stair lights, LED boards/ribbons, roof, facade + N emblems, football pitch, goals, flags. Seat prototype `Seat_Proto` (SM_Seat_LOD1) |
| `stadium-hockey.glb` (1.0 MB) | ice hockey state (frame 400): the same bowl morphed in (shape keys), rink, boards, glass, goals, no roof. `Seat_Proto` (SM_Seat_LOD0) |
| `stadium-crowd.glb` (21 KB) | the 12 fan variants (SM_Fan_00..11, vertex coloured, decimated to ~46 faces): `Fan_NN_Proto` |
| `stadium-instances.bin` + `.json` (380 KB) | every instance as 8 bytes: uint16 x, y, z over the json's box, uint8 heading, uint8 scale (0.8..1.2). Groups `seat_soccer`, `seat_hockey` (19,948 each; the bowl moves between the states) and `fan_00..11` (soccer state, thinned to half: 7,654) |

No players are exported. The fans are used only where asked for (now: Solutions; Sponsorships has its own stand fans, `public/revenue/sponsorship/stand-fans.*`).
`stadium-field.glb`, `crowd-person.glb`, `crowd-instances.*` are the previous stadium (rft ball.blend), kept, unused.
