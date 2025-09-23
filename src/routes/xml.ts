// src/routes/xml.ts
import { Router } from "express";
import axios from "axios";
import { prisma } from "../prisma";
import { parseXml, extractItems, normalizeItem, GuessMap } from "../services/xmlIngest";
import { pushProductsToShop } from "../adapters/shop";

const router = Router();

/**
 * POST /xml/ingest
 * Body: { tenantId, channelId, url, save?: boolean, push?: boolean }
 */
router.post("/ingest", async (req, res) => {
  try {
    const { tenantId, channelId, url, save = false, push = true } = req.body as {
      tenantId: string;
      channelId: string;
      url: string;
      save?: boolean;
      push?: boolean;
    };

    if (!tenantId || !channelId || !url) {
      return res.status(400).json({ error: "tenantId, channelId, url gerekli" });
    }

    // Kanal bilgisi
    const channel = await prisma.channel.findFirst({
      where: { id: channelId, tenantId },
    });
    if (!channel) return res.status(404).json({ error: "Channel not found" });

    // XML'i indir
    const resp = await axios.get(url, { responseType: "text", timeout: 30000 });
    const xml = resp.data as string;

    // Parse + extract + normalize
    const root = parseXml(xml);
    const rawItems = extractItems(root);
    const mapped = rawItems.map(normalizeItem).filter(Boolean) as GuessMap[];

    // (Opsiyonel) DB'ye yaz - Product + tek variant (SKU tekilleştirme dahil)
    let savedCount = 0;

    if (save && mapped.length) {
      // 1) Aynı SKU tekrarlarını ayıkla (son gelen kazanır)
      const bySku = new Map<string, GuessMap>();
      for (const m of mapped) bySku.set(m.sku, m);

      for (const m of bySku.values()) {
        // 2) Ürünü upsert et (variants yok)
        const product = await prisma.product.upsert({
          where: { tenantId_name: { tenantId, name: m.name } }, // composite unique önerilir
          update: { brand: m.brand || undefined },
          create: {
            tenantId,
            name: m.name,
            brand: m.brand || undefined,
          },
          select: { id: true }, // productId lazım
        });

        // 3) Varyantı global SKU’ya göre upsert et ve ürüne bağla
        await prisma.productVariant.upsert({
          where: { sku: m.sku }, // sku @unique olmalı
          update: {
            productId: product.id, // farklı üründeyse bile bu ürüne bağla
            price: m.price,
            stock: m.stock,
            barcode: m.barcode || undefined,
            attrs: m.attrs || undefined,
          },
          create: {
            productId: product.id,
            sku: m.sku,
            price: m.price,
            stock: m.stock,
            barcode: m.barcode || undefined,
            attrs: m.attrs || undefined,
          },
        });

        savedCount++;
      }
    }

    // Push (kanal tipine göre adapter seçimi)
    let pushResult: any = null;

    if (push && mapped.length) {
      // Ortak payload (MappedProduct[])
      const payload = mapped.map((m) => ({
        name: m.name,
        brand: m.brand,
        variants: [
          {
            sku: m.sku,
            barcode: m.barcode,
            price: m.price,
            stock: m.stock,
            currency: "TRY",
            attrs: m.attrs, // kategori/açıklama/görseller vs.
          },
        ],
      }));

      // type güvenliği açısından normalize edelim (SHOP / TRENDYOL bekleniyor)
      const type = (channel.type || "").toUpperCase();
      const BATCH = Number(process.env.PUSH_BATCH_SIZE || 100);

      if (type === "SHOP") {
        // Shop server kendi API’sine uygun sonucu dönecek
        pushResult = await pushProductsToShop(payload);
      }  else {
        throw new Error(`Desteklenmeyen kanal tipi: ${channel.type}`);
      }
    }

    res.json({
      ok: true,
      totalInXml: rawItems.length,
      normalized: mapped.length,
      saved: savedCount,
      pushed: Array.isArray(pushResult) ? pushResult.length : 0,
      sample: mapped.slice(0, 3),
    });
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e?.message || "xml ingest error" });
  }
});

router.get("/peek", async (req, res) => {
  try {
    const url = req.query.url as string;
    if (!url) return res.status(400).json({ error: "url gerekli ?url=..." });

    const resp = await axios.get(url, { responseType: "text", timeout: 30000 });
    const xml = resp.data as string;

    const root = parseXml(xml);
    const items = extractItems(root);

    if (!items.length) return res.json({ ok: true, count: 0, note: "ürün bulunamadı" });

    const first = items[0];
    res.json({
      ok: true,
      count: items.length,
      sampleKeys: Object.keys(first),
      sample: first,
    });
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e?.message || "peek error" });
  }
});

export default router;
