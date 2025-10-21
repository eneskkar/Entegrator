import { normalizeCategory } from "./normalize";
import { tokenizeCategory, makeNgrams } from "./tokenizer";
import { jaccard, editDistance } from "./scorer";
import { loadTaxonomy } from "./taxonomy";

type Confidence = "HIGH" | "MEDIUM" | "LOW";

export async function matchInternalCategory(
  xmlCategory: string,
  productHints?: Record<string, any>
): Promise<{ normalized: string; internalPath: string; score: number; confidence: Confidence }> {
  const tax = await loadTaxonomy();
  const normalized = normalizeCategory(xmlCategory);
  const tokens = tokenizeCategory(normalized);
  const grams = makeNgrams(tokens, 3);
  const terms = [...tokens, ...grams];   

  // aday seti: tüm leaf kategoriler
  const leaves = tax.cats.filter(c => c.leaf);

  let best = { path: "", score: -1 };

  for (const leaf of leaves) {
    let score = 0;

    // 1) Tam ad eşleşmesi
    if (leaf.name.toLocaleLowerCase("tr-TR") === tokens.join(" ")) score += 50;

    // 2) Synonym
    for (const t of terms) {
  const syns = tax.synonyms.get(t);
  if (!syns) continue;
  const w = syns.filter(s => s.categoryId === leaf.id).map(s => s.weight);
  if (w.length) score += Math.max(...w); // aynı terimde en yüksek weight'i al
}

    // 3) Token overlap (Jaccard ~ 0..1) → *10 katsayı
    const leafTokens = tokenizeCategory(normalizeCategory(leaf.path));
    score += Math.round(jaccard(tokens, leafTokens) * 10) * 10;

    // 4) Yakın yazım (edit distance ≤ 2) — sadece tek token varsa uygula
    if (tokens.length === 1) {
      const d = editDistance(tokens[0], normalizeCategory(leaf.name));
      if (d <= 2) score += 5;
    }

    // 5) Üst kategori bağlamı: path segment eşleşmeleri başına +8
    const xmlSegments = normalized.split(">").map(s=>s.trim()).filter(Boolean);
    const leafSegments = normalizeCategory(leaf.path).split(">").map(s=>s.trim());
    const common = xmlSegments.filter(x => leafSegments.includes(x)).length;
    score += common * 8;

    // 6) Banned term cezası
    let bannedHit = false;
    if (tokens.length === 1) {                // <-- kritik: yalnızca tek sözcükte ceza
  for (const t of terms) {
    const bannedSet = tax.banned.get(t);
    if (bannedSet?.has(leaf.id)) { bannedHit = true; break; }
  }
}
if (bannedHit) score -= 100;

    // 7) Hint attributes (productHints)
    const hints = tax.hints.get(leaf.id) ?? [];
    for (const h of hints) {
      if (productHints && productHints[h.key]) score += h.weight;
    }

    if (score > best.score) best = { path: leaf.path, score };
  }

  const confidence: Confidence = best.score >= 80 ? "HIGH" : best.score >= 60 ? "MEDIUM" : "LOW";
  return { normalized, internalPath: best.path, score: best.score, confidence };
}
