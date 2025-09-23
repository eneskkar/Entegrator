// src/routes/logs.ts
import { Router } from "express";
import { prisma } from "../prisma";

const router = Router();

/**
 * GET /logs/:tenantId/:channelId?sku=&take=50
 */
router.get("/:tenantId/:channelId", async (req, res) => {
  try {
    const { tenantId, channelId } = req.params;
    const sku = (req.query.sku as string) || undefined;
    const take = Math.min(Number(req.query.take || 50), 200);

    const logs = await prisma.syncLog.findMany({
      where: { tenantId, channelId, ...(sku ? { sku } : {}) },
      orderBy: { createdAt: "desc" },
      take,
    });

    res.json(logs);
  } catch (e: any) {
    console.error(e);
    res.status(500).json({ error: e?.message || "logs error" });
  }
});

export default router;
