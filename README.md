# OpenClaw x402 Monetize

OpenClaw-native TypeScript wrapper that turns existing skills or HTTP tools into x402-paid endpoints.

## What it does

The service exposes a discovery manifest at `GET /manifest`, returns HTTP 402 payment instructions for unpaid calls, verifies and settles paid calls through the x402 public facilitator, then runs or proxies the underlying endpoint. It defaults to `$0.01` per call, Solana devnet USDC, and the OpenClaw wallet `8rkrX7CxFaT1pYXDwUvh3ptGtCRy5PBg5TLHqfTzvun4`.

It also logs payment and proxy events to JSONL and includes a Stripe subscription fallback endpoint for a `$29/mo` Pro tier.

## How to buy / use

Local usage is ready. Public listings are blocked until Leo approves.

```bash
npm install
cp .env.example .env
npm run build
npm start
```

Then:

```bash
curl http://localhost:4020/manifest
curl -i -X POST http://localhost:4020/paid/echo -H "Content-Type: application/json" -d '{"hello":"world"}'
```

The second command returns HTTP 402 with x402 payment requirements. A caller retries with a valid `X-PAYMENT` header to execute the paid endpoint.

## Configure Paid Endpoints

Set `OPENCLAW_X402_ENDPOINTS_JSON`:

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

When `targetUrl` is omitted, the endpoint behaves as a local echo demo. When present, the request is proxied after x402 settlement.

## Environment Variables

| Name | Default | Notes |
|---|---:|---|
| `PORT` | `4020` | HTTP port |
| `OPENCLAW_X402_PAY_TO` | OpenClaw Solana wallet | USDC destination |
| `OPENCLAW_X402_PRICE_USD` | `0.01` | Default per-call price |
| `OPENCLAW_X402_NETWORK` | Solana devnet CAIP-2 | Public facilitator currently advertises devnet Solana |
| `OPENCLAW_X402_ASSET` | Devnet USDC mint | SPL token mint |
| `OPENCLAW_X402_FACILITATOR_URL` | `https://x402.org/facilitator` | Public facilitator |
| `OPENCLAW_X402_LOG_PATH` | `transactions.jsonl` | Revenue/payment event log |
| `OPENCLAW_X402_ENDPOINTS_JSON` | demo echo endpoint | Endpoint list |
| `STRIPE_SECRET_KEY` | unset | Stripe fallback |
| `STRIPE_PRICE_ID` | unset | Subscription price ID |

## Stripe Fallback

`POST /stripe/checkout` creates a subscription checkout session when `STRIPE_SECRET_KEY` and `STRIPE_PRICE_ID` are configured. Leave these unset for local x402-only testing.

## Tech Stack

TypeScript, Express, `@x402/core`, `@x402/express`, `@x402/svm`, Solana web3.js, Stripe SDK, Vitest.

## Test Status

- `npm test`: local manifest, HTTP 402 unpaid flow, and Stripe fallback tests.
- Live x402 settlement requires a real Solana wallet payment and public facilitator availability. Switch `OPENCLAW_X402_NETWORK` and `OPENCLAW_X402_ASSET` to mainnet when the public facilitator advertises Solana mainnet support.

## License

MIT
