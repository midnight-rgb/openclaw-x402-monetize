import { HTTPFacilitatorClient, x402HTTPResourceServer, x402ResourceServer } from "@x402/core/server";
import type { RoutesConfig } from "@x402/core/server";
import type { Network } from "@x402/core/types";
import { paymentMiddlewareFromHTTPServer } from "@x402/express";
import { registerExactSvmScheme } from "@x402/svm/exact/server";
import type { RequestHandler } from "express";
import { priceToUsdString, usdToUsdcAtomicAmount } from "./manifest.js";
import { TransactionLogger } from "./logger.js";
import type { RuntimeConfig } from "./types.js";

export function buildRoutesConfig(config: RuntimeConfig): RoutesConfig {
  return Object.fromEntries(
    config.endpoints.map((endpoint) => [
      `${endpoint.method} ${endpoint.path}`,
      {
        accepts: {
          scheme: "exact",
          price: {
            asset: config.asset,
            amount: usdToUsdcAtomicAmount(endpoint.priceUsd)
          },
          network: config.network,
          payTo: config.payTo
        },
        description: endpoint.description,
        serviceName: "OpenClaw x402 Monetize",
        tags: endpoint.tags,
        unpaidResponseBody: (context) => ({
          contentType: "application/json",
          body: {
            x402Version: 2,
            error: "Payment required",
            resource: {
              url: context.adapter.getUrl(),
              description: endpoint.description,
              serviceName: "OpenClaw x402 Monetize",
              tags: endpoint.tags ?? []
            },
            accepts: [
              {
                scheme: "exact",
                network: config.network,
                amount: usdToUsdcAtomicAmount(endpoint.priceUsd),
                asset: config.asset,
                payTo: config.payTo,
                maxTimeoutSeconds: 300,
                extra: {}
              }
            ],
            manifest: "/manifest"
          }
        }),
        settlementFailedResponseBody: (_context, settleResult) => ({
          contentType: "application/json",
          body: {
            error: "settlement_failed",
            reason: settleResult.errorReason,
            message: settleResult.errorMessage,
            manifest: "/manifest"
          }
        })
      }
    ])
  ) as RoutesConfig;
}

export function buildPaymentMiddleware(config: RuntimeConfig, logger: TransactionLogger): RequestHandler {
  const facilitator = new HTTPFacilitatorClient({ url: config.facilitatorUrl });
  const resourceServer = registerExactSvmScheme(new x402ResourceServer(facilitator), {
    networks: [config.network as Network]
  })
    .onAfterVerify(async (context) => {
      await logger.log({
        event: "verify_success",
        payer: context.result.payer,
        network: context.requirements.network,
        amount: context.requirements.amount
      });
    })
    .onVerifyFailure(async (context) => {
      await logger.log({
        event: "verify_fail",
        network: context.requirements.network,
        amount: context.requirements.amount,
        error: context.error.message
      });
    })
    .onAfterSettle(async (context) => {
      await logger.log({
        event: "settle_success",
        payer: context.result.payer,
        transaction: context.result.transaction,
        network: context.result.network,
        amount: context.result.amount
      });
    })
    .onSettleFailure(async (context) => {
      await logger.log({
        event: "settle_fail",
        network: context.requirements.network,
        error: context.error.message
      });
    });

  const httpServer = new x402HTTPResourceServer(resourceServer, buildRoutesConfig(config)).onProtectedRequest(
    async (context, routeConfig) => {
      await logger.log({
        event: "payment_required",
        method: context.method,
        path: context.path,
        endpoint: routeConfig.description
      });
    }
  );

  return paymentMiddlewareFromHTTPServer(
    httpServer,
    {
      appName: "OpenClaw x402 Monetize",
      testnet: config.network !== "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp"
    },
    undefined,
    config.syncFacilitatorOnStart
  );
}
