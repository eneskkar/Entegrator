// src/core/hints.ts
// Ürün benzeri bir objeden (title/description/attributes/variants) ipuçlarını çıkarır.
// Hiçbir yere bağlı değil; isteyen yer import edip kullanır.

export type ProductLike = {
  title?: string;
  description?: string;
  attributes?: Array<{ name?: string; key?: string; value?: any }>;
  variants?: Array<{
    attributes?: Array<{ name?: string; key?: string; value?: any }>;
    sku?: string;
    barcode?: string;
  }>;
};

function lowerTR(s: string) {
  return s.toLocaleLowerCase("tr-TR");
}

function textifyProduct(p: ProductLike): string {
  const parts: string[] = [];
  if (p.title) parts.push(p.title);
  if (p.description) parts.push(p.description);
  (p.attributes || []).forEach(a => parts.push(String(a.name ?? a.key ?? ""), String(a.value ?? "")));
  (p.variants || []).forEach(v =>
    (v.attributes || []).forEach(a => parts.push(String(a.name ?? a.key ?? ""), String(a.value ?? "")))
  );
  return lowerTR(parts.join(" "));
}

function hasAttr(p: ProductLike, re: RegExp): boolean {
  return (p.attributes || []).some(a => re.test(lowerTR(String(a.name ?? a.key ?? ""))) || re.test(lowerTR(String(a.value ?? ""))))
      || (p.variants || []).some(v =>
          (v.attributes || []).some(a => re.test(lowerTR(String(a.name ?? a.key ?? ""))) || re.test(lowerTR(String(a.value ?? ""))))
         );
}

/** Cep telefonu odaklı ipuçları */
export function buildPhoneHints(p: ProductLike) {
  const t = textifyProduct(p);
  const re = (s: string) => new RegExp(s, "i");

  const imei    = /(^|[^a-z])imei([^a-z]|$)/i.test(t) || hasAttr(p, re("\\bimei\\b"));
  const ram     = /\b(\d{1,2})\s*gb\s*ram\b/i.test(t) || hasAttr(p, re("\\bram\\b"));
  const storage = /\b(\d{2,3})\s*gb(?!\s*ram)\b/i.test(t) || hasAttr(p, re("hafıza|storage|kapasite"));
  const screen  = /(\d{1,2}(\.\d)?)\s*(inch|\"|inç)\b/i.test(t) || hasAttr(p, re("ekran|inch|inç"));
  const os      = /(android|ios|iphone|miui|one ui|hyperos)/i.test(t) || hasAttr(p, re("işletim sistemi|android|ios"));

  return { imei, ram, storage, screen, os };
}

/** Telefon aksesuarları için ipuçları (kılıf/ekran koruyucu vb.) */
export function buildPhoneAccessoryHints(p: ProductLike) {
  const t = textifyProduct(p);
  const compatibleBrand = /(uyumlu|compatible)\s*(marka|brand)?/i.test(t) || hasAttr(p, /compatible.*brand|uyumlu.*marka/i);
  const compatibleModel = /(uyumlu|compatible)\s*(model)?/i.test(t) || hasAttr(p, /compatible.*model|uyumlu.*model/i);
  const material        = /(silikon|deri|plastik|tpu|cam|film)/i.test(t) || hasAttr(p, /malzeme|material|tpu|silikon|deri|cam|film/i);
  const isCase          = /(kılıf|kapak|case|cover)/i.test(t);
  const isProtector     = /(ekran koruyucu|kırılmaz cam|cam film|tempered)/i.test(t);

  return { compatibleBrand, compatibleModel, material, isCase, isProtector };
}

/** Giyim (beden/renk/materyal) için basit ipuçları */
export function buildApparelHints(p: ProductLike) {
  const t = textifyProduct(p);
  const size    = /\b(xs|s|m|l|xl|xxl|3xl|32|34|36|38|40|42|44)\b/i.test(t) || hasAttr(p, /beden|size|numara/i);
  const color   = /(siyah|beyaz|kırmızı|mavi|yeşil|sar[ıi]|mor|lacivert|gri|pembe|kahverengi)/i.test(t) || hasAttr(p, /renk|color/i);
  const material= /(pamuk|cotton|polyester|viskon|yün|wool|keten|linen)/i.test(t) || hasAttr(p, /malzeme|material|fabric/i);
  const women   = /(kadın|kadin|woman|women|bay[an])/i.test(t);
  const men     = /(erkek|man|men|bay)/i.test(t);
  return { size, color, material, women, men };
}

/** Üst seviye jenerik ipuçları (her şeyde çalışır) */
export function buildGenericHints(p: ProductLike) {
  const t = textifyProduct(p);
  const brand   = /marka|brand|manufacturer|üretici/i.test(t) || hasAttr(p, /marka|brand|manufacturer|üretici/i);
  const barcode = /(\b97[89]\d{10}\b|\b\d{13}\b)/.test(t) || hasAttr(p, /barkod|barcode|ean|gtin/i);
  return { brand, barcode };
}

/** Tek giriş noktası: ürün tipine bakmadan hepsini dener, bulunanları döner */
export function buildHints(p: ProductLike) {
  return {
    ...buildGenericHints(p),
    ...buildPhoneHints(p),
    ...buildPhoneAccessoryHints(p),
    ...buildApparelHints(p),
  };
}
