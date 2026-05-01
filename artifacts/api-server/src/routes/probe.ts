import { Router, type IRouter } from "express";
import { logger } from "../lib/logger";

const router: IRouter = Router();

interface SourceInput {
  name: string;
  url: string;
}

async function probeUrl(
  url: string,
  timeoutMs = 6000,
): Promise<{ available: boolean; latencyMs: number; reason?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "ar,en;q=0.8",
      },
    });
    const latencyMs = Date.now() - start;
    clearTimeout(timer);

    if (!res.ok && res.status !== 301 && res.status !== 302) {
      return { available: false, latencyMs, reason: `HTTP ${res.status}` };
    }

    // Read first 4KB to detect soft-404 pages
    const reader = res.body?.getReader();
    let text = "";
    if (reader) {
      let done = false;
      while (!done && text.length < 4096) {
        const chunk = await reader.read();
        done = chunk.done;
        if (chunk.value) text += new TextDecoder().decode(chunk.value);
      }
      try {
        reader.cancel();
      } catch {}
    }

    const lower = text.toLowerCase();
    const notFoundSignals = [
      "video not found",
      "movie not found",
      "not available",
      "404 not found",
      "no results",
      "cannot be found",
    ];
    const found = notFoundSignals.some((s) => lower.includes(s));
    if (found) {
      return { available: false, latencyMs, reason: "content not found" };
    }

    return { available: true, latencyMs };
  } catch (err: unknown) {
    clearTimeout(timer);
    const latencyMs = Date.now() - start;
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return {
      available: false,
      latencyMs,
      reason: isTimeout ? "timeout" : "network error",
    };
  }
}

router.post("/probe", async (req, res): Promise<void> => {
  const body = req.body as { sources?: unknown };
  if (!Array.isArray(body?.sources)) {
    res.status(400).json({ error: "sources must be an array" });
    return;
  }

  const sources = (body.sources as unknown[]).filter(
    (s): s is SourceInput =>
      typeof s === "object" &&
      s !== null &&
      typeof (s as SourceInput).name === "string" &&
      typeof (s as SourceInput).url === "string",
  );

  if (sources.length === 0) {
    res.status(400).json({ error: "no valid sources" });
    return;
  }

  // Probe all sources in parallel
  const results = await Promise.all(
    sources.map(async (src) => {
      const probe = await probeUrl(src.url);
      logger.debug({ name: src.name, url: src.url, ...probe }, "probe result");
      return {
        name: src.name,
        url: src.url,
        available: probe.available,
        latencyMs: probe.latencyMs,
        reason: probe.reason,
      };
    }),
  );

  // Sort: available first (by latency), then unavailable
  const sorted = [...results].sort((a, b) => {
    if (a.available && !b.available) return -1;
    if (!a.available && b.available) return 1;
    return a.latencyMs - b.latencyMs;
  });

  res.json({ results: sorted });
});

export default router;
