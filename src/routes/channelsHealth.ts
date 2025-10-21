import { Router } from "express";
import { listAdapters } from "../adapters/registry";

const router = Router();

router.get("/health", async (_req, res) => {
  const adapters = listAdapters();
  const checks = [];
  for (const a of adapters) {
    try { checks.push({ channel: a.channel, ...(await a.health()) }); }
    catch (e:any) { checks.push({ channel: a.channel, ok: false, error: e.message }); }
  }
  res.json(checks);
});

export default router;
