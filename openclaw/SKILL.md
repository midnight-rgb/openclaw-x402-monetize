---
name: openclaw-x402-monetize
description: "Monetize OpenClaw skills and HTTP tools with x402-paid endpoints."
version: 1.0.0
status: local-ready
listing: blocked-pending-leo-approval
---

# OpenClaw x402 Monetize

Use this skill when an OpenClaw tool, agent endpoint, or existing HTTP API should require an x402 payment before execution.

## What It Provides

- `GET /manifest` discovery for agents that want to price the call before attempting payment.
- HTTP 402 payment instructions on unpaid calls.
- Solana USDC settlement metadata with the OpenClaw wallet as `payTo`.
- Configurable per-endpoint pricing, defaulting to `$0.01`.
- Transaction event logging to JSONL.
- Stripe subscription fallback at `POST /stripe/checkout` for the `$29/mo` Pro tier.

## Run

```bash
npm install
npm run build
npm start
```

## Configure Endpoints

Set `OPENCLAW_X402_ENDPOINTS_JSON` to an array:

```json
[
  {
    "id": "web-fetch",
    "method": "POST",
    "path": "/paid/web-fetch",
    "description": "Paid web fetch wrapper",
    "priceUsd": 0.01,
    "targetUrl": "http://localhost:8787/web-fetch"
  }
]
```

Calls to `/paid/web-fetch` return HTTP 402 until the caller retries with a valid `X-PAYMENT` header. After settlement, the request is proxied to `targetUrl`.

## Required Environment

- `OPENCLAW_X402_PAY_TO`: Solana wallet receiving USDC.
- `OPENCLAW_X402_NETWORK`: CAIP-2 Solana network, defaults to devnet because the public facilitator currently advertises devnet Solana.
- `OPENCLAW_X402_ASSET`: USDC mint, defaults to devnet USDC.
- `OPENCLAW_X402_FACILITATOR_URL`: defaults to `https://x402.org/facilitator`.
- `STRIPE_SECRET_KEY` and `STRIPE_PRICE_ID`: optional subscription fallback.

## Listing Status

Do not list publicly on ClawHub, LobeHub, VoltAgent, X, or any public marketplace until Leo explicitly approves listing.
