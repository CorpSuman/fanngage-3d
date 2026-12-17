# Run: blender.exe -b "<Blender Works>/Ice_hockey_stadium.blend" -P scripts/blender/hockey_arena_export.py -- public/revenue/hockey-arena.glb
# Background export of the Ice_hockey_stadium.blend for the Ticket Booking scene. Never saves the .blend.
import bpy, bmesh, sys, math
out_path = sys.argv[-1]
D = bpy.data
KEEP = {
  'SM_Bowl_Lower': 'L', 'SM_AisleSteps_Lower': 'L', 'SM_Bowl_Upper': 'U', 'SM_AisleSteps_Upper': 'U',
  'SM_Parapet_Lower': 'bowl_structure', 'SM_Voms_Lower': 'bowl_structure', 'SM_Voms_Upper': 'bowl_structure',
  'SM_Columns': 'bowl_structure', 'SM_Outer_Wall': 'bowl_structure', 'SM_Portals_Concourse': 'bowl_structure',
  'SM_Concourse_Mid': 'concourse', 'SM_Walkway_Back': 'concourse', 'SM_Floor_Rinkside': 'concourse',
  'SM_LED_Ribbon_Fascia': 'led_ribbon', 'SM_LED_Ribbon_Upper': 'led_ribbon', 'SM_LED_Boards_Rinkside': 'led_ribbon', 'SM_Sponsor_Panels': 'led_ribbon',
  'SM_LED_Accent_Blue': 'accent_blue', 'SM_Glass_Barriers': 'glass',
  'SM_Rink_Ice': 'rink_ice', 'SM_Rink_Boards': 'rink_boards', 'SM_Goal_L': 'rink_goals', 'SM_Goal_R': 'rink_goals',
}
# drop everything else (lights, cameras, crowd/seat instancers, railings, stair lights, night set, centre logo)
for o in list(D.objects):
    if o.name not in KEEP: D.objects.remove(o, do_unlink=True)
for o in D.objects: o.data = o.data.copy() if o.data.users > 1 else o.data

def section(x, y, upper):
    # beyond the rink's sides (N/S, Blender +Y = north) or its ends (E/W); the split runs out diagonally from the rink corners
    side = abs(y) - 15 > abs(x) - 30
    if side:
        if not upper and y > 0 and abs(x) < 11: return 'seat_vip_boxes'   # centre ice, lower north: the VIP rows
        return ('seat_upper_' if upper else 'seat_lower_') + ('north' if y > 0 else 'south')
    return ('seat_upper_' if upper else 'seat_lower_') + ('east' if x > 0 else 'west')

# world-space meshes, one bmesh per target name
targets = {}
def bm_for(name):
    if name not in targets: targets[name] = bmesh.new()
    return targets[name]
dg = bpy.context.evaluated_depsgraph_get()
for o in list(D.objects):
    if o.type != 'MESH': continue
    me = o.evaluated_get(dg).to_mesh()
    src = bmesh.new(); src.from_mesh(me); src.transform(o.matrix_world)
    o.evaluated_get(dg).to_mesh_clear()
    role = KEEP[o.name]
    if role in ('L', 'U'):
        # split faces by section into separate bmeshes
        groups = {}
        for f in src.faces:
            c = f.calc_center_median()
            groups.setdefault(section(c.x, c.y, role == 'U'), []).append(f)
        for name, faces in groups.items():
            tmp = src.copy()
            keep = set(f.index for f in faces)
            tmp.faces.ensure_lookup_table()
            bmesh.ops.delete(tmp, geom=[f for f in tmp.faces if f.index not in keep], context='FACES')
            m = D.meshes.new('tmp'); tmp.to_mesh(m); tmp.free()
            bm_for(name).from_mesh(m); D.meshes.remove(m)
    else:
        m = D.meshes.new('tmp'); src.to_mesh(m)
        bm_for(role).from_mesh(m); D.meshes.remove(m)
    src.free()
for o in list(D.objects): D.objects.remove(o, do_unlink=True)

col = bpy.context.scene.collection
mat = D.materials.new('M_Web')
stats = {}
for name, bm in targets.items():
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.001)
    m = D.meshes.new(name); bm.to_mesh(m); bm.free()
    if name != 'rink_ice':
        while m.uv_layers: m.uv_layers.remove(m.uv_layers[0])
    m.materials.append(mat)
    o = D.objects.new(name, m); col.objects.link(o)
    stats[name] = len(m.polygons)
print('STATS', stats, sum(stats.values()))
bpy.ops.export_scene.gltf(filepath=out_path, export_format='GLB', use_selection=False, export_apply=True,
  export_texcoords=True, export_normals=False, export_materials='PLACEHOLDER', export_cameras=False, export_lights=False,
  export_yup=True, export_draco_mesh_compression_enable=False)
