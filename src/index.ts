import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth";
import channelRoutes from "./routes/channels";
import { connectPrisma, disconnectPrisma } from "./prisma";
//import trendyolRoutes from "./routes/trendyol";
import xmlRoutes from "./routes/xml";
import productRoutes from "./routes/products";
import shopRoutes from "./routes/shop";
import logsRoutes from "./routes/logs";
import mappingRoutes from "./routes/mapping";
import channelsHealthRoutes from "./routes/channelsHealth";
import publishRoutes from "./routes/publish";
import reconcileRoutes from "./routes/reconcile";
import { startPublishWorker } from "./workers/publishWorker";
import { startReconcileWorker } from "./workers/reconcileWorker";
import { Metrics } from "./metrics";
import bootstrapRoutes from "./routes/bootstrap";

const app = express();
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Routes
app.use("/auth", authRoutes);
app.use("/channels", channelRoutes);
//app.use("/trendyol", trendyolRoutes);
app.use("/xml", xmlRoutes);
app.use("/products", productRoutes);
app.use("/shop", shopRoutes);
app.use("/logs", logsRoutes);
app.use("/api/mapping", mappingRoutes);
app.use("/api/channels", channelsHealthRoutes);
app.use("/api/publish", publishRoutes);
app.use("/api/reconcile", reconcileRoutes);
app.get("/metrics", (_req, res) => {
  res.set("Content-Type", "text/plain; version=0.0.4");
  res.send(Metrics.export());
});
app.use("/api/bootstrap", bootstrapRoutes);


startPublishWorker();
startReconcileWorker();

const PORT = 4000;

async function start() {
  try {
    await connectPrisma();
    app.listen(PORT, () => {
      console.log(`Backend running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

process.on("SIGINT", async () => {
  await disconnectPrisma();
  process.exit(0);
});
process.on("SIGTERM", async () => {
  await disconnectPrisma();
  process.exit(0);
});

start();
