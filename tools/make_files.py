#!/usr/bin/env python3
"""Assembles public/files (downloads, licences, checksums, the one-click pack zip) and files.json.
Inputs: ../out/ORRERY.8xp (your build) and ../dl/* (upstream release files fetched from GitHub)."""
import hashlib, json, pathlib, shutil, struct, zipfile, datetime
ROOT = pathlib.Path(__file__).resolve().parent.parent
W = ROOT.parent
F = ROOT / "public/files"
shutil.rmtree(F, ignore_errors=True)
for d in ("licenses", "pack"):
    (F / d).mkdir(parents=True)

def sha(p): return hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()

def check_ti(path_or_bytes, label):
    """Validate a TI-83F file: signature, declared length, checksum."""
    b = path_or_bytes if isinstance(path_or_bytes, bytes) else pathlib.Path(path_or_bytes).read_bytes()
    assert b[:8] == b"**TI83F*", label + ": bad signature"
    (dl,) = struct.unpack("<H", b[0x35:0x37])
    body = b[0x37:0x37 + dl]
    assert len(body) == dl, label + ": truncated"
    assert sum(body) & 0xFFFF == struct.unpack("<H", b[0x37 + dl:0x39 + dl])[0], label + ": bad checksum"
    return b[0x37 + 5:0x37 + 13].rstrip(b"\0").decode()

# --- gather -----------------------------------------------------------------------------------
src = {
 "ORRERY.8xp": W / "out/ORRERY.8xp",
 "clibs.8xg": W / "dl/clibs.8xg",
 "clibs_separately_in_zip.zip": W / "dl/clibs_separately_in_zip.zip",
 "arTIfiCE_v2.1.8xp": W / "dl/arTIfiCE_v2.1.8xp",
 "cesium.zip": W / "dl/cesium.zip",
}
for n, p in src.items():
    shutil.copy(p, F / n)
z3 = zipfile.ZipFile(W / "dl/arTIfiCE_v3_CE.zip")
for n in ("arTIfiCE.8xp", "INEQUVAR.8xv"):
    (F / n).write_bytes(z3.read("arTIfiCE_v3_CE/" + n))
zc = zipfile.ZipFile(W / "dl/cesium.zip")
(F / "cesium_english.zx0.8xp").write_bytes(zc.read("cesium/cesium_english.zx0.8xp"))

names = {"ORRERY.8xp": check_ti(F / "ORRERY.8xp", "ORRERY"), "arTIfiCE_v2.1.8xp": check_ti(F / "arTIfiCE_v2.1.8xp", "A"),
         "arTIfiCE.8xp": check_ti(F / "arTIfiCE.8xp", "v3"), "INEQUVAR.8xv": check_ti(F / "INEQUVAR.8xv", "inequvar"),
         "cesium_english.zx0.8xp": check_ti(F / "cesium_english.zx0.8xp", "cesium")}
assert names == {"ORRERY.8xp": "ORRERY", "arTIfiCE_v2.1.8xp": "A", "arTIfiCE.8xp": "PPPP", "INEQUVAR.8xv": "INEQUVAR",
                 "cesium_english.zx0.8xp": "CESIUM"}, names
zl = zipfile.ZipFile(F / "clibs_separately_in_zip.zip")
for n in zl.namelist():
    if n.endswith(".8xv"): check_ti(zl.read(n), n)
print("all TI files valid:", names)

# --- licences (copied from the upstream repositories) --------------------------------------------
lic = {
 "arTIfiCE-GPL-3.0.txt": W / "yvantt/artifice/LICENSE",
 "Cesium-BSD-3-Clause.txt": W / "mateoconlechuga/cesium/license",
 "CE-libraries-BSD-2-Clause.txt": W / "ce-programming/libraries/license",
}
for n, p in lic.items():
    shutil.copy(p, F / "licenses" / n)
(F / "licenses/Atkinson-Hyperlegible-OFL.txt").write_bytes((ROOT / "public/fonts/ATKINSON-OFL.txt").read_bytes())

