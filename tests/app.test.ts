import { describe, expect, it } from "vitest";
import request from "supertest";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../src/app.js";
import { DEFAULT_PAY_TO, SOLANA_DEVNET_CAIP2, USDC_DEVNET_MINT } from "../src/config.js";

async function testApp() {
  const dir = await mkdtemp(join(tmpdir(), "openclaw-x402-"));
  return createApp({
    logPath: join(dir, "transactions.jsonl"),
    syncFacilitatorOnStart: true,
    endpoints: [
      {
        id: "echo",
        method: "POST",
        path: "/paid/echo",
        description: "Demo paid endpoint",
        priceUsd: 0.01,
        tags: ["demo"]
      }
    ],
    payTo: DEFAULT_PAY_TO,
    network: SOLANA_DEVNET_CAIP2,
    asset: USDC_DEVNET_MINT
  }).app;
}

describe("openclaw x402 monetize app", () => {
  it("serves a discovery manifest", async () => {
    const app = await testApp();
    const res = await request(app).get("/manifest").expect(200);

    expect(res.body.endpoints).toHaveLength(1);
    expect(res.body.endpoints[0]).toMatchObject({
      id: "echo",
      method: "POST",
      path: "/paid/echo",
      price: "$0.01",
      pay_to: DEFAULT_PAY_TO,
      asset: USDC_DEVNET_MINT
    });
  });

  it("returns HTTP 402 instructions for unpaid paid endpoints", async () => {
    const app = await testApp();
    const res = await request(app).post("/paid/echo").send({ hello: "world" }).expect(402);

    expect(res.body).toMatchObject({
      x402Version: expect.any(Number),
      accepts: expect.any(Array)
    });
    expect(res.body.accepts[0]).toMatchObject({
      scheme: "exact",
      network: SOLANA_DEVNET_CAIP2,
      payTo: DEFAULT_PAY_TO
    });
  });

  it("returns a clear Stripe fallback response when Stripe is not configured", async () => {
    const app = await testApp();
    const res = await request(app).post("/stripe/checkout").send({}).expect(503);
    expect(res.body.error).toBe("stripe_not_configured");
  });
});
