#!/usr/bin/env python3
"""Check every generated model.sdf against the 87-item part list (senarai-model-3d).

Checks: model exists, link names exactly match the spec, every mesh URI resolves,
every OBJ is non-empty, masses/inertias are positive, XML parses.
"""
import os
import re
import sys
import xml.etree.ElementTree as ET

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "output")


def rng(prefix, a, b):
    return [f"{prefix}{k}" for k in range(a, b + 1)]


ONE = None  # "satu objek": single link named after the model
AC_OUT = ["casing", "grille", "fan", "valve_low", "valve_high", "cap_low", "cap_high", "pipe_suction", "pipe_liquid"]
SPEC = {
    "env_bengkel_auto": ["lantai_epoksi", "dinding", "pintu_gulung", "rak_alat", "lampu_siling"],
    "env_bengkel_elektrik": ["lantai", "dinding", "bangku_kerja", "rak_kabel", "papan_tanda"],
    "env_rumah_luar": ["fasad_rumah_teres", "dinding_belakang", "porch", "pagar", "rumput", "kedai_bumbung_rata"],
    "env_bilik": ["dinding", "siling", "tingkap", "katil", "meja"],
    "env_laman_solar": ["bumbung_rata"],
    "env_kereta_dalam": ["kabin", "kerusi", "pintu", "cermin_hadapan", "jalan_di_luar"],
    "sky": ONE,
    "car_sedan": ["body", "hood", "door_fl", "wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr", "hub_fl", "engine", "oil_cap",
                  "dipstick", "sump", "drain_plug", "oil_filter", "exhaust_tip", "battery_tray", "ground_bolt", "lift_point_fl",
                  "lift_point_fr", "lift_point_rl", "lift_point_rr", "light_head", "light_tail"],
    "car_interior": ["dash", "steering", "cluster", "needle_speed", "needle_rpm", "lamp_oil", "lamp_battery", "lamp_temp",
                     "lamp_engine", "ignition", "key"],
    "engine_4cyl": ["block", "head", "cover"] + rng("coil_", 1, 4) + rng("plug_", 1, 4) + rng("plug_hole_", 1, 4)
                   + rng("connector_", 1, 4) + ["lift_eye_front", "lift_eye_rear"],
    "engine_cutaway_4stroke": ["block_cut", "piston", "conrod", "crank", "valve_in", "valve_ex", "cam"],
    "v8_block": ONE, "crankshaft": ONE,
    "piston_conrod": ["piston", "conrod", "pin", "rings"],
    "engine_stand": ONE,
    "car_battery": ["case", "term_pos", "term_neg", "cover_pos"],
    "wheel_assembly": ["tyre", "rim"] + rng("nut_", 1, 5),
    "tyre_worn": ["tyre", "rim"],
    "lift_2post": ["post_l", "post_r", "carriage_l", "carriage_r", "arm_fl", "arm_fr", "arm_rl", "arm_rr", "pad_fl", "pad_fr",
                   "pad_rl", "pad_rr", "control_box", "btn_up", "btn_down", "lock_l", "lock_r", "base_plate"],
    "trolley_jack": ["base", "wheel_front_l", "wheel_front_r", "castor_l", "castor_r", "lift_arm", "saddle", "handle", "release_valve"],
    "jack_stand": ["base", "column", "ratchet_lever"],
    "engine_hoist": ["base", "legs", "mast", "boom", "ram", "chain", "hook", "pump_handle"],
    "wheel_chock": ONE,
    "oil_drainer": ["body", "funnel", "wheels"],
    "oil_drum_used": ["drum", "lid"],
    "oil_bottle_5w30": ["bottle", "cap"],
    "oil_wrong_80w90": ONE, "brake_fluid": ONE, "funnel": ONE,
    "oil_filter_new": ["filter", "gasket"],
    "filter_wrench": ONE,
    "socket_wrench_17": ["ratchet", "socket"],
    "torque_wrench": ["handle", "head", "scale"],
    "cross_wrench": ONE,
    "tyre_inflator": ["body", "gauge", "needle", "hose_end", "trigger"],
    "nut_tray": ONE,
    "spark_plug_old": ["plug", "tip_sooty"],
    "spark_plug_new": ["plug", "electrode"],
    "spark_socket_set": ["ratchet", "extension", "socket"],
    "feeler_gauge": ["body", "blades"],
    "jumper_cables": ["clamp_red_1", "clamp_red_2", "clamp_black_1", "clamp_black_2"],
    "toolbox": ["box", "lid", "tray"],
    "plug_bs1363": ["base", "cover", "pin_l", "pin_n", "pin_e", "term_l", "term_n", "term_e", "screw_l", "screw_n", "screw_e",
                    "fuse_holder", "fuse", "grip", "grip_screw_1", "grip_screw_2", "cover_screw"],
    "fuse_1a": ONE, "fuse_5a": ONE, "fuse_13a": ONE,
    "cable_3core": ["sheath", "core_brown", "core_blue", "core_green_yellow", "copper_brown", "copper_blue", "copper_ge"],
    "cable_drum": ["drum", "cable_end"],
    "side_cutter": ["handle_a", "handle_b"],
    "wire_stripper": ["handle_a", "handle_b"],
    "screwdriver": ONE,
    "multimeter": ["body", "dial", "display", "probe_red", "probe_black"],
    "wall_socket_13a": ["plate", "rocker"],
    "db_box": ["box", "door"] + rng("mcb_", 1, 6) + ["rccb", "term_l_out", "term_n_bar", "term_e_bar"],
    "heater_1000w": ["body", "element"],
    "wiring_board": ["board", "trunking_low", "trunking_high"],
    "switch_1way": ["plate", "rocker", "term_com", "term_l1", "back_box"],
    "ceiling_rose": ["base", "cover", "term_l", "term_n", "term_e", "pendant", "lamp_holder"],
    "bulb_led": ["glass", "base"],
    "generator_portable": ["frame", "engine", "tank", "fuel_cap", "pull_handle", "switch", "output_socket", "throttle", "exhaust"],
    "changeover_switch": ["box", "lever", "term_in_tnb", "term_in_gen", "term_out"],
    "house_db_main": ["box", "main_switch"] + rng("mcb_", 1, 6),
    "meter_tnb": ["box", "display"],
    "fuel_can": ["can", "cap", "spout"],
    "pv_panel": ["panel", "frame", "junction_box", "mc4_pos", "mc4_neg"],
    "pv_mount": ["base", "tilt_bracket"],
    "dc_isolator": ["box", "handle", "term_pos_in", "term_neg_in", "term_out"],
    "inverter": ["box", "display"],
    "tree_shadow": ONE,
    "ac_outdoor": AC_OUT, "ac_outdoor_1hp": AC_OUT, "ac_outdoor_multi": AC_OUT,
    "ac_rooftop": ["casing", "fan_top"],
    "ac_indoor": ["body", "front_panel", "filter_l", "filter_r", "flap", "blower", "display"],
    "filter_dirty": ONE, "filter_clean": ONE,
    "manifold_gauge": ["body", "gauge_low", "needle_low", "gauge_high", "needle_high", "knob_low", "knob_high", "port_low", "port_mid", "port_high"],
    "hose_coupler": ["coupler_blue", "coupler_red", "coupler_yellow"],
    "r410a_cylinder": ["tank", "valve_knob"],
    "isolator_switch": ["box", "lever"],
    "remote_ac": ["body", "btn_power", "btn_mode", "screen"],
    "ppe_set": ["goggles", "gloves", "sunglasses"],
    "wall_bracket": ["bracket_l", "bracket_r", "rail"],
    "copper_pipe_set": ["pipe_gas", "pipe_liquid", "insulation", "flare_nut_1", "flare_nut_2"],
    "vacuum_pump": ["body", "switch", "gauge", "needle"],
    "sink": ["basin", "tap", "handle"],
    "brush_coil_cleaner": ["brush", "spray_can"],
}


