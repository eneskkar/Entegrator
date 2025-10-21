import { Router } from "express";
import { getAdapter } from "../adapters/registry";
import type { Channel } from "../adapters/types";
import { resolveInternalCategory } from "../mapping/categoryResolver";
import { buildHints, ProductLike } from "../core/hints";
import { prisma } from "../prisma";
import { makeIdemKey } from "../utils/idempotency";
import { computePrice } from "../reprice/engine";

const router = Router();

/**
 * XML + product → internal → per-channel preparePayload → (errors yoksa) Job oluşturur
 */
router.post("/enqueue-auto", async (req, res) => {
  const { tenantId, xmlCategory, product, channels, productId } = req.body || {};
  if (!tenantId || !xmlCategory) return res.status(400).json({ error: "tenantId and xmlCategory are required" });

  const hints = buildHints((product || {}) as ProductLike);
  const { internalPath } = await resolveInternalCategory(tenantId, xmlCategory, hints);

  const chs: Channel[] = (Array.isArray(channels) && channels.length
    ? channels
    : ["trendyol","hepsiburada","n11","pttavm"]) as Channel[];

  const enqueued:any[] = [];
  const skipped:any[] = [];

  for (const ch of chs) {
    const adapter = getAdapter(ch);
    const map = await adapter.mapCategory(internalPath);
    const prep = await adapter.preparePayload!({ internalPath, channelCategoryId: map.channelCategoryId, product });

    if (prep.errors?.length) {
      skipped.push({ channel: ch, reason: "validation", errors: prep.errors });
      continue;
    }
    const body = { ...(prep.body || {}), ...(req.body?.debug ? { debug: req.body.debug } : {}) };
    const idk = makeIdemKey(tenantId, ch, body);

    // idempotent kontrol
    const exists = await prisma.job.findUnique({ where: { idempotencyKey: idk } });
    if (exists) {
      skipped.push({ channel: ch, reason: "duplicate", jobId: exists.id });
      continue;
    }

    const job = await prisma.job.create({
      data: {
        tenantId,
        type: "PUBLISH",
        channel: ch,
        status: "PENDING",
        attempts: 0,
        maxAttempts: 3,
        idempotencyKey: idk,
        payload: body,
        productId: productId ?? null
      }
    });
    enqueued.push({ channel: ch, jobId: job.id });
  }

  res.json({ internalPath, enqueued, skipped, autoHints: hints });
});

router.get("/jobs", async (req, res) => {
  const status = (req.query.status as string) || undefined;
  const where = status ? { status } : {};
  const jobs = await prisma.job.findMany({ where, orderBy: { createdAt: "desc" }, take: 50 });
  res.json(jobs);
});

router.get("/job/:id", async (req, res) => {
  const job = await prisma.job.findUnique({ where: { id: req.params.id } });
  if (!job) return res.status(404).json({ error: "not found" });
  res.json(job);
});

router.post("/retry/:id", async (req, res) => {
  const jobId = req.params.id;
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) return res.status(404).json({ error: "not found" });
  if (job.status !== "FAILED" && job.status !== "PENDING") {
    return res.status(400).json({ error: `job not retryable: status=${job.status}` });
  }
  const attempts = Math.min(job.attempts, job.maxAttempts);
  const maxAttempts = attempts + 2; // iki ek deneme hakkı ver
  const retried = await prisma.job.update({
    where: { id: jobId },
    data: { status: "PENDING", maxAttempts, lastError: null }
  });
  res.json({ ok: true, jobId: retried.id, attempts: retried.attempts, maxAttempts: retried.maxAttempts });
});

