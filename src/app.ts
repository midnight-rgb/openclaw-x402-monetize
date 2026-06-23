import cors from "cors";
import express, { Router } from "express";
import morgan from "morgan";
import { loadConfig } from "./config.js";
import { toManifest } from "./manifest.js";
import { TransactionLogger } from "./logger.js";
import { executeEndpoint } from "./proxy.js";
import { mountStripeFallback } from "./stripe.js";
import { buildPaymentMiddleware } from "./x402.js";
import type { RuntimeConfig, WrappedHandler } from "./types.js";

function requireAdmin(config: RuntimeConfig): express.RequestHandler {
  return (req, res, next) => {
    if (!config.adminToken) {
      res.status(403).json({ error: "admin_token_not_configured" });
      return;
    }
    if (req.header("authorization") !== `Bearer ${config.adminToken}`) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    next();
  };
}

export function createApp(overrides: Partial<RuntimeConfig> = {}) {
  const config = loadConfig(overrides);
  const logger = new TransactionLogger(config.logPath);
  const app = express();
  const router = Router();

  app.disable("x-powered-by");
  app.use(cors({ exposedHeaders: ["X-PAYMENT-RESPONSE"] }));
  app.use(express.json({ limit: "2mb" }));
  app.use(morgan("tiny"));

  router.get("/health", (_req, res) => {
    res.json({ ok: true, service: "openclaw-x402-monetize" });
  });

  router.get("/manifest", (_req, res) => {
    res.json(toManifest(config));
  });

  mountStripeFallback(router, config, logger);

  app.use(router);
  app.use(buildPaymentMiddleware(config, logger));

  for (const endpoint of config.endpoints) {
    app[endpoint.method.toLowerCase() as "get"](endpoint.path, async (req, res) => {
      await executeEndpoint(endpoint, req, res, logger);
    });
  }

  app.post("/admin/reload", requireAdmin(config), (_req, res) => {
    res.status(202).json({
      ok: true,
      message: "Update OPENCLAW_X402_ENDPOINTS_JSON and restart the process to reload endpoints."
    });
  });

  return { app, config, logger };
}

export function wrapOpenClawHandler(handler: WrappedHandler): WrappedHandler {
  return async (req, res) => handler(req, res);
}