def main(root=ROOT):
    errors = []
    assert len(SPEC) == 87, len(SPEC)
    total_v = 0
    for name, parts in SPEC.items():
        mdir = os.path.join(root, "models", name)
        sdf = os.path.join(mdir, "model.sdf")
        if not os.path.exists(sdf):
            errors.append(f"{name}: missing model.sdf")
            continue
        tree = ET.parse(sdf)
        ET.parse(os.path.join(mdir, "model.config"))
        mdl = tree.getroot().find("model")
        if mdl.get("name") != name:
            errors.append(f"{name}: model name is {mdl.get('name')}")
        links = [l.get("name") for l in mdl.findall("link")]
        expected = [name] if parts is ONE else parts
        if links != expected:
            missing = [p for p in expected if p not in links]
            extra = [p for p in links if p not in expected]
            if missing or extra:
                errors.append(f"{name}: missing={missing} extra={extra}")
        for link in mdl.findall("link"):
            mass = float(link.find("inertial/mass").text)
            if mass <= 0:
                errors.append(f"{name}/{link.get('name')}: mass {mass}")
            for t in ("ixx", "iyy", "izz"):
                if float(link.find(f"inertial/inertia/{t}").text) <= 0:
                    errors.append(f"{name}/{link.get('name')}: {t} <= 0")
            for uri in link.iter("uri"):
                path = os.path.join(root, "models", uri.text.replace("model://", ""))
                if not os.path.exists(path):
                    errors.append(f"{name}: missing mesh {uri.text}")
                    continue
                with open(path) as fh:
                    nv = sum(1 for line in fh if line.startswith("v "))
                if nv < 8:
                    errors.append(f"{name}: mesh {uri.text} has only {nv} vertices")
                total_v += nv
        joints = {j.get("name"): j for j in mdl.findall("joint")}
        for j in joints.values():
            for tag in ("parent", "child"):
                if j.find(tag).text not in links:
                    errors.append(f"{name}: joint {j.get('name')} {tag} {j.find(tag).text} not a link")
    print(f"checked {len(SPEC)} models, {total_v} vertices in total")
    if errors:
        print("\n".join(errors))
        sys.exit(1)
    print("all models match the part list")


if __name__ == "__main__":
    main(*(sys.argv[1:2]))
