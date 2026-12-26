import os
import zipfile

ZIP = r"d:\dlcpacks.zip"
TARGET = r"c:\Users\sanak\Desktop\Liferp\client_packages\game_resources\dlcpacks"
PACKS = [
    "gta5rp_common",      # int_autoscool interior
    "gta5rp_ymap",        # gta5rp_map_dmv exterior
    "gta5rp_manifest",    # global manifest
    "GTA5RP_META",        # meta registration
    "gta5rp_fix",         # map/occlusion fixes
]

os.makedirs(TARGET, exist_ok=True)

with zipfile.ZipFile(ZIP, "r") as z:
    for pack in PACKS:
        src = f"dlcpacks/{pack}/dlc.rpf"
        out_dir = os.path.join(TARGET, pack)
        out_file = os.path.join(out_dir, "dlc.rpf")
        os.makedirs(out_dir, exist_ok=True)
        print(f"Extracting {pack}...")
        with z.open(src) as src_f, open(out_file, "wb") as dst_f:
            while True:
                chunk = src_f.read(8 * 1024 * 1024)
                if not chunk:
                    break
                dst_f.write(chunk)
        size_mb = os.path.getsize(out_file) / 1024 / 1024
        print(f"  -> {out_file} ({size_mb:.1f} MB)")

print("Done.")
