// src/adapters/shop.ts
import axios from "axios";
import type { MappedProduct } from "./types";

const SHOP_URL = process.env.SHOP_URL || "http://localhost:5050";
const SHOP_BATCH_SIZE = Number(process.env.SHOP_BATCH_SIZE || 100);

export async function shopHealth() {
  const { data } = await axios.get(`${SHOP_URL}/api/health`, { timeout: 5000 });
  return data;
}

export async function pushProductsToShop(products: MappedProduct[]) {
  const results: any[] = [];

  for (let i = 0; i < products.length; i += SHOP_BATCH_SIZE) {
    const batch = products.slice(i, i + SHOP_BATCH_SIZE);

    try {
      const { data } = await axios.post(`${SHOP_URL}/api/products`, batch, {
        timeout: 30000,
        // Büyük gövdelerde axios'un kendi limitlerine takılmayalım:
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      });
      results.push(...(data?.result ?? []));
    } catch (err: any) {
      // Bir batch fail olursa diğer batch'lere devam edelim ve loglayalım
      console.error(
        `[SHOP] Batch failed ${i}-${i + batch.length - 1}:`,
        err?.response?.status || err?.code || err?.message
      );
      results.push(
        ...batch.map((p) => ({
          name: p.name,
          status: "ERROR",
          variants: p.variants.map((v) => ({ sku: v.sku, status: "ERROR" })),
          message: err?.response?.data || err?.message || "shop batch error",
        }))
      );
    }
  }

  return results;
}
