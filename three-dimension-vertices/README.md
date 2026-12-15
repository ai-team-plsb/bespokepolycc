# Smart lab twin: 87 SDF models

These are procedurally generated SDF 1.9 models (Gazebo Fortress/Harmonic) for every item in the senarai-model-3d list.

```
output/
  models/<name>/model.sdf     one <link> per part, using the exact part names from the list
  models/<name>/model.config
  models/<name>/meshes/*.obj  high-resolution vertices + normals (metres, Z-up)
  worlds/sky_day.sdf          item #7: daytime <sky>, sun, ground
  worlds/showroom_all.sdf     every model placed in one world
  parts_manifest.csv          vertex/triangle count for each part
generator/                    the source code that produces everything above
```

## Rebuild / check

```
python3 generator/build.py              # all models (about 4 s, stdlib only)
python3 generator/build.py car_sedan    # selected models
python3 generator/check_spec.py         # verifies part names, meshes, masses, joints
```

Browse and render in a web browser (no Gazebo needed):

```
python3 server/serve.py             # http://127.0.0.1:8087
python3 server/serve.py --thumbs    # re-render gallery thumbnails with Blender first
python3 server/serve.py --host 0.0.0.0   # let others on your network open it
```

The viewer (`viewer/`, three.js bundled locally so it works offline) reads each `model.sdf` and shows:
- every part (click a part, or the list, to highlight it)
- a slider for each moving joint, plus "Animasi semua"
- wireframe and pivot axes, auto-rotate, and "Simpan PNG" to save a render
- a gallery of all 87 models

Use `#<model>` in the URL to open one model directly, e.g. `http://127.0.0.1:8087/#lift_2post`. Use the ↑/↓ keys to step through the models.

Run in Gazebo:

```
export GZ_SIM_RESOURCE_PATH=$PWD/output/models
gz sim output/worlds/showroom_all.sdf
```

## Conventions

- Units are metres and kg. Z is up, X is forward (the front of each item faces -Y or +X).
- Each link's `<pose>` is its pivot: the hinge, axle, or screw axis. The mesh is stored relative to that pivot.
- Moving parts have real joints. Examples: hood, doors, wheels, needles, knobs, the lift carriage and arms, the trolley jack arm, and removable screws, fuses and nuts. Everything else is fixed to the first link.
- Collisions are bounding boxes per link. Inertia is integrated from the mesh. Large assemblies have realistic mass overrides.
- A part can contain several visuals with different materials, for example `body` + `body__glass`. It is still one object with the listed name.
- Part names that contain spaces in the list use underscores (`lantai epoksi` -> `lantai_epoksi`).
- `satu objek` items have a single link named after the model.
