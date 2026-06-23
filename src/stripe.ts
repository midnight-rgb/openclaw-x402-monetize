import type { Request, Response, Router } from "express";
import Stripe from "stripe";
import type { RuntimeConfig } from "./types.js";
import { TransactionLogger } from "./logger.js";

export function mountStripeFallback(router: Router, config: RuntimeConfig, logger: TransactionLogger): void {
  router.post("/stripe/checkout", async (_req: Request, res: Response) => {
    if (!config.stripeSecretKey || !config.stripePriceId) {
      res.status(503).json({
        error: "stripe_not_configured",
        message: "Set STRIPE_SECRET_KEY and STRIPE_PRICE_ID to enable the Pro subscription fallback."
      });
      return;
    }

    const stripe = new Stripe(config.stripeSecretKey);

    try {
      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        line_items: [{ price: config.stripePriceId, quantity: 1 }],
        success_url: config.stripeSuccessUrl,
        cancel_url: config.stripeCancelUrl
      });

      await logger.log({ event: "stripe_checkout_created", status: 200, transaction: session.id });
      res.status(201).json({ url: session.url, id: session.id });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await logger.log({ event: "stripe_checkout_failed", status: 500, error: message });
      res.status(500).json({ error: "stripe_checkout_failed", message });
    }
  });
}

