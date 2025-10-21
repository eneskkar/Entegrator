import { prisma } from "../prisma";
import { getAdapter } from "../adapters/registry";

const BATCH = 10;
const INTERVAL_MS = 5000; // 5 sn’de bir mini tarama

async function processLink(linkId: string) {
  const link = await prisma.productChannelLink.findUnique({ where: { id: linkId } });
  if (!link) return;
  const adapter = getAdapter(link.channel as any);
  if (!adapter.fetchStatus) return;

  const res = await adapter.fetchStatus({ remoteProductId: link.remoteProductId ?? undefined, remoteOfferId: link.remoteOfferId ?? undefined });

  // Logla
  await prisma.channelStatusLog.create({
    data: {
      productId: link.productId,
      channel: link.channel,
      remoteProductId: link.remoteProductId ?? null,
      remoteOfferId: link.remoteOfferId ?? null,
      status: res.status ?? null,
      price: res.price ?? null,
      stock: res.stock ?? null,
      rawJson: res.raw ?? {}
    }
  });

  // Link'i güncelle
  await prisma.productChannelLink.update({
    where: { id: link.id },
    data: {
      lastRemoteStatus: res.status ?? null,
      lastPrice: res.price ?? null,
      lastStock: res.stock ?? null,
      lastSyncAt: new Date(),
      status: (res.exists ? link.status : "FAILED"),
      lastError: res.exists ? null : "Not found on channel"
    }
  });
}

export function startReconcileWorker() {
  setInterval(async () => {
    try {
      // Yayınlanmış/draft olan bağları tarayalım
      const links = await prisma.productChannelLink.findMany({
        where: { status: { in: ["PUBLISHED", "DRAFT"] } },
        orderBy: { updatedAt: "asc" },
        take: BATCH
      });
      for (const l of links) {
        await processLink(l.id);
      }
    } catch (_e) { /* sessiz */ }
  }, INTERVAL_MS);
}
