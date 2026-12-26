const express = require("express");
const http = require("http");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const env = require("./config/env");
const { connectDB } = require("./config/db");

const authRoutes = require("./modules/auth/auth.routes");
const caseRoutes = require("./modules/cases/cases.routes");
const publicRoutes = require("./modules/cases/public.routes");
const unitRoutes = require("./modules/units/units.routes");
const handoffRoutes = require("./modules/handoffs/handoffs.routes");
const triageRoutes = require("./modules/triage/triage.routes");
const demoRoutes = require("./modules/demo/demo.routes");
const aiRoutes = require("./modules/ai/ai.routes");
const { initSockets } = require("./sockets");
const { startTimer } = require("./modules/timer/timer.service");

async function main() {
  await connectDB();

  const app = express();
  app.use(helmet());
  app.use(cors({
    origin: '*', // Allow all origins for development
    credentials: true,
  }));
  app.use(express.json({ limit: "2mb" }));
  app.use(morgan("dev"));

  app.get("/health", (_req, res) => res.json({ ok: true, name: "Hello Police API" }));

  app.use("/api/auth", authRoutes);
  app.use("/api/cases", caseRoutes);
  app.use("/api/public", publicRoutes);
  app.use("/api/units", unitRoutes);
  app.use("/api/handoffs", handoffRoutes);
  app.use("/api/triage", triageRoutes);
  app.use("/api/demo", demoRoutes);
  app.use("/api/ai", aiRoutes);


  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    res.status(status).json({ error: err.message, code: err.code });
  });

  const server = http.createServer(app);
  initSockets(server);
  startTimer();
  server.listen(env.PORT, () => console.log(`[server] listening on ${env.PORT}`));
}

main().catch((e) => { console.error(e); process.exit(1); });