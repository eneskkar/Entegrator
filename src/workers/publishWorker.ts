import { prisma } from "../prisma";
import { getAdapter } from "../adapters/registry";
import { computeNextRunAt } from "../utils/backoff";
import { withRateLimit } from "../utils/rateLimit";
import { Metrics } from "../metrics";

const BATCH = 5;

async function runWithTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: any;
  return await Promise.race([
    p,
    new Promise<T>((_, rej) => { timer = setTimeout(() => rej(new Error(`publish timeout ${ms}ms`)), ms); })
  ]).finally(() => clearTimeout(timer));
}

async function processOne(jobId: string) {
  const startedAt = Date.now();

  // RUNNING + attempts++
  const job = await prisma.job.update({
    where: { id: jobId },
    data: { status: "RUNNING", attempts: { increment: 1 } }
  });
  Metrics.inc("job_started_total", job.channel);

  try {
    const adapter = getAdapter(job.channel as any);
    const timeoutMs = (job.timeoutSec || 30) * 1000;

    // ---- İş tipine göre çalıştır -----------------------------------------
    if (job.type === "PUBLISH") {
      // publish -> remote ids döner (mock'ta da var)
      const result = await withRateLimit(job.channel, () =>
        runWithTimeout(adapter.publish!(job.payload), timeoutMs)
      );

      // link oluştur/güncelle
      if (job.productId) {
        await prisma.productChannelLink.upsert({
          where: { productId_channel: { productId: job.productId, channel: job.channel } } as any,
          update: {
            remoteProductId: result?.remoteProductId ?? undefined,
            remoteOfferId:   result?.remoteOfferId ?? undefined,
            status: "PUBLISHED",
            lastSyncAt: new Date(),
            lastError: null
          },
          create: {
            productId: job.productId,
            channel: job.channel,
            remoteProductId: result?.remoteProductId ?? null,
            remoteOfferId: result?.remoteOfferId ?? null,
            status: "PUBLISHED",
            lastSyncAt: new Date()
          }
        });
      }

    } else if (job.type === "PRICE") {
      // fiyat push
      await withRateLimit(job.channel, () =>
        runWithTimeout(adapter.pushPrice!(job.payload), timeoutMs)
      );
      if (job.productId) {
        await prisma.productChannelLink.update({
          where: { productId_channel: { productId: job.productId, channel: job.channel } } as any,
          data: {
            lastPrice: (job.payload as any)?.price ?? undefined,
            lastSyncAt: new Date()
          }
        });
      }

    } else if (job.type === "STOCK") {
      // stok push
      await withRateLimit(job.channel, () =>
        runWithTimeout(adapter.pushStock!(job.payload), timeoutMs)
      );
      if (job.productId) {
        await prisma.productChannelLink.update({
          where: { productId_channel: { productId: job.productId, channel: job.channel } } as any,
          data: {
            lastStock: (job.payload as any)?.stock ?? undefined,
            lastSyncAt: new Date()
          }
        });
      }

    } else {
      throw new Error(`unknown job type: ${job.type}`);
    }
    // ----------------------------------------------------------------------

    // başarı
    await prisma.job.update({
      where: { id: jobId },
      data: { status: "SUCCESS", lastError: null, lastDurationMs: Date.now() - startedAt }
    });
    Metrics.inc("job_success_total", job.channel);

  } catch (err: any) {
    // Bu noktada job.attempts, EN GÜNCEL (increment sonrası) değerdir
    const attempts = job.attempts;
    const failedAll = attempts >= job.maxAttempts;

    if (failedAll) {
      // dead-letter
      await prisma.job.update({
        where: { id: jobId },
        data: {
          status: "DEAD",
          lastError: String(err?.message ?? err),
          deadReason: String(err?.message ?? err),
          deadAt: new Date(),
          lastDurationMs: Date.now() - startedAt
        }
      });
      Metrics.inc("job_dead_total", job.channel);
    } else {
      // backoff ile tekrar denemek üzere sıraya al
      const nextAt = computeNextRunAt(attempts); // attempts: 1 -> base, 2 -> base*factor ...
      await prisma.job.update({
        where: { id: jobId },
        data: {
          status: "PENDING",
          nextRunAt: nextAt,
          lastError: String(err?.message ?? err),
          lastDurationMs: Date.now() - startedAt
        }
      });
      Metrics.inc("job_failed_total", job.channel);
      Metrics.inc("job_retry_total", job.channel);
    }
  }
}

export function startPublishWorker() {
  setInterval(async () => {
    try {
      const nowIso = new Date().toISOString();
      const jobs = await prisma.job.findMany({
        where: {
          status: "PENDING",
          OR: [{ nextRunAt: null }, { nextRunAt: { lte: new Date() } }]
        },
        orderBy: { createdAt: "asc" },
        take: BATCH
      });
      for (const j of jobs) await processOne(j.id);
    } catch {
      /* sessiz */
    }
  }, 1000);
}
