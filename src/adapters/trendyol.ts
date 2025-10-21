import type { ChannelAdapter, MapCategoryResult, MappedProduct } from "./types";
import { resolveChannelCategoryId } from "../mapping/categoryMapResolver";
import { resolveChannelAttributes } from "../mapping/attributeResolver";
import crypto from "crypto";

function wait(ms:number){ return new Promise(r=>setTimeout(r,ms)); }

function hashToRange(key:string, min:number, max:number){
  let h=0; for(const c of key) h=(h*31 + c.charCodeAt(0))|0;
  const r = Math.abs(h % (max-min+1)) + min;
  return r;
}

function normalizeCategory(raw?: string) {
  if (!raw) return { path: "", parts: [] as string[] };

  const parts = raw
    .split(/>|\/|,|;|\|/g)              // ayırıcılar
    .map(s => s.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .map(s => (s.length > 1 ? s[0].toUpperCase() + s.slice(1) : s.toUpperCase()));

  const rename: Record<string, string> = {
    "Aksesuar Hediye": "Aksesuar & Hediyelik",
    "Aksesuar Hediyelik": "Aksesuar & Hediyelik",
    "Canta": "Çanta",
  };

  const mapped = parts.map(p => rename[p] ?? p);
  return { path: mapped.join(" > "), parts: mapped };
}

// ✅ DIKKAT: named export şart!
export function applyCategoryNormalization(products: MappedProduct[]): MappedProduct[] {
  return products.map(p => ({
    ...p,
    variants: p.variants.map(v => {
      const norm = normalizeCategory(v.attrs?.categoryPath);
      return {
        ...v,
        attrs: {
          ...(v.attrs ?? {}),
          categoryPathNormalized: norm.path,
          categories: norm.parts,
        },
      };
    }),
  }));
}



export const TrendyolAdapter: ChannelAdapter = {
  channel: "trendyol",
  async health() {
    // Gerçek çağrı yerine basit cevap
    return { ok: true, info: { name: "Trendyol", mode: "dev" } };
  },
  async mapCategory(internalPath: string): Promise<MapCategoryResult> {
    const { channelCategoryId, source } = await resolveChannelCategoryId(internalPath, "trendyol");
    return { channel: "trendyol", channelCategoryId, source };
  },

  async preparePayload({ internalPath, channelCategoryId, product }) {
    // Attribute eşleme
    const { attributes, errors, requiredCount, coveredCount } =
      await resolveChannelAttributes({
        internalPath,
        channel: "trendyol",
        channelCategoryId,
        product
      });

    // Burada gerçek ürün body’sini (title, description, images, variants vs.) oluşturacağız.
    // Şimdilik minimal demo:
    const body = {
      categoryId: channelCategoryId,
      attributes,
      meta: { requiredCount, coveredCount }
    };
    return { body, errors };
  },
  async publish(body:any){
    // Burada gerçek API çağrısı yerine mock yapıyoruz
    if (process.env.SIM_FAIL === "1" && (jobBodyDebug(body)?.forceFail)) {
      throw new Error("Simulated failure");
    }
    function jobBodyDebug(b:any){ return (b && b.debug) || {}; }
    await wait(200); // ağ gecikmesi simülasyonu
    const hash = crypto.createHash("md5").update(JSON.stringify(body)).digest("hex").slice(0,8);
    return {
      remoteProductId: `TY-P-${hash}`,
      remoteOfferId:   `TY-O-${hash}`
    };
  },
  async fetchStatus({ remoteProductId, remoteOfferId }){
    // Mock: deterministik bir “durum/stock/price” üret
    const key = (remoteOfferId || remoteProductId || "TY-DEV");
    const stock = hashToRange(key, 0, 50);
    const price = hashToRange(key, 1000, 3999);
    const exists = true;
    const status = stock === 0 ? "PASSIVE" : "ACTIVE";
    return { exists, status, stock, price, raw: { key } };
  },

  pricePayload({ remoteOfferId, remoteProductId, price, currency }) {
    return { offerId: remoteOfferId, productId: remoteProductId, price, currency };
  },
  stockPayload({ remoteOfferId, remoteProductId, stock }) {
    return { offerId: remoteOfferId, productId: remoteProductId, stock };
  },
  async pushPrice(body:any){ await wait(120); return { ok:true }; },
  async pushStock(body:any){ await wait(120); return { ok:true }; },

  
};

