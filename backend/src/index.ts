import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { prisma } from "./db";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

// Routes
import authRoutes from "./routes/auth";
import eventsRoutes from "./routes/events";
import invitationsRoutes from "./routes/invitations";
import votesRoutes from "./routes/votes";

app.use("/api/auth", authRoutes);
app.use("/api/events", eventsRoutes);
app.use("/api/invitations", invitationsRoutes);
app.use("/api/votes", votesRoutes);

// Error handling
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: "Internal Server Error" });
});

const PORT = process.env.PORT || 3000;

async function start() {
  await prisma.$connect();
  console.log("🚀 PlanOn API server running on port", PORT);

  app.listen(PORT, async () => {
    console.log("✅ Database connected successfully");
  });
}

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});

start();
