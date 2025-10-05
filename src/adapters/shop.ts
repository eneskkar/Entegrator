// src/adapters/shop.ts
import axios from "axios";
import type { MappedProduct } from "./types";

const SHOP_URL = process.env.SHOP_URL || "http://localhost:4001";
const SHOP_BATCH_SIZE = Number(process.env.SHOP_BATCH_SIZE || 100);

/** Sağlık kontrolü */
export async function shopHealth() {
  const { data } = await axios.get(`${SHOP_URL}/healthz`, { timeout: 5000 });
  return data;
}

/** p için güvenli productId üret (opsiyonel alanlara any ile bak) */
function getProductId(p: MappedProduct): string {
  const a = p as any;
  return String(
    a.id ??
      a.productId ??
      a.slug ??
      a.skuBase ??
      // isim + ilk sku fallback
      `${p.name}-${p.variants?.[0]?.sku ?? "no-sku"}`
  );
}

/** Entegratörden Shop'a push (tenantId zorunlu) */
export async function pushProductsToShop(tenantId: string, products: MappedProduct[]) {
  const results: any[] = [];

  for (let i = 0; i < products.length; i += SHOP_BATCH_SIZE) {
    const batch = products.slice(i, i + SHOP_BATCH_SIZE);

    const body = {
      tenantId,
      items: batch.map((p) => {
        // p.attrs gibi ürün-level alanlar tipte yoksa da sorun değil;
        // varyant attrs'ları mevcutsa onları gönderiyoruz.
        const variants = (p.variants ?? []).map((v) => ({
          sku: v.sku,
          price: v.price,
          stock: v.stock,
          attrs: (v as any).attrs ?? null,
        }));

        return {
          productId: getProductId(p),
          name: p.name,
          variants,
        };
      }),
    };

    try {
      const { data } = await axios.post(`${SHOP_URL}/shop/batch`, body, {
        timeout: 30000,
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      });
      const ok = Array.isArray(data?.results) ? data.results : [];
      results.push(...ok);
    } catch (err: any) {
      console.error(
        `[SHOP] Batch failed ${i}-${i + batch.length - 1}:`,
        err?.response?.status || err?.code || err?.message
      );
      results.push(
        ...batch.map((p) => ({
          name: p.name,
          status: "ERROR",
          variants: (p.variants ?? []).map((v) => ({ sku: v.sku, status: "ERROR" })),
          message: err?.response?.data || err?.message || "shop batch error",
        }))
      );
    }
  }

  return results;
}
