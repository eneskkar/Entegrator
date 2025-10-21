import { Router } from "express";
import { resolveInternalCategory } from "../mapping/categoryResolver";
import { loadTaxonomy } from "../core/taxonomy";
import { prisma } from "../prisma";
import { buildHints, ProductLike } from "../core/hints";
import { getAdapter, listAdapters } from "../adapters/registry";
import type { Channel } from "../adapters/types";


const router = Router();

router.get("/health", async (req, res) => {
  const tax = await loadTaxonomy();
  res.json({
    categories: tax.cats.length,
    synonymTerms: tax.synonyms.size,
    bannedTerms: tax.banned.size
  });
});

router.post("/resolve", async (req, res) => {
  const { tenantId, xmlCategory, productHints } = req.body || {};
  if (!tenantId || !xmlCategory) return res.status(400).json({ error: "tenantId and xmlCategory are required" });

  const result = await resolveInternalCategory(tenantId, xmlCategory, productHints);
  res.json(result);
});

// (opsiyonel) son 100 log
router.get("/logs", async (_req, res) => {
  const logs = await prisma.autoMappingLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  res.json(logs);
});

router.post("/resolve-auto", async (req, res) => {
  const { tenantId, xmlCategory, product } = req.body || {};
  if (!tenantId || !xmlCategory) {
    return res.status(400).json({ error: "tenantId and xmlCategory are required" });
  }
  const hints = buildHints((product || {}) as ProductLike);
  const result = await resolveInternalCategory(tenantId, xmlCategory, hints);
  res.json({ ...result, autoHints: hints });
});

/** Internal path ver → tüm kanallara kategori ID'lerini döndür */
router.post("/resolve-channels", async (req, res) => {
  const { internalPath, channels } = req.body || {};
  if (!internalPath) return res.status(400).json({ error: "internalPath required" });

  const list: Channel[] = Array.isArray(channels) && channels.length
    ? channels
    : (["trendyol","hepsiburada","n11","pttavm"] as Channel[]);

  const results = [];
  for (const ch of list) {
    const adapter = getAdapter(ch);
    try {
      results.push(await adapter.mapCategory(internalPath));
    } catch (e:any) {
      results.push({ channel: ch, error: e.message });
    }
  }
  res.json({ internalPath, results });
});

/** XML kategori + ürün → önce internal resolve, sonra kanallar */
router.post("/resolve-auto-channels", async (req, res) => {
  const { tenantId, xmlCategory, product, channels } = req.body || {};
  if (!tenantId || !xmlCategory) {
    return res.status(400).json({ error: "tenantId and xmlCategory are required" });
  }
  const hints = buildHints((product || {}) as ProductLike);
  const { internalPath, score, confidence } =
    await resolveInternalCategory(tenantId, xmlCategory, hints);

  const list: Channel[] = Array.isArray(channels) && channels.length
    ? channels
    : (["trendyol","hepsiburada","n11","pttavm"] as Channel[]);

  const perChannel = [];
  for (const ch of list) {
    const adapter = getAdapter(ch);
    try {
      perChannel.push(await adapter.mapCategory(internalPath));
    } catch (e:any) {
      perChannel.push({ channel: ch, error: e.message });
    }
  }
  res.json({ internalPath, mapping: { score, confidence }, perChannel, autoHints: hints });
});

router.post("/prepare-payload", async (req, res) => {
  const { tenantId, xmlCategory, product, channels } = req.body || {};
  if (!tenantId || !xmlCategory) return res.status(400).json({ error: "tenantId and xmlCategory are required" });

  const hints = buildHints((product || {}) as ProductLike);
  const { internalPath } = await resolveInternalCategory(tenantId, xmlCategory, hints);

  const chList: any[] = Array.isArray(channels) && channels.length
    ? channels : ["trendyol","hepsiburada","n11","pttavm"];

  const results = [];
  for (const ch of chList) {
    const adapter = getAdapter(ch);
    // 1) kategori id
    const map = await adapter.mapCategory(internalPath);
    // 2) attribute map + body
    const prep = await adapter.preparePayload?.({ internalPath, channelCategoryId: map.channelCategoryId, product });
    results.push({ channel: ch, category: map, payload: prep?.body, errors: prep?.errors || [] });
  }
  res.json({ internalPath, results, autoHints: hints });
});

export default router;
