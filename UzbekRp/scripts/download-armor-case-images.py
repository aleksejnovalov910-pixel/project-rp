import json
import shutil
import time
from pathlib import Path

import gdown


ROOT = Path(__file__).resolve().parents[1]
TARGET_DIR = ROOT / "client_packages" / "interface" / "lifehud" / "CasinoMenu" / "assets" / "vehicles"
CASES_FILE = ROOT / "settings" / "rouletteCasesData.json"
CACHE_DIR = ROOT / "scripts" / ".armor-case-downloads"

FOLDERS = [
    "https://drive.google.com/drive/folders/11ArFcXeJIWp4cPFkqWJl5fLoBHFOPFik?usp=sharing",
    "https://drive.google.com/drive/folders/1A7Mkz0EnRoiBV-hYqBcWxOXS4nwJ31Eq?usp=sharing",
    "https://drive.google.com/drive/folders/1CNBmwmtEY4V0wVi6vqAr5ll63meO-AEi?usp=sharing",
    "https://drive.google.com/drive/folders/1ISA-QPBhWrfhcdFWj0WBtJCEdWPqor4z?usp=sharing",
    "https://drive.google.com/drive/folders/1J3ryvSHrKO57i2dVCxVlDWMeJa44zDm6?usp=sharing",
    "https://drive.google.com/drive/folders/1KLAMM53k_vvR7vb9dkFpkCZraZwxk7fO?usp=sharing",
    "https://drive.google.com/drive/folders/1Lpd34Ec5AuMkcuyGVECyN-Qdvp6oPg3k?usp=sharing",
    "https://drive.google.com/drive/folders/1_qP_KS3rRvjRILvl1aXbJRA7Dw3O6Bh3?usp=sharing",
    "https://drive.google.com/drive/folders/1azfj7bkayKuxjEn2te6H_fnziGvdazp-?usp=sharing",
    "https://drive.google.com/drive/folders/1cP4eqJo1GvYxGCi0DKcfdBbGRApQrM_y?usp=sharing",
    "https://drive.google.com/drive/folders/1hJp_Ts8wEOlUN0XewbBaRRG82KJBzMGu?usp=sharing",
]

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp"}


def collect_images(download_root: Path) -> list[Path]:
    images = []
    for path in download_root.rglob("*"):
        if path.is_file() and path.suffix.lower() in IMAGE_EXTS:
            images.append(path)
    return sorted(images, key=lambda p: (p.parent.name.lower(), p.name.lower()))


def update_armor_case(image_names: list[str]) -> None:
    with CASES_FILE.open("r", encoding="utf-8") as f:
        cases = json.load(f)

    armor_case = next((case for case in cases if case.get("Name") == "Armor Case"), None)
    if not armor_case:
        raise RuntimeError("Armor Case not found in rouletteCasesData.json")

    armor_items = [
        item
        for item in armor_case.get("RouletteItemsData", [])
        if item.get("Name") == "Бронежилет" or item.get("ItemId") == "BodyArmor"
    ]
    if not armor_items:
        raise RuntimeError("No body armor items found in Armor Case")

    for i, item in enumerate(armor_items):
        item["Image"] = image_names[i % len(image_names)]

    with CASES_FILE.open("w", encoding="utf-8") as f:
        json.dump(cases, f, ensure_ascii=False, indent=2)
        f.write("\n")


def main() -> None:
    TARGET_DIR.mkdir(parents=True, exist_ok=True)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)

    errors = []
    for idx, url in enumerate(FOLDERS, start=1):
        output = CACHE_DIR / f"drive_{idx:02d}"
        output.mkdir(parents=True, exist_ok=True)
        print(f"[download] folder {idx}/{len(FOLDERS)} -> {output}")

        for attempt in range(1, 4):
            try:
                gdown.download_folder(
                    url=url,
                    output=str(output),
                    quiet=False,
                    use_cookies=True,
                    resume=True,
                )
                break
            except Exception as exc:
                if attempt == 3:
                    errors.append((idx, str(exc)))
                    print(f"[error] folder {idx}: {exc}")
                else:
                    wait = attempt * 5
                    print(f"[retry] folder {idx}, attempt {attempt}/3 failed: {exc}. Waiting {wait}s...")
                    time.sleep(wait)

    downloaded = collect_images(CACHE_DIR)
    if not downloaded:
        raise RuntimeError("No image files downloaded from Google Drive folders")

    saved_names = []
    for idx, src in enumerate(downloaded, start=1):
        ext = src.suffix.lower()
        dst_name = f"armor_{idx:02d}{ext}"
        dst = TARGET_DIR / dst_name
        shutil.copyfile(src, dst)
        saved_names.append(dst_name)
        print(f"[saved] {dst_name} <- {src.name}")

    update_armor_case(saved_names)
    if errors:
        print("[warning] Some folders failed after retries:")
        for idx, error in errors:
            print(f"  folder {idx}: {error}")
    print(f"Done. Saved {len(saved_names)} armor images and updated Armor Case.")


if __name__ == "__main__":
    main()
