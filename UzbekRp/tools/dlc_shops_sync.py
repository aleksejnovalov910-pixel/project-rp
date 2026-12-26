# -*- coding: utf-8 -*-
"""
DLC shops sync: registers every on-disk gta5rp_veh_* pack into the dealership
catalog (settings/dlc_vehicles.json + nextconfig.bus_products) and enables all
hidden DLC clothes (price=0 AND donate=0) in the clothes shop tables.
Generates DB/migrations/2026-07-27_dlc_shops.sql and patches dlclist.xml files.
Prices are placeholders (5RP price list arrives later).
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DLC_DIR = os.path.join(ROOT, "client_packages", "game_resources", "dlcpacks")
JSON_CAT = os.path.join(ROOT, "settings", "dlc_vehicles.json")
BUS_DUMP = os.path.join(ROOT, "DB", "_bus_products_dump.tsv")
SQL_OUT = os.path.join(ROOT, "DB", "migrations", "2026-07-27_dlc_shops.sql")
FRACTION_CS = os.path.join(ROOT, "dotnet", "resources", "NeptuneEvo", "Fractions", "Models", "FractionClothingSetsData.cs")
DLCLISTS = [
    os.path.join(ROOT, "client_packages", "game_resources", "dlclist.xml"),
    os.path.join(ROOT, "client_packages", "game_resources", "dlcpacks", "dlclist.xml"),
]

# Packs known to break the freemode drawable chain (see scripts/compose-dlclist-safe.ps1)
CONFLICT_NEVER = {"GTA5RP_SKINS2AA", "GTA5RP_SKINS2AB", "GTA5RP_props2", "gta5rp_dragongun"}
# Service/government packs: stream them, but never sell in player salons
GOV_PACKS = {"ambusprinter", "fbiford", "polcharger", "polexplorer", "polgallardo",
             "polsvr", "poltahoe", "poltaurus", "school"}
MOTO_MODELS = {"bros150", "ducativ4s", "ktm125", "ktm450", "ktm690",
               "snowmobile", "snowquad"}
SHARED_PACKS = {"gta5rp_veh_models", "gta5rp_vehshare", "gta5rp_vehshare_truck"}

PLACEHOLDER_PRICE = 700000

# Clothes placeholder prices (DB units; in-game price = DB/100 * shop base price)
CLOTHES_PRICES = {
    "tops": 6000, "undershort": 3000, "legs": 5000, "shoes": 4000,
    "hats": 3000, "masks": 2400, "glasses": 2000, "accessories": 5000,
    "ears": 2000, "watches": 8000, "bracelets": 4000,
}
CEILINGS = {  # ClothesComponents.MaxClothesComponent (male=True, female=False)
    True:  {"Hat":238,"Tops":575,"Legs":216,"Shoes":156,"Accessories":199,"Masks":245,
            "Ears":42,"Watches":49,"Glasses":59,"Bracelets":16},
    False: {"Hat":237,"Tops":618,"Legs":229,"Shoes":164,"Accessories":169,"Masks":246,
            "Ears":23,"Watches":38,"Glasses":61,"Bracelets":23},
}
# table -> (gender, component, has_type_col)
CLOTHES_TABLES = {
    "clothes_male_tops":        (True,  "Tops", True),
    "clothes_female_tops":      (False, "Tops", True),
    "clothes_male_legs":        (True,  "Legs", False),
    "clothes_female_legs":      (False, "Legs", False),
    "clothes_male_shoes":       (True,  "Shoes", False),
    "clothes_female_shoes":     (False, "Shoes", False),
    "clothes_male_hats":        (True,  "Hat", False),
    "clothes_female_hats":      (False, "Hat", False),
    "clothes_male_masks":       (True,  "Masks", False),
    "clothes_female_masks":     (False, "Masks", False),
    "clothes_male_glasses":     (True,  "Glasses", False),
    "clothes_female_glasses":   (False, "Glasses", False),
    "clothes_male_accessories": (True,  "Accessories", False),
    "clothes_female_accessories": (False, "Accessories", False),
    "clothes_male_ears":        (True,  "Ears", False),
    "clothes_female_ears":      (False, "Ears", False),
    "clothes_male_watches":     (True,  "Watches", False),
    "clothes_female_watches":   (False, "Watches", False),
    "clothes_male_bracelets":   (True,  "Bracelets", False),
    "clothes_female_bracelets": (False, "Bracelets", False),
}

def sql_str(s):
    return "'" + s.replace("\\", "\\\\").replace("'", "\\'") + "'"

def load_pack_models():
    packs = sorted(p for p in os.listdir(DLC_DIR)
                   if p.startswith("gta5rp_veh_") and p not in SHARED_PACKS
                   and os.path.isfile(os.path.join(DLC_DIR, p, "dlc.rpf")))
    return {p[len("gta5rp_veh_"):]: p for p in packs}

def parse_fraction_sets():
    """(gender_bool, component, clothing_index) -> set of real variations to keep out of shops."""
    src = open(FRACTION_CS, encoding="utf-8-sig").read()
    out = {}
    rx = re.compile(r"new ClothingSetData\(\s*(\d)\s*,\s*Fractions\.\w+\s*,\s*ClothesComponent\.(\w+)\s*,\s*(\d+)\s*,")
    for m in rx.finditer(src):
        gender = m.group(1) == "1"
        comp, var = m.group(2), int(m.group(3))
        out.setdefault((gender, comp), set()).add(var)
    return out

def main():
    pack_models = load_pack_models()  # model -> pack folder
    lower_to_model = {m.lower(): m for m in pack_models}
    cat = json.load(open(JSON_CAT, encoding="utf-8-sig"))
    cat_names = {e["name"].lower(): e for e in cat}

    bus = {}
    for line in open(BUS_DUMP, encoding="utf-8", errors="replace"):
        p = line.rstrip("\n").split("\t")
        if len(p) >= 4:
            try:
                bus[p[0].lower()] = (p[0], int(p[1]), int(p[2]), int(p[3]))
            except ValueError:
                pass

    sql = []
    sql.append("-- 2026-07-27 DLC shops sync (vehicles + clothes)")
    sql.append("-- Placeholder prices; 5RP price list applied later.")
    sql.append("USE nextconfig;")
    sql.append("")

    # ---------- 1. dlc_vehicles.json ----------
    added_json = []
    for low, model in sorted(lower_to_model.items()):
        if low in cat_names:
            continue
        moto = low in MOTO_MODELS
        entry = {
            "name": model,
            "class": "Motoroom" if moto else "Elite Autoroom",
            "slots": 5 if moto else 25,
            "price": PLACEHOLDER_PRICE,
            "shop": low not in GOV_PACKS,
        }
        cat.append(entry)
        cat_names[low] = entry
        added_json.append(model)

    # drop phantom 'models' catalog entry (shared pack, no spawnable model)
    cat = [e for e in cat if e["name"].lower() != "models"]

    with open(JSON_CAT, "w", encoding="utf-8") as f:
        json.dump(cat, f, ensure_ascii=False, indent=4)
        f.write("\n")

    # ---------- 2. bus_products ----------
    # 2a. insert missing sellable vehicles
    inserted = []
    for low, model in sorted(lower_to_model.items()):
        if low in bus or low in GOV_PACKS:
            continue
        moto = low in MOTO_MODELS
        btype = -1 if moto else -3
        sql.append(
            "INSERT INTO bus_products (name, price, otherPrice, percent, maxCount, type, itemId, toggled) "
            f"VALUES ({sql_str(model)}, {PLACEHOLDER_PRICE}, 0, 0, 100, {btype}, 0, 1);"
        )
        inserted.append(model)

    # 2b. disable phantom rows (Elite/Donate products whose pack is not on disk)
    phantoms = []
    for low, (name, btype, price, toggled) in sorted(bus.items()):
        if btype not in (-3, -2):
            continue
        if low in lower_to_model:
            continue
        phantoms.append((name, btype, price))
    for name, btype, price in phantoms:
        sql.append(f"UPDATE bus_products SET toggled = 0 WHERE name = {sql_str(name)}; -- phantom, pack missing (was type={btype} price={price})")

    # 2c. dedupe 2019M5 / 2019m5 (keep pack-cased row, carry over the real price)
    if "2019m5" in bus and "2019M5" in [b[0] for b in bus.values()]:
        real_price = bus["2019m5"][2]
        sql.append(f"UPDATE bus_products SET price = {real_price}, maxCount = 10 WHERE name = '2019M5';")
        sql.append("DELETE FROM bus_products WHERE name = '2019m5';")

    sql.append("")

    # ---------- 3. clothes: unhide everything that is not a fraction uniform ----------
    frac = parse_fraction_sets()
    import mysql_reader  # local helper, see tools/mysql_reader.py
    stats = {}
    for table, (gender, comp, has_type) in CLOTHES_TABLES.items():
        cols = "id, variation, cvariation, price, donate" + (", type" if has_type else "")
        rows = mysql_reader.query(f"SELECT {cols} FROM {table}")
        by_id = {}
        for r in rows:
            by_id.setdefault(r[0], []).append(r)
        ceiling = CEILINGS[gender][comp]
        frac_vars = frac.get((gender, comp), set()) | frac.get((gender, "Undershort" if comp == "Tops" else comp), set())
        enable_tops, enable_under, enable_plain = [], [], []
        skipped_frac = 0
        for cid, rs in by_id.items():
            if any(int(r[3]) > 0 or int(r[4]) > 0 for r in rs):
                continue  # already visible somewhere
            variation, cvariation = int(rs[0][1]), int(rs[0][2])
            real_var = variation if variation != -1 else ceiling + cvariation - 1
            if real_var in frac_vars:
                skipped_frac += 1
                continue
            if has_type:
                if any(int(r[5]) == -1 for r in rs):
                    enable_under.append(cid)
                else:
                    enable_tops.append(cid)
            else:
                enable_plain.append(cid)
        if has_type:
            if enable_tops:
                ids = ",".join(map(str, enable_tops))
                sql.append(f"UPDATE {table} SET price = {CLOTHES_PRICES['tops']} WHERE price = 0 AND donate = 0 AND type != -1 AND id IN ({ids});")
            if enable_under:
                ids = ",".join(map(str, enable_under))
                sql.append(f"UPDATE {table} SET price = {CLOTHES_PRICES['undershort']} WHERE price = 0 AND donate = 0 AND type = -1 AND id IN ({ids});")
        elif enable_plain:
            key = {"Hat": "hats", "Legs": "legs", "Shoes": "shoes", "Masks": "masks",
                   "Glasses": "glasses", "Accessories": "accessories", "Ears": "ears",
                   "Watches": "watches", "Bracelets": "bracelets"}[comp]
            ids = ",".join(map(str, enable_plain))
            sql.append(f"UPDATE {table} SET price = {CLOTHES_PRICES[key]} WHERE price = 0 AND donate = 0 AND id IN ({ids});")
        stats[table] = (len(enable_tops) + len(enable_under) + len(enable_plain), skipped_frac)

    os.makedirs(os.path.dirname(SQL_OUT), exist_ok=True)
    with open(SQL_OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(sql) + "\n")

    # ---------- 4. dlclist.xml: mount every on-disk pack ----------
    mounted = {}
    for path in DLCLISTS:
        text = open(path, encoding="utf-8").read()
        present = {m.lower() for m in re.findall(r"dlcpacks:/([^/]+)/", text)}
        to_add = []
        for folder in sorted(os.listdir(DLC_DIR)):
            full = os.path.join(DLC_DIR, folder)
            if not os.path.isdir(full) or folder in CONFLICT_NEVER:
                continue
            if folder.startswith(("mp", "patchday")):
                continue
            if not os.path.isfile(os.path.join(full, "dlc.rpf")):
                continue
            if folder.lower() not in present:
                to_add.append(folder)
        if to_add:
            items = "".join(f"    <Item>dlcpacks:/{n}/</Item>\n" for n in to_add)
            text = re.sub(r"(\s*</Paths>)", "\n" + items + r"\1", text, count=1, flags=re.I)
            open(path, "w", encoding="utf-8", newline="\n").write(text)
        mounted[path] = to_add

    # ---------- report ----------
    print(f"dlc_vehicles.json: +{len(added_json)} entries (total {len(cat)})")
    print(f"bus_products INSERT: {len(inserted)}")
    print(f"bus_products phantom disabled: {len(phantoms)}")
    print("clothes enabled ids per table:")
    for t, (en, sk) in stats.items():
        print(f"  {t}: enable={en} fraction-skip={sk}")
    for p, added in mounted.items():
        print(f"{os.path.relpath(p, ROOT)}: +{len(added)} packs")
    print(f"SQL written: {os.path.relpath(SQL_OUT, ROOT)}")

if __name__ == "__main__":
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    main()