today = datetime.date.today().isoformat()
(F / "licenses/SOURCES.txt").write_text(f"""Where the third-party files in this pack come from (retrieved {today}, unmodified)

arTIfiCE v2.1 (arTIfiCE_v2.1.8xp) and v3 (arTIfiCE.8xp, INEQUVAR.8xv)
  Author:  YvanTT        Licence: GNU GPL v3 (see arTIfiCE-GPL-3.0.txt)
  Site:    https://yvantt.github.io/arTIfiCE
  Source:  https://github.com/YvanTT/arTIfiCE   (corresponding source for every release)
  Files:   https://github.com/YvanTT/arTIfiCE/releases

Cesium v3.8.0 (cesium_english.zx0.8xp, cesium.zip)
  Author:  Matt "MateoConLechuga" Waltz    Licence: BSD 3-Clause (see Cesium-BSD-3-Clause.txt)
  Source:  https://github.com/MateoConLechuga/Cesium
  Files:   https://github.com/MateoConLechuga/Cesium/releases

CE C/C++ libraries v15.0 (clibs.8xg, clibs_separately_in_zip.zip)
  Author:  Matt "MateoConLechuga" Waltz and contributors    Licence: BSD 2-Clause (see CE-libraries-BSD-2-Clause.txt)
  Source:  https://github.com/CE-Programming/libraries
  Files:   https://github.com/CE-Programming/libraries/releases

AsmHook2 is installed on the calculator by the arTIfiCE v3 steps; this pack does not contain it.
  https://github.com/RoccoLoxPrograms/AsmHook2

Not included (get them from Texas Instruments): TI Connect CE and the Inequalz app.
""")

# --- manifest -----------------------------------------------------------------------------------
def entry(file, title, what, **kw):
    p = F / file
    return dict(file=file, title=title, what=what, size=p.stat().st_size, sha256=sha(p), **kw)
manifest = {
 "retrieved": today,
 "orrery": entry("ORRERY.8xp", "ORRERY v1.0", "The game hub. Six games, one Sark. On the calculator it is the program ORRERY.", on_calc="ORRERY", group="orrery"),
 "libs": [
   entry("clibs.8xg", "CE libraries v15.0", "graphx, keypadc, fileioc and friends. ORRERY needs them. One group file.", on_calc="(libraries)", group="libs", upstream="https://github.com/CE-Programming/libraries/releases/tag/v15.0", licence="BSD-2-Clause", author="Matt Waltz and contributors"),
   entry("clibs_separately_in_zip.zip", "CE libraries, separate files", "The same libraries as ten separate files. Use this if your computer cannot send the group file (some Chromebooks).", group="libs", upstream="https://github.com/CE-Programming/libraries/releases/tag/v15.0", licence="BSD-2-Clause", author="Matt Waltz and contributors"),
 ],
 "jailbreak": [
   entry("arTIfiCE_v2.1.8xp", "arTIfiCE v2.1", "For OS 5.5 to 5.8.4. Shows up on the calculator as program A.", on_calc="A", group="jb-a", upstream="https://github.com/YvanTT/arTIfiCE/releases/tag/v2.1", licence="GPL-3.0", author="YvanTT"),
   entry("arTIfiCE.8xp", "arTIfiCE v3, installer", "For OS 5.8.5 only. Shows up on the calculator as PPPP. You never run it yourself.", on_calc="PPPP", group="jb-b", upstream="https://github.com/YvanTT/arTIfiCE/releases/tag/v3", licence="GPL-3.0", author="YvanTT"),
   entry("INEQUVAR.8xv", "arTIfiCE v3, trigger", "For OS 5.8.5 only. Sent second, while the Inequalz app is open.", on_calc="INEQUVAR", group="jb-b", upstream="https://github.com/YvanTT/arTIfiCE/releases/tag/v3", licence="GPL-3.0", author="YvanTT"),
 ],
 "shell": [
   entry("cesium_english.zx0.8xp", "Cesium v3.8.0 installer (English)", "A launcher that lists your programs. Run it once and it installs the Cesium app. On the calculator it is called CESIUM.", on_calc="CESIUM", group="shell", upstream="https://github.com/MateoConLechuga/Cesium/releases/tag/v3.8.0", licence="BSD-3-Clause", author="Matt Waltz"),
   entry("cesium.zip", "Cesium v3.8.0, all languages", "English, French, Dutch, Italian and Turkish installers, plus Cesium's own readme.", group="shell", upstream="https://github.com/MateoConLechuga/Cesium/releases/tag/v3.8.0", licence="BSD-3-Clause", author="Matt Waltz"),
 ],
}

