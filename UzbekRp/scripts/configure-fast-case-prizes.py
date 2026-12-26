import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
ASSETS_DIR = ROOT / "client_packages" / "interface" / "lifehud" / "CasinoMenu" / "assets" / "vehicles"
CASES_FILE = ROOT / "settings" / "rouletteCasesData.json"

SOURCE_IMAGES = {
    "case_armor.png": Path(r"C:\Users\sanak\.cursor\projects\c-Users-sanak-Desktop-Liferp\assets\c__Users_sanak_AppData_Roaming_Cursor_User_workspaceStorage_df843097cadf8c3e375bbe9d68438da1_images_image-97f72961-94f8-4ff3-a0ad-31e10c577c30.png"),
    "case_gold.png": Path(r"C:\Users\sanak\.cursor\projects\c-Users-sanak-Desktop-Liferp\assets\c__Users_sanak_AppData_Roaming_Cursor_User_workspaceStorage_df843097cadf8c3e375bbe9d68438da1_images_image-0b8fa07f-c4b1-4c5d-86eb-638f5cae6486.png"),
    "case_silver.png": Path(r"C:\Users\sanak\.cursor\projects\c-Users-sanak-Desktop-Liferp\assets\c__Users_sanak_AppData_Roaming_Cursor_User_workspaceStorage_df843097cadf8c3e375bbe9d68438da1_images_image-f54280fd-33d9-41f6-9fe9-726187d7017d.png"),
    "vip.png": Path(r"C:\Users\sanak\.cursor\projects\c-Users-sanak-Desktop-Liferp\assets\c__Users_sanak_AppData_Roaming_Cursor_User_workspaceStorage_df843097cadf8c3e375bbe9d68438da1_images_vip-a5427b87-9676-499a-9f91-95ff2325e399.png"),
    "money.png": Path(r"C:\Users\sanak\.cursor\projects\c-Users-sanak-Desktop-Liferp\assets\c__Users_sanak_AppData_Roaming_Cursor_User_workspaceStorage_df843097cadf8c3e375bbe9d68438da1_images_money-378caa8b-9c4d-4d5e-bc54-2ed6b8b1d436.png"),
}


