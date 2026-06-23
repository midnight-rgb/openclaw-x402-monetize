import "dotenv/config";
import { z } from "zod";
import type { MonetizedEndpoint, RuntimeConfig } from "./types.js";

export const DEFAULT_PAY_TO = "8rkrX7CxFaT1pYXDwUvh3ptGtCRy5PBg5TLHqfTzvun4";
export const SOLANA_MAINNET_CAIP2 = "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp";
export const SOLANA_DEVNET_CAIP2 = "solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1";
export const USDC_MAINNET_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const USDC_DEVNET_MINT = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";

const methodSchema = z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]);

const endpointSchema = z.object({
  id: z.string().min(1),
  method: methodSchema.default("POST"),
  path: z.string().startsWith("/"),
  description: z.string().min(1).default("Paid OpenClaw endpoint"),
  priceUsd: z.coerce.number().positive().default(0.01),
  targetUrl: z.string().url().optional(),
  timeoutMs: z.coerce.number().int().positive().default(30_000).optional(),
  tags: z.array(z.string()).default([]).optional()
});

const solanaAddressPattern = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

function readNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive number`);
  }
  return parsed;
}

function parseEndpoints(defaultPriceUsd: number): MonetizedEndpoint[] {
  const raw = process.env.OPENCLAW_X402_ENDPOINTS_JSON;
  if (!raw || raw.trim() === "" || raw.trim() === "[]") {
    return [
      {
        id: "echo",
        method: "POST",
        path: "/paid/echo",
        description: "Demo paid endpoint that echoes the request payload.",
        priceUsd: defaultPriceUsd,
        tags: ["demo", "openclaw"]
      }
    ];
  }

  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error("OPENCLAW_X402_ENDPOINTS_JSON must be an array");
  }

  return parsed.map((endpoint) => endpointSchema.parse(endpoint));
}

export function loadConfig(overrides: Partial<RuntimeConfig> = {}): RuntimeConfig {
  const defaultPriceUsd = readNumber("OPENCLAW_X402_PRICE_USD", 0.01);
  const payTo = process.env.OPENCLAW_X402_PAY_TO || DEFAULT_PAY_TO;

  if (!solanaAddressPattern.test(payTo)) {
    throw new Error("OPENCLAW_X402_PAY_TO must be a valid Solana address");
  }

  return {
    port: Number(process.env.PORT || 4020),
    payTo,
    defaultPriceUsd,
    network: process.env.OPENCLAW_X402_NETWORK || SOLANA_DEVNET_CAIP2,
    asset: process.env.OPENCLAW_X402_ASSET || USDC_DEVNET_MINT,
    facilitatorUrl: process.env.OPENCLAW_X402_FACILITATOR_URL || "https://x402.org/facilitator",
    logPath: process.env.OPENCLAW_X402_LOG_PATH || "transactions.jsonl",
    adminToken: process.env.OPENCLAW_X402_ADMIN_TOKEN,
    endpoints: parseEndpoints(defaultPriceUsd),
    stripeSecretKey: process.env.STRIPE_SECRET_KEY,
    stripePriceId: process.env.STRIPE_PRICE_ID,
    stripeSuccessUrl: process.env.STRIPE_SUCCESS_URL || "http://localhost:4020/pro/success",
    stripeCancelUrl: process.env.STRIPE_CANCEL_URL || "http://localhost:4020/pro/cancel",
    syncFacilitatorOnStart: process.env.OPENCLAW_X402_SYNC_FACILITATOR !== "false",
    ...overrides
  };
}
