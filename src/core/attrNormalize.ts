import { removeDiacritics, collapseSpaces } from "../utils/turkish";

export function normalizeAttrName(raw: string) {
  const s = collapseSpaces(removeDiacritics((raw||"").toLocaleLowerCase("tr-TR")));
  return s
    .replace(/\bözellik(leri)?\b/g, "")
    .replace(/\b(bilgi|secenek|deger|değer)\b/g, "")
    .trim();
}

const COLOR_MAP: Record<string,string> = {
  "siyah":"BLACK","black":"BLACK","koyugri":"GRAY","gri":"GRAY","gray":"GRAY",
  "mavi":"BLUE","lacivert":"NAVY","kirmizi":"RED","kırmızı":"RED","beyaz":"WHITE",
  "yesil":"GREEN","yeşil":"GREEN","mor":"PURPLE","pembe":"PINK","turuncu":"ORANGE","bej":"BEIGE","kahverengi":"BROWN"
};

export function normalizeAttrValue(normalizedAttr: string, rawValue: string) {
  const v = collapseSpaces(removeDiacritics((rawValue||"").toLocaleLowerCase("tr-TR")));
  if (normalizedAttr === "color") {
    // renk sözlüğü
    for (const k of Object.keys(COLOR_MAP)) if (v.includes(k)) return COLOR_MAP[k];
  }
  if (normalizedAttr === "size") {
    // basit beden normalizasyonu
    const m = v.match(/\b(x{0,2}l|[s|m]|xs|xxl|3xl|\d{2})\b/);
    if (m) return m[0].toUpperCase();
  }
  if (normalizedAttr === "brand") {
    return v.toUpperCase();
  }
  return v;
}