def strip_solid_background(image: Image.Image) -> Image.Image:
    image = image.convert("RGBA")
    pixels = image.load()
    width, height = image.size
    corners = [
        pixels[0, 0],
        pixels[width - 1, 0],
        pixels[0, height - 1],
        pixels[width - 1, height - 1],
    ]
    bg = tuple(sum(c[i] for c in corners) // len(corners) for i in range(3))
    tolerance = 42

    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            if a == 0:
                continue
            if max(abs(r - bg[0]), abs(g - bg[1]), abs(b - bg[2])) <= tolerance:
                pixels[x, y] = (r, g, b, 0)
    return image


def save_optimized(src: Path, dst: Path, max_size: int, remove_bg: bool = False) -> None:
    with Image.open(src) as image:
        image = image.convert("RGBA")
        if remove_bg:
            image = strip_solid_background(image)
        image.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
        image.save(dst, "PNG", optimize=True, compress_level=9)


def make_dp_icon(dst: Path) -> None:
    image = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.ellipse((18, 18, 238, 238), fill=(0, 130, 255, 255), outline=(90, 225, 255, 255), width=8)
    draw.ellipse((45, 45, 211, 211), fill=(0, 84, 190, 255))
    try:
        font = ImageFont.truetype("arialbd.ttf", 78)
    except OSError:
        font = ImageFont.load_default()
    text = "DP"
    box = draw.textbbox((0, 0), text, font=font)
    x = (256 - (box[2] - box[0])) / 2
    y = (256 - (box[3] - box[1])) / 2 - 6
    draw.text((x, y), text, fill=(255, 255, 255, 255), font=font)
    image.save(dst, "PNG", optimize=True, compress_level=9)


def item(name, image, vmin, vmax, sell, weight, color, item_id="Debug", data=""):
    return {
        "Name": name,
        "Desc": "",
        "Image": image,
        "ValueMin": vmin,
        "ValueMax": vmax,
        "ReturnRB": sell,
        "Percent": weight,
        "Color": color,
        "IsChatMessage": False,
        "IsHudMessage": False,
        "ItemId": item_id,
        "ItemData": data,
    }


def car(name, color, sell):
    return item(name, name.lower(), 1, 1, sell, 1, color)


def armor(name, color, weight):
    return item("Бронежилет", name, 1, 1, 0, weight, color, "BodyArmor", "100")


def build_gold_items():
    return [
        item("Игровая валюта", "money.png", 35000, 180000, 0, 13500, 0),
        item("Coins", "dp.png", 15, 120, 0, 3000, 1),
        item("VIP Gold", "vip.png", 1, 4, 90, 260, 2),
        car("Zentorno", 3, 900),
        car("Zeno", 3, 900),
        car("Thrax", 3, 900),
        car("Emerus", 3, 900),
        car("T20", 2, 650),
        car("Tempesta", 2, 650),
        car("Turismor", 2, 650),
    ]


def build_silver_items():
    return [
        item("Игровая валюта", "money.png", 10000, 90000, 0, 14500, 0),
        item("Coins", "dp.png", 5, 60, 0, 2700, 1),
        item("VIP Silver", "vip.png", 1, 3, 35, 220, 2),
        car("SultanRS", 3, 360),
        car("Pariah", 3, 360),
        car("Elegy", 2, 250),
        car("Banshee", 2, 250),
        car("Kuruma", 2, 250),
        car("Schafter2", 1, 150),
        car("Sentinel", 1, 150),
        car("Dominator", 1, 150),
    ]


def build_armor_items():
    armor_images = sorted(p.name for p in ASSETS_DIR.glob("armor_*.png"))
    if not armor_images:
        raise RuntimeError("No armor_*.png files found in assets/vehicles")
    colors = [0, 1, 2, 0, 1, 3, 0, 1, 2, 0, 1, 0, 2, 0, 1, 3, 2]
    return [
        armor(image, colors[index % len(colors)], 100)
        for index, image in enumerate(armor_images)
    ]


def main() -> None:
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)

    save_optimized(SOURCE_IMAGES["case_armor.png"], ASSETS_DIR / "case_armor.png", 512, remove_bg=True)
    save_optimized(SOURCE_IMAGES["case_gold.png"], ASSETS_DIR / "case_gold.png", 512, remove_bg=True)
    save_optimized(SOURCE_IMAGES["case_silver.png"], ASSETS_DIR / "case_silver.png", 512, remove_bg=True)
    save_optimized(SOURCE_IMAGES["vip.png"], ASSETS_DIR / "vip.png", 256)
    save_optimized(SOURCE_IMAGES["money.png"], ASSETS_DIR / "money.png", 256)
    make_dp_icon(ASSETS_DIR / "dp.png")

    # Armor prizes are small in UI; keep their files compact for faster CEF loading.
    for path in ASSETS_DIR.glob("armor_*.png"):
        save_optimized(path, path, 256)

    cases = [
        {
            "ItemId": 257,
            "Name": "Armor Case",
            "Price": 300,
            "BpPrice": 150,
            "RouletteItemsData": build_armor_items(),
            "Image": "case_armor.png",
            "Desc": "Armor Case — только бронежилеты.",
        },
        {
            "ItemId": 254,
            "Name": "Gold Case",
            "Price": 400,
            "BpPrice": 100,
            "RouletteItemsData": build_gold_items(),
            "Image": "case_gold.png",
            "Desc": "Gold Case — DP, деньги, VIP и крайне редкие машины.",
        },
        {
            "ItemId": 253,
            "Name": "Silver Case",
            "Price": 200,
            "BpPrice": 50,
            "RouletteItemsData": build_silver_items(),
            "Image": "case_silver.png",
            "Desc": "Silver Case — DP, деньги, VIP и очень редкие машины.",
        },
    ]

    with CASES_FILE.open("w", encoding="utf-8") as f:
        json.dump(cases, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print("Done. Configured 3 cases only.")
    print("Armor items:", len(cases[0]["RouletteItemsData"]))
    print("Gold items:", len(cases[1]["RouletteItemsData"]))
    print("Silver items:", len(cases[2]["RouletteItemsData"]))


if __name__ == "__main__":
    main()
