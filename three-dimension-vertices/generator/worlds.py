"""World files: daytime sky (#7) and a showroom world that includes every model."""
import math
import os

SKY = """    <scene>
      <ambient>0.55 0.58 0.62 1</ambient>
      <background>0.53 0.74 0.92 1</background>
      <shadows>true</shadows>
      <grid>false</grid>
      <sky>
        <time>12</time>
        <sunrise>7</sunrise>
        <sunset>19.3</sunset>
        <clouds><speed>3</speed><direction>0.8</direction><humidity>0.3</humidity><mean_size>0.5</mean_size></clouds>
        <!-- Optional: replace with your 2k HDR/KTX cubemap -->
        <!-- <cubemap_uri>file://media/sky_day_2k.ktx</cubemap_uri> -->
      </sky>
    </scene>
    <light type="directional" name="sun">
      <cast_shadows>true</cast_shadows>
      <pose>0 0 50 0 0 0</pose>
      <diffuse>1 0.97 0.9 1</diffuse>
      <specular>0.4 0.4 0.4 1</specular>
      <direction>-0.4 0.3 -0.86</direction>
    </light>
"""

GROUND = """    <model name="ground_plane">
      <static>true</static>
      <link name="link">
        <collision name="collision"><geometry><plane><normal>0 0 1</normal><size>200 200</size></plane></geometry></collision>
        <visual name="visual"><geometry><plane><normal>0 0 1</normal><size>200 200</size></plane></geometry>
          <material><ambient>0.5 0.5 0.5 1</ambient><diffuse>0.6 0.6 0.6 1</diffuse></material></visual>
      </link>
    </model>
"""

PLUGINS = """    <plugin filename="gz-sim-physics-system" name="gz::sim::systems::Physics"/>
    <plugin filename="gz-sim-user-commands-system" name="gz::sim::systems::UserCommands"/>
    <plugin filename="gz-sim-scene-broadcaster-system" name="gz::sim::systems::SceneBroadcaster"/>
"""


def _world(name, body):
    return f"""<?xml version="1.0"?>
<sdf version="1.9">
  <world name="{name}">
    <physics name="1ms" type="ignored"><max_step_size>0.001</max_step_size><real_time_factor>1</real_time_factor></physics>
{PLUGINS}{SKY}{body}  </world>
</sdf>
"""


def write_all(out, entries):
    wdir = os.path.join(out, "worlds")
    os.makedirs(wdir, exist_ok=True)
    with open(os.path.join(wdir, "sky_day.sdf"), "w") as fh:
        fh.write(_world("sky_day", GROUND))
    # showroom: environments spaced far apart, props on a grid
    envs = [e for e in entries if e[3] and e[1] != "sky"]
    props = [e for e in entries if not e[3]]
    inc = []
    for k, e in enumerate(envs):
        inc.append(f'    <include><uri>model://{e[1]}</uri><name>{e[1]}</name><pose>{k * 45 - 120} 60 0 0 0 0</pose></include>\n')
    cols = 10
    for k, e in enumerate(props):
        x, y = (k % cols) * 4.0 - 18, -(k // cols) * 4.0
        inc.append(f'    <include><uri>model://{e[1]}</uri><name>{e[1]}</name><pose>{x} {y} 0 0 0 0</pose><static>true</static></include>\n')
    with open(os.path.join(wdir, "showroom_all.sdf"), "w") as fh:
        fh.write(_world("showroom_all", GROUND + "".join(inc)))
