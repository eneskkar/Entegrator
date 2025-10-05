import { Router } from "express";
import { prisma } from "../prisma";
import { shopHealth, pushProductsToShop } from "../adapters/shop";
import type { MappedProduct } from "../adapters/trendyol";

const router = Router();

router.get("/health", async (_req, res) => {
  try {
    const data = await shopHealth();
    res.json(data);
  } catch (e:any) {
    res.status(500).json({ error: e?.message || "shop health error" });
  }
});

router.post("/push", async (req, res) => {
  try {
    const { tenantId, channelId, products } = req.body as {
      tenantId: string; channelId: string; products: MappedProduct[];
    };
    if (!tenantId || !channelId || !Array.isArray(products)) {
      return res.status(400).json({ error: "tenantId, channelId, products gerekli" });
    }

    const result = await pushProductsToShop(tenantId, products);

    // Trendyol’dakiyle aynı desen: SyncLog yaz
    const ops: Promise<any>[] = [];
    for (const p of result) {
      for (const v of p.variants) {
        ops.push(prisma.syncLog.create({
          data: {
            tenantId, channelId,
            sku: (v as any).sku,
            status: (v as any).status ?? "SUCCESS",
            message: (v as any).message ?? null
          }
        }));
      }
    }
    await Promise.all(ops);

    res.json({ ok: true, pushed: result.length, result });
  } catch (e:any) {
    res.status(500).json({ error: e?.message || "shop push error" });
  }
});

export default router;
