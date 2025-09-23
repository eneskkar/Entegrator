// src/routes/products.ts
import { Router } from "express";
import { prisma } from "../prisma";
import { Prisma } from "@prisma/client";

const router = Router();

/**
 * GET /products/:tenantId?search=&page=1&pageSize=20
 * Ürünleri variant’larıyla listeler (sayfalı)
 */
router.get("/:tenantId", async (req, res) => {
  try {
    const { tenantId } = req.params;

    const rawSearch = (req.query.search as string) ?? "";
    const search = rawSearch.trim();

    // sayfalama normalizasyonu
    const rawPage = Number(req.query.page ?? 1);
    const rawPageSize = Number(req.query.pageSize ?? 20);
    const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
    const pageSizeBase = Number.isFinite(rawPageSize) && rawPageSize > 0 ? Math.floor(rawPageSize) : 20;
    const pageSize = Math.min(pageSizeBase, 100);

    const where: Prisma.ProductWhereInput = {
      tenantId,
      ...(search
        ? {
            OR: [
              { name:  { contains: search, mode: Prisma.QueryMode.insensitive } },
              { brand: { contains: search, mode: Prisma.QueryMode.insensitive } },
              { variants: { some: { sku: { contains: search, mode: Prisma.QueryMode.insensitive } } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { variants: true },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.product.count({ where }),
    ]);

    res.json({ items, total, page, pageSize });
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e?.message || "products list error" });
  }
});

/**
 * PATCH /products/:tenantId/product/:productId
 * Body: { name?, brand? }
 */
router.patch("/:tenantId/product/:productId", async (req, res) => {
  try {
    const { tenantId, productId } = req.params;
    const { name, brand } = (req.body ?? {}) as { name?: string; brand?: string };

    const r = await prisma.product.updateMany({
      where: { id: productId, tenantId },
      data: {
        ...(typeof name === "string" && name.trim() ? { name: name.trim() } : {}),
        ...(typeof brand === "string" && brand.trim() ? { brand: brand.trim() } : {}),
      },
    });

    if (r.count === 0) return res.status(404).json({ error: "Product not found" });
    res.json({ ok: true, updated: r.count });
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e?.message || "product update error" });
  }
});

/**
 * PATCH /products/:tenantId/variant/:sku
 * Body: { price?, stock?, barcode?, attrs? }
 */
router.patch("/:tenantId/variant/:sku", async (req, res) => {
  try {
    const { tenantId, sku } = req.params;
    const { price, stock, barcode, attrs } = req.body ?? {};

    // tenant doğrulama
    const variant = await prisma.productVariant.findFirst({
      where: { sku },
      include: { product: { select: { tenantId: true } } },
    });
    if (!variant || variant.product.tenantId !== tenantId) {
      return res.status(404).json({ error: "Variant not found" });
    }

    // NaN guard
    const priceNum = price === undefined ? undefined : Number(price);
    const stockNum = stock === undefined ? undefined : Number(stock);

    const updated = await prisma.productVariant.update({
      where: { sku },
      data: {
        ...(priceNum !== undefined && Number.isFinite(priceNum) ? { price: priceNum } : {}),
        ...(stockNum !== undefined && Number.isFinite(stockNum) ? { stock: stockNum } : {}),
        ...(barcode !== undefined ? { barcode } : {}),
        ...(attrs !== undefined ? { attrs } : {}),
      },
    });

    res.json({ ok: true, variant: updated });
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e?.message || "variant update error" });
  }
});

/**
 * DELETE /products/:tenantId/product/:productId
 * Not: önce varyantlar, sonra ürünü siler.
 */
router.delete("/:tenantId/product/:productId", async (req, res) => {
  try {
    const { tenantId, productId } = req.params;

    // ürün bu tenant'a ait mi?
    const exists = await prisma.product.findFirst({ where: { id: productId, tenantId }, select: { id: true } });
    if (!exists) return res.status(404).json({ error: "Product not found" });

    await prisma.productVariant.deleteMany({ where: { productId } });
    await prisma.product.delete({ where: { id: productId } });

    res.json({ ok: true, deleted: 1 });
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e?.message || "product delete error" });
  }
});

/**
 * DELETE /products/:tenantId/variant/:sku
 */
router.delete("/:tenantId/variant/:sku", async (req, res) => {
  try {
    const { tenantId, sku } = req.params;

    const variant = await prisma.productVariant.findFirst({
      where: { sku },
      include: { product: { select: { id: true, tenantId: true } } },
    });
    if (!variant || variant.product.tenantId !== tenantId) {
      return res.status(404).json({ error: "Variant not found" });
    }

    await prisma.productVariant.delete({ where: { sku } });
    res.json({ ok: true, deleted: 1 });
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e?.message || "variant delete error" });
  }
});

/**
 * POST /products/:tenantId/bulk-delete
 * Body: { productIds?: string[], skus?: string[] }
 */
router.post("/:tenantId/bulk-delete", async (req, res) => {
  try {
    const { tenantId } = req.params;
    const { productIds = [], skus = [] } = (req.body ?? {}) as { productIds?: string[]; skus?: string[] };

    let deletedVariants = 0;
    let deletedProducts = 0;

    if (Array.isArray(skus) && skus.length) {
      // sadece bu tenant'a ait varyantları sil
      const toDelete = await prisma.productVariant.findMany({
        where: { sku: { in: skus } },
        include: { product: { select: { tenantId: true } } },
      });
      const skuList = toDelete.filter((v) => v.product.tenantId === tenantId).map((v) => v.sku);
      if (skuList.length) {
        const r = await prisma.productVariant.deleteMany({ where: { sku: { in: skuList } } });
        deletedVariants += r.count;
      }
    }

    if (Array.isArray(productIds) && productIds.length) {
      // önce varyantlar, sonra ürünler
      const belong = await prisma.product.findMany({
        where: { id: { in: productIds }, tenantId },
        select: { id: true },
      });
      const ids = belong.map((p) => p.id);
      if (ids.length) {
        await prisma.productVariant.deleteMany({ where: { productId: { in: ids } } });
        const r2 = await prisma.product.deleteMany({ where: { id: { in: ids } } });
        deletedProducts += r2.count;
      }
    }

    res.json({ ok: true, deletedProducts, deletedVariants });
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e?.message || "bulk delete error" });
  }
});

export default router;