router.post("/resurrect/:id", async (req, res) => {
  const jobId = req.params.id;
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) return res.status(404).json({ error: "not found" });
  if (job.status !== "DEAD") {
    return res.status(400).json({ error: `job not dead: status=${job.status}` });
  }

  //debug.forceFail gibi simülasyon bayraklarını temizle
  const payload = { ...(job.payload as any) };
  if (payload?.debug) delete payload.debug;

  const updated = await prisma.job.update({
    where: { id: jobId },
    data: {
      status: "PENDING",
      attempts: 0,           
      maxAttempts: job.maxAttempts + 2,
      nextRunAt: null,
      lastError: null,
      deadAt: null,
      deadReason: null,
      payload,                
    }
  });
  res.json({ ok: true, jobId: updated.id });
});

// Price preview (opsiyonel)
router.post("/price/preview", async (req,res)=>{
  const { tenantId, channel, internalPath, base } = req.body || {};
  const r = await computePrice({ tenantId, channel, internalPath, base });
  res.json(r);
});

// Fiyat kuyruğa
router.post("/enqueue-price", async (req,res)=>{
  const { tenantId, productId, channels, newPrice, base, currency="TRY" } = req.body || {};
  if (!tenantId || !productId) return res.status(400).json({ error:"tenantId and productId required" });

  const chs = (channels?.length ? channels : ["trendyol"]) as any[];
  const out:any[] = [], skipped:any[] = [];

  for (const ch of chs) {
    const link = await prisma.productChannelLink.findUnique({ where:{ productId_channel:{ productId, channel: ch } } as any });
    if (!link) { skipped.push({ channel: ch, reason:"no_link" }); continue; }

    const price = newPrice ?? (await computePrice({ tenantId, channel: ch, base })).price;

    const adapter = getAdapter(ch);
    const body = adapter.pricePayload!({ remoteOfferId: link.remoteOfferId ?? undefined, remoteProductId: link.remoteProductId ?? undefined, price, currency });

    const idk = makeIdemKey(tenantId, ch, { type:"PRICE", productId, body });
    const exists = await prisma.job.findUnique({ where:{ idempotencyKey: idk } });
    if (exists) { skipped.push({ channel: ch, reason:"duplicate", jobId: exists.id }); continue; }

    const job = await prisma.job.create({
      data:{
        tenantId, type:"PRICE", channel: ch, status:"PENDING",
        attempts:0, maxAttempts:3, idempotencyKey:idk, payload: body, productId
      }
    });
    out.push({ channel: ch, jobId: job.id, price, currency });
  }
  res.json({ enqueued: out, skipped });
});

// Stok kuyruğa
router.post("/enqueue-stock", async (req,res)=>{
  const { tenantId, productId, channels, stock } = req.body || {};
  if (!tenantId || !productId) return res.status(400).json({ error:"tenantId and productId required" });
  if (typeof stock !== "number") return res.status(400).json({ error:"stock number required" });

  const chs = (channels?.length ? channels : ["trendyol"]) as any[];
  const out:any[] = [], skipped:any[] = [];

  for (const ch of chs) {
    const link = await prisma.productChannelLink.findUnique({ where:{ productId_channel:{ productId, channel: ch } } as any });
    if (!link) { skipped.push({ channel: ch, reason:"no_link" }); continue; }

    const adapter = getAdapter(ch);
    const body = adapter.stockPayload!({ remoteOfferId: link.remoteOfferId ?? undefined, remoteProductId: link.remoteProductId ?? undefined, stock });

    const idk = makeIdemKey(tenantId, ch, { type:"STOCK", productId, body });
    const exists = await prisma.job.findUnique({ where:{ idempotencyKey: idk } });
    if (exists) { skipped.push({ channel: ch, reason:"duplicate", jobId: exists.id }); continue; }

    const job = await prisma.job.create({
      data:{
        tenantId, type:"STOCK", channel: ch, status:"PENDING",
        attempts:0, maxAttempts:3, idempotencyKey:idk, payload: body, productId
      }
    });
    out.push({ channel: ch, jobId: job.id, stock });
  }
  res.json({ enqueued: out, skipped });
});

export default router;
