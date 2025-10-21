import { Router } from "express";
import { TrendyolLocalSchema } from "../providers/trendyol.local"; // test için
import { upsertChannelCategories, upsertCategoryAttributes } from "../bootstrap/channelSchema";
import { rebuildCategoryMap } from "../bootstrap/buildCategoryMap";

const router = Router();

router.post("/run", async (req, res) => {
  const { channel, mode } = req.body || {};
  if (!channel) return res.status(400).json({ error: "channel required" });

  // Şimdilik sadece trendyol local örnek
  const provider = new TrendyolLocalSchema();

  if (!mode || mode === "categories" || mode === "full") {
    await upsertChannelCategories(provider);
  }
  if (!mode || mode === "attributes" || mode === "full") {
    await upsertCategoryAttributes(provider);
  }
  if (!mode || mode === "map" || mode === "full") {
    await rebuildCategoryMap(provider.channel);
  }
  res.json({ ok: true, channel, mode: mode || "full" });
});

export default router;