# --- one-click pack -----------------------------------------------------------------------------
readme = f"""ORRERY install pack (v1.0)
=========================
Full illustrated guide: the Install page on the ORRERY website.

STEP 0  On the calculator press 2nd, +, 1 (About) and read the OS version.

Folders
  1_ORRERY/                  ORRERY.8xp and the libraries it needs. Everyone sends these.
  2a_arTIfiCE_OS5.5-5.8.4/   arTIfiCE v2.1 (program A). For OS 5.5 up to and including 5.8.4.
  2b_arTIfiCE_OS5.8.5/       arTIfiCE v3 (two files, sent in order). For OS 5.8.5 only.
  3_Cesium/                  Cesium installer. A launcher for ORRERY.
  licenses/                  Licences and where each file came from.

LICENSE.txt is ORRERY's own licence. NOTICE.txt lists every third-party file and its licence.

If your OS is 5.4 or older you do not need the jailbreak: send folder 1 only.

These files are the unmodified upstream releases (retrieved {today}). Newer versions may exist:
  https://yvantt.github.io/arTIfiCE   https://github.com/MateoConLechuga/Cesium/releases
Not affiliated with Texas Instruments. Use at your own risk, and not in exams.
"""
pack = F / "ORRERY-install-pack.zip"
with zipfile.ZipFile(pack, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("ORRERY-pack/README.txt", readme)
    z.write(ROOT / "LICENSE", "ORRERY-pack/LICENSE.txt")
    z.write(ROOT / "NOTICE", "ORRERY-pack/NOTICE.txt")
    z.write(F / "ORRERY.8xp", "ORRERY-pack/1_ORRERY/ORRERY.8xp")
    z.write(F / "clibs.8xg", "ORRERY-pack/1_ORRERY/clibs.8xg")
    z.write(F / "clibs_separately_in_zip.zip", "ORRERY-pack/1_ORRERY/clibs_separately_in_zip.zip")
    z.write(F / "arTIfiCE_v2.1.8xp", "ORRERY-pack/2a_arTIfiCE_OS5.5-5.8.4/arTIfiCE_v2.1.8xp")
    z.write(F / "arTIfiCE.8xp", "ORRERY-pack/2b_arTIfiCE_OS5.8.5/1_send_first_arTIfiCE.8xp")
    z.write(F / "INEQUVAR.8xv", "ORRERY-pack/2b_arTIfiCE_OS5.8.5/2_send_second_INEQUVAR.8xv")
    z.write(F / "cesium_english.zx0.8xp", "ORRERY-pack/3_Cesium/cesium_english.zx0.8xp")
    for p in sorted((F / "licenses").iterdir()):
        z.write(p, "ORRERY-pack/licenses/" + p.name)
manifest["pack"] = entry("ORRERY-install-pack.zip", "Everything in one ZIP", "All of the files above, sorted into folders, with licences and a short README.", group="pack")

# checksums file
lines = []
for k in ("orrery",): lines.append((manifest[k]["sha256"], manifest[k]["file"]))
for k in ("libs", "jailbreak", "shell"):
    for e in manifest[k]: lines.append((e["sha256"], e["file"]))
lines.append((manifest["pack"]["sha256"], "ORRERY-install-pack.zip"))
(F / "SHA256SUMS.txt").write_text("".join(f"{h}  {n}\n" for h, n in lines))
shutil.rmtree(F / "pack")
(ROOT / "src").mkdir(exist_ok=True)
(ROOT / "src/files.json").write_text(json.dumps(manifest, indent=1))
print("files:", sorted(p.name for p in F.iterdir()))
print("pack size", pack.stat().st_size)
