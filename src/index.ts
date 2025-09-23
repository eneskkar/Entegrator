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
