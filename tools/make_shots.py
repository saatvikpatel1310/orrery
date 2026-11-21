#!/usr/bin/env python3
"""Exports real ORRERY frames (captured by the desktop test build) to optimised PNGs for the site.
usage: make_shots.py [dir with .ppm files]"""
import sys, pathlib
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT.parent / "vertex/shots")
OUT = ROOT / "public/img/shots"; OUT.mkdir(parents=True, exist_ok=True)
PICK = {
 "splash": "01f_splash_final", "hub": "02_hub_echo", "hub-sark": "65_hub_sark_greets",
 "echo": "11_echo_banner", "snake": "21_snake_play", "2048": "30_2048_mid", "bricks": "41_bricks_play",
 "four": "54_four_mid", "xo": "62_xo_cursor",
 "pause": "22_pause", "hide": "08_panic", "menu": "67_menu", "stats": "68_stats", "howto": "69_howto",
 "daily": "73_daily_card", "about": "72_about", "contrast": "76_hub_hicon", "clock": "74_clock_not_set",
 "result-echo": "14_echo_result", "result-snake": "23_snake_result", "xo-end": "63_xo_end",
}
total = 0
for name, src in PICK.items():
    im = Image.open(SRC / (src + ".ppm")).convert("RGB")
    assert im.size == (320, 240), (src, im.size)
    n = len(set(im.getdata()))
    assert n <= 256, (src, n)
    pal = im.convert("P", palette=Image.ADAPTIVE, colors=max(n, 2))
    assert list(pal.convert("RGB").getdata()) == list(im.getdata()), f"{src}: palette conversion is not lossless"
    p = OUT / (name + ".png"); pal.save(p, optimize=True); total += p.stat().st_size
print(len(PICK), "frames,", total, "bytes total (lossless)")
