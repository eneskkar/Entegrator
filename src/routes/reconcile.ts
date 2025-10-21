import { Router } from "express";
import { prisma } from "../prisma";
import { getAdapter } from "../adapters/registry";

const router = Router();

router.get("/links", async (_req, res) => {
  const links = await prisma.productChannelLink.findMany({ orderBy: { updatedAt: "desc" }, take: 100 });
  res.json(links);
});

router.get("/logs", async (_req, res) => {
  const logs = await prisma.channelStatusLog.findMany({ orderBy: { fetchedAt: "desc" }, take: 100 });
  res.json(logs);
});

// Tek linki anında çek (manuel trigger)
router.post("/links/:id/pull", async (req, res) => {
  const id = req.params.id;
  const link = await prisma.productChannelLink.findUnique({ where: { id } });
  if (!link) return res.status(404).json({ error: "not found" });
  const adapter = getAdapter(link.channel as any);
  const resFetch = await adapter.fetchStatus!({ remoteProductId: link.remoteProductId ?? undefined, remoteOfferId: link.remoteOfferId ?? undefined });

  await prisma.channelStatusLog.create({
    data: {
      productId: link.productId,
      channel: link.channel,
      remoteProductId: link.remoteProductId ?? null,
      remoteOfferId: link.remoteOfferId ?? null,
      status: resFetch.status ?? null,
      price: resFetch.price ?? null,
      stock: resFetch.stock ?? null,
      rawJson: resFetch.raw ?? {}
    }
  });

  await prisma.productChannelLink.update({
    where: { id: link.id },
    data: {
      lastRemoteStatus: resFetch.status ?? null,
      lastPrice: resFetch.price ?? null,
      lastStock: resFetch.stock ?? null,
      lastSyncAt: new Date(),
      status: (resFetch.exists ? link.status : "FAILED"),
      lastError: resFetch.exists ? null : "Not found on channel"
    }
  });

  res.json({ ok: true });
});

export default router;
