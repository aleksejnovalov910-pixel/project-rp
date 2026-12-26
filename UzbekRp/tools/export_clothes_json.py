# -*- coding: utf-8 -*-
"""
Python port of scripts/export-clothes-json.ps1.
Exports ConfigDB clothes tables -> json/ + client_packages/interface/lifehud/json/clothes/
(same shape as ClothesComponents.OnSaveJsonClothes).
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mysql_reader

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIRS = [
    os.path.join(ROOT, "json"),
    os.path.join(ROOT, "client_packages", "interface", "lifehud", "json", "clothes"),
]

CEIL = {
    ("Male", "Tops"): 575, ("Female", "Tops"): 618,
    ("Male", "Legs"): 216, ("Female", "Legs"): 229,
    ("Male", "Shoes"): 156, ("Female", "Shoes"): 164,
    ("Male", "Hats"): 238, ("Female", "Hats"): 237,
    ("Male", "Masks"): 245, ("Female", "Masks"): 246,
    ("Male", "Accessories"): 199, ("Female", "Accessories"): 169,
    ("Male", "Glasses"): 59, ("Female", "Glasses"): 61,
    ("Male", "Ears"): 42, ("Female", "Ears"): 23,
    ("Male", "Watches"): 49, ("Female", "Watches"): 38,
    ("Male", "Bracelets"): 16, ("Female", "Bracelets"): 23,
    ("Bugs", "Bugs"): 111,
}

def real_var(v, cv, ceiling):
    return v if v != -1 else ceiling + cv - 1

def parse_textures(raw):
    textures, tname = [], ""
    try:
        for pair in json.loads(raw):
            if len(pair) < 2:
                continue
            label = str(pair[1])
            if len(label) == 0 or label != "NO_LABEL":
                textures.append(int(pair[0]))
            if not tname and len(label) != 0 and label != "NO_LABEL":
                tname = label[:-1]
    except Exception:
        pass
    if not textures:
        textures = [0]
    return textures, tname

def export_table(table, file_name, gender_key, comp_key, top_mode=None):
    ceiling = CEIL.get((gender_key, comp_key), 0)
    if top_mode:
        cols = "id, variation, cvariation, torso, textures, type, price, donate"
    else:
        cols = "id, variation, cvariation, textures, price, donate"
    rows = mysql_reader.query(
        f"SELECT {cols} FROM {table} ORDER BY id, donate DESC, price DESC;")
    by_id = {}
    for r in rows:
        cid = int(r[0])
        if cid in by_id:
            continue
        if top_mode:
            variation, cvariation, torso = int(r[1]), int(r[2]), int(r[3])
            tex_raw, ctype = r[4], int(r[5])
            if top_mode == "Tops" and ctype == -1:
                continue
            if top_mode == "Undershort" and ctype != -1:
                continue
            tex, tname = parse_textures(tex_raw)
            by_id[cid] = {"Id": cid, "Variation": real_var(variation, cvariation, ceiling),
                          "TName": tname, "Textures": tex, "Torso": torso}
        else:
            variation, cvariation, tex_raw = int(r[1]), int(r[2]), r[3]
            tex, tname = parse_textures(tex_raw)
            by_id[cid] = {"Id": cid, "Variation": real_var(variation, cvariation, ceiling),
                          "TName": tname, "Textures": tex}
    lines = []
    keys = sorted(by_id)
    for i, k in enumerate(keys):
        comma = "," if i < len(keys) - 1 else ""
        lines.append("\t" + json.dumps(f'"{k}"')[:-1] + ": "
                     + json.dumps(by_id[k], ensure_ascii=False, separators=(",", ":")) + comma)
    # match original shape: "\t\"2\": {...},"
    lines = []
    for i, k in enumerate(keys):
        comma = "," if i < len(keys) - 1 else ""
        lines.append('\t"%s": %s%s' % (k, json.dumps(by_id[k], ensure_ascii=False, separators=(",", ":")), comma))
    text = "{\n" + "\n".join(lines) + "\n}"
    for d in OUT_DIRS:
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, f"clothes_{file_name}.json"), "w", encoding="utf-8-sig", newline="\n") as f:
            f.write(text)
    print(f"clothes_{file_name}.json -> {len(keys)} items")

JOBS = [
    ("clothes_male_tops", "Male_Tops", "Male", "Tops", "Tops"),
    ("clothes_male_tops", "Male_Undershort", "Male", "Tops", "Undershort"),
    ("clothes_female_tops", "Female_Tops", "Female", "Tops", "Tops"),
    ("clothes_female_tops", "Female_Undershort", "Female", "Tops", "Undershort"),
    ("clothes_male_legs", "Male_Legs", "Male", "Legs", None),
    ("clothes_female_legs", "Female_Legs", "Female", "Legs", None),
    ("clothes_male_shoes", "Male_Shoes", "Male", "Shoes", None),
    ("clothes_female_shoes", "Female_Shoes", "Female", "Shoes", None),
    ("clothes_male_hats", "Male_Hats", "Male", "Hats", None),
    ("clothes_female_hats", "Female_Hats", "Female", "Hats", None),
    ("clothes_male_masks", "Male_Masks", "Male", "Masks", None),
    ("clothes_female_masks", "Female_Masks", "Female", "Masks", None),
    ("clothes_male_accessories", "Male_Accessories", "Male", "Accessories", None),
    ("clothes_female_accessories", "Female_Accessories", "Female", "Accessories", None),
    ("clothes_male_glasses", "Male_Glasses", "Male", "Glasses", None),
    ("clothes_female_glasses", "Female_Glasses", "Female", "Glasses", None),
    ("clothes_male_ears", "Male_Ears", "Male", "Ears", None),
    ("clothes_female_ears", "Female_Ears", "Female", "Ears", None),
    ("clothes_male_watches", "Male_Watches", "Male", "Watches", None),
    ("clothes_female_watches", "Female_Watches", "Female", "Watches", None),
    ("clothes_male_bracelets", "Male_Bracelets", "Male", "Bracelets", None),
    ("clothes_female_bracelets", "Female_Bracelets", "Female", "Bracelets", None),
    ("clothes_bugs", "Bugs", "Bugs", "Bugs", None),
]

if __name__ == "__main__":
    for job in JOBS:
        export_table(*job)
    print("Done.")
