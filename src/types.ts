import type { Request, Response } from "express";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface MonetizedEndpoint {
  id: string;
  method: HttpMethod;
  path: string;
  description: string;
  priceUsd: number;
  targetUrl?: string;
  timeoutMs?: number;
  tags?: string[];
}

export interface RuntimeConfig {
  port: number;
  payTo: string;
  defaultPriceUsd: number;
  network: string;
  asset: string;
  facilitatorUrl: string;
  logPath: string;
  adminToken?: string;
  endpoints: MonetizedEndpoint[];
  stripeSecretKey?: string;
  stripePriceId?: string;
  stripeSuccessUrl: string;
  stripeCancelUrl: string;
  syncFacilitatorOnStart: boolean;
}

export interface PaymentManifestEntry extends MonetizedEndpoint {
  scheme: "exact";
  price: string;
  network: string;
  pay_to: string;
  asset: string;
  facilitator: string;
}

export type WrappedHandler = (req: Request, res: Response) => Promise<unknown> | unknown;

export interface TransactionLogEntry {
  ts: string;
  event:
    | "payment_required"
    | "verify_success"
    | "verify_fail"
    | "settle_success"
    | "settle_fail"
    | "stripe_checkout_created"
    | "stripe_checkout_failed"
    | "proxy_success"
    | "proxy_fail";
  endpoint?: string;
  method?: string;
  path?: string;
  status?: number;
  payer?: string;
  transaction?: string;
  network?: string;
  amount?: string;
  reason?: string;
  error?: string;
  requestId?: string;
}

