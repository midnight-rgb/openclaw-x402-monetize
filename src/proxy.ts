import type { Request, Response } from "express";
import type { MonetizedEndpoint } from "./types.js";
import { TransactionLogger } from "./logger.js";

function headersFromRequest(req: Request): Headers {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (!value || ["host", "content-length"].includes(name.toLowerCase())) continue;
    headers.set(name, Array.isArray(value) ? value.join(",") : value);
  }
  return headers;
}

export async function executeEndpoint(
  endpoint: MonetizedEndpoint,
  req: Request,
  res: Response,
  logger: TransactionLogger
): Promise<void> {
  if (!endpoint.targetUrl) {
    res.json({
      ok: true,
      endpoint: endpoint.id,
      paid: true,
      input: req.body ?? null
    });
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), endpoint.timeoutMs ?? 30_000);

  try {
    const upstream = await fetch(endpoint.targetUrl, {
      method: endpoint.method,
      headers: headersFromRequest(req),
      body: ["GET", "DELETE"].includes(endpoint.method) ? undefined : JSON.stringify(req.body ?? {}),
      signal: controller.signal
    });

    const contentType = upstream.headers.get("content-type") || "application/octet-stream";
    res.status(upstream.status).type(contentType);

    const text = await upstream.text();
    res.send(text);

    await logger.log({
      event: "proxy_success",
      endpoint: endpoint.id,
      method: endpoint.method,
      path: endpoint.path,
      status: upstream.status
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await logger.log({
      event: "proxy_fail",
      endpoint: endpoint.id,
      method: endpoint.method,
      path: endpoint.path,
      error: message
    });
    res.status(502).json({ error: "upstream_failed", message });
  } finally {
    clearTimeout(timeout);
  }
}

