import type { PaymentManifestEntry, RuntimeConfig } from "./types.js";

export function priceToUsdString(priceUsd: number): string {
  return `$${priceUsd.toFixed(2)}`;
}

export function usdToUsdcAtomicAmount(priceUsd: number): string {
  return Math.round(priceUsd * 1_000_000).toString();
}

export function toManifest(config: RuntimeConfig): { service: string; version: string; endpoints: PaymentManifestEntry[] } {
  return {
    service: "openclaw-x402-monetize",
    version: "1.0.0",
    endpoints: config.endpoints.map((endpoint) => ({
      ...endpoint,
      scheme: "exact",
      price: priceToUsdString(endpoint.priceUsd),
      network: config.network,
      pay_to: config.payTo,
      asset: config.asset,
      facilitator: config.facilitatorUrl
    }))
  };
}
