import express from "express";
import path from "node:path";
import { createServer as createViteServer } from "vite";
import { config } from "./src/server/config";
import { chatRouter } from "./src/server/routes/chat";
import { googleRouter } from "./src/server/routes/google";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(express.json({ limit: "64kb" }));
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });

  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.use("/api", chatRouter);
  app.use(googleRouter);
  return app;
}

async function start() {
  const app = createApp();

  if (!config.isProd) {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => res.sendFile(path.join(distPath, "index.html")));
  }

  app.listen(config.port, "0.0.0.0", () => {
    console.log(`MindSpace listening on http://localhost:${config.port} (${config.isProd ? "production" : "development"})`);
  });
}

// Only start listening when run directly, so tests can import createApp().
if (process.argv[1] && /server\.(ts|cjs|js)$/.test(process.argv[1])) {
  start();
}
