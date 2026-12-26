function parsePrice(raw) {
  const s = String(raw || "").trim().replace(/\$/g, "").replace(/\s/g, "");
  if (!s) return 0;
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, ""));
  if (/^\d{1,3}(,\d{3})+$/.test(s)) return Number(s.replace(/,/g, ""));
  const n = Number(s.replace(/[^\d]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/['"`«»]/g, "")
    .replace(/n[oº°]/gi, "№")
    .replace(/#/g, "№")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(s) {
  return norm(s).split(" ").filter((t) => t.length > 1);
}

function scoreName(a, b) {
  const na = norm(a), nb = norm(b);
  if (!na || !nb) return 0;
  if (na === nb) return 100;
  if (na.includes(nb) || nb.includes(na)) return 80;
  const ta = new Set(tokens(a)), tb = new Set(tokens(b));
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  const union = ta.size + tb.size - inter;
  if (!union) return 0;
  return Math.round((inter / union) * 70);
}

function isVehicleSection(l) {
  return /автосалон|транспорт|\bмото\b/i.test(String(l).trim()) && !/куртк|футбол|худи|кепк|очк|обув|брюк/i.test(l);
}
function isVehicleLine(l) {
  // Only after Автосалон — brand names alone appear in clothes too (Fixter bike ≠ clothing).
  return /^(Grotti|Albany|Dinka|Karin|Pegassi|Bravado|Ubermacht|Benefactor|Enus|Progen|Truffade|Ocelot|Pfister|Vapid|Declasse|Imponte|Coil|Maxwell|Annis|Gallivanter|Maibatsu|Nagasaki|Shitzu|Western|BMX|Fixter|Cruiser|Scorcher|Whippet|Endurex|Tri-Cycles|Principe|LCC)\b/i.test(String(l).trim());
}

function hintFromHeader(t) {
  if (/брюк|шорт|джоггер|джинс|бридж/i.test(t)) return "Legs";
  if (/обув|тапк|кросс|кед|ботин|туфл/i.test(t)) return "Shoes";
  if (/шляп|кепк|голов|бандан|шапк/i.test(t)) return "Hats";
  if (/маск/i.test(t)) return "Masks";
  if (/очк/i.test(t)) return "Glasses";
  if (/час/i.test(t)) return "Watches";
  if (/браслет/i.test(t)) return "Bracelets";
  if (/аксесс|цепоч|бабочк|галстук/i.test(t)) return "Accessories";
  if (/перчат/i.test(t)) return "Torsos";
  if (/сумк/i.test(t)) return "Bugs";
  if (/верхн|майк/i.test(t)) return "Tops";
  return null;
}

function parseDoc(text) {
  const lines = text.split(/\r?\n/);
  let premiumStart = -1, luxStart = -1, vehStart = lines.length;
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (premiumStart < 0 && /премиум\s*верхн/i.test(t)) premiumStart = i;
    if (luxStart < 0 && /люкс\s*магазин/i.test(t)) luxStart = i;
  }
  if (premiumStart < 0) premiumStart = 1060;
  if (luxStart < 0) luxStart = 1673;
  for (let i = luxStart; i < lines.length; i++) {
    if (isVehicleSection(lines[i])) { vehStart = i; break; }
  }

  function parseRange(from, to, tier) {
    const items = [];
    let pending = null;
    let componentHint = "Tops";
    for (let i = from; i < to; i++) {
      let l = lines[i].trim();
      if (!l) continue;
      if (isVehicleSection(l)) break;

      // Section headers only (exact short labels). \w is ASCII-only — use \p{L}.
      if (!/^\d+\./.test(l) && l.length < 36 && !/\$/.test(l) && !/^\d/.test(l) &&
          /^(верхн\p{L}*|брюки?|обувь|шляпа|аксессуары?|часы|очки|перчатки?|браслеты?|люкс\s*брюк\p{L}*|брюки?\s*премиум|люкс\s*обув\p{L}*|обувь\s*премиум|люкс\s*шляп\p{L}*|шляпа\s*премиум|люкс\s*очк\p{L}*|очки\s*премиум|аксессуары?\s*премиум|часы\s*премиум|браслет\p{L}*|перчатки?\s*премиум|майки\s*премиум|классич\p{L}*|премиум\s*верхн\p{L}*|люкс\s*магазин)$/iu.test(l)) {
        componentHint = hintFromHeader(l) || componentHint;
        pending = null;
        continue;
      }

      // "1. Name" — require a letter after the number so "1.500.000" stays a price.
      const numbered = l.match(/^\d+\.\s*(.*[A-Za-zА-Яа-яЁё].*)$/);
      if (numbered) l = numbered[1].trim();

      const priceOnly = /^[\d.\s,]+\$?$/.test(l) ? parsePrice(l) : 0;
      if (priceOnly > 0 && pending) {
        items.push({ name: pending, price: priceOnly, componentHint, tier });
        pending = null;
        continue;
      }

      // Same-line "Name 1.500.000" — trailing price must look like money (≥3 digits), not "Sport 2".
      const m = l.match(/^(.+?)\s+([\d.\s,]{3,})\s*\$?$/);
      if (m && /[A-Za-zА-Яа-яЁё]/.test(m[1]) && m[1].trim().length > 2) {
        const price = parsePrice(m[2]);
        if (price >= 100 && !/^[\d.\s,]+$/.test(m[1].trim())) {
          items.push({ name: m[1].trim(), price, componentHint, tier });
          pending = null;
          continue;
        }
      }

      if (!/^[\d.\s,]+\$?$/.test(l) && l.length > 2) pending = l;
    }
    return items;
  }

  return {
    classic: parseRange(0, premiumStart, "classic"),
    premium: parseRange(premiumStart, luxStart, "premium"),
    lux: parseRange(luxStart, vehStart, "lux"),
    meta: { premiumStart, luxStart, vehStart },
  };
}


module.exports={parseDoc};
