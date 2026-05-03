import { AlertCircle, CheckCircle2, ExternalLink, Loader2, Play, RefreshCw, Shield, Wifi, XCircle, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

export interface EmbedSource {
  name: string;
  url: string;
  isArabic?: boolean | null;
}

interface ProbeResult extends EmbedSource {
  reachable: boolean;
  latencyMs: number;
}

interface PlayerProps {
  embedUrl: string;
  title?: string;
  sources?: EmbedSource[];
  youtubeSearchUrl?: string;
  arabicSearchUrl?: string;
}

type ProbeStatus = "idle" | "probing" | "done";
type IframeStatus = "wait" | "loaded";

const PROBE_TIMEOUT_MS = 6000;

async function clientProbe(url: string): Promise<{ reachable: boolean; latencyMs: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  const start = Date.now();
  try {
    await fetch(url, { mode: "no-cors", method: "HEAD", signal: controller.signal });
    clearTimeout(timer);
    return { reachable: true, latencyMs: Date.now() - start };
  } catch {
    clearTimeout(timer);
    return { reachable: false, latencyMs: Date.now() - start };
  }
}

function latencyBadge(ms: number) {
  if (ms < 600) return { text: "سريع جداً", cls: "text-emerald-400" };
  if (ms < 1800) return { text: "سريع", cls: "text-green-400" };
  if (ms < 3500) return { text: "متوسط", cls: "text-yellow-400" };
  return { text: "بطيء", cls: "text-red-400" };
}

export function Player({ embedUrl, title, sources, youtubeSearchUrl, arabicSearchUrl }: PlayerProps) {
  const allSources: EmbedSource[] =
    sources && sources.length > 0 ? sources : [{ name: "سيرفر 1", url: embedUrl }];

  const arabicSources = allSources.filter((s) => s.isArabic);
  const rawSources: EmbedSource[] = allSources.filter((s) => !s.isArabic);

  const [probeStatus, setProbeStatus] = useState<ProbeStatus>("idle");
  const [results, setResults] = useState<ProbeResult[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [iframeStatus, setIframeStatus] = useState<IframeStatus>("wait");
  const [videoDetected, setVideoDetected] = useState(false);
  const [iframeUnlocked, setIframeUnlocked] = useState(false);
  // Discovered YouTube source from dynamic backend search
  const [discoveredYt, setDiscoveredYt] = useState<ProbeResult | null>(null);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  // Track whether user manually picked a source (so we don't override their choice)
  const userPickedRef = useRef(false);

  const ordered: (EmbedSource & Partial<ProbeResult>)[] =
    results.length > 0 ? results : rawSources;

  const current = ordered[activeIdx] ?? ordered[0]!;
  const reachableCount = results.filter((r) => r.reachable).length;

  // ── Client-side probe on open ──────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    userPickedRef.current = false;
    setProbeStatus("probing");
    setResults([]);
    setDiscoveredYt(null);
    setActiveIdx(0);
    setVideoDetected(false);
    setIframeUnlocked(false);

    Promise.all(
      rawSources.map(async (src) => {
        const p = await clientProbe(src.url);
        return { ...src, reachable: p.reachable, latencyMs: p.latencyMs };
      }),
    ).then((rs) => {
      if (cancelled) return;
      const sorted = [...rs].sort((a, b) => {
        if (a.reachable && !b.reachable) return -1;
        if (!a.reachable && b.reachable) return 1;
        return a.latencyMs - b.latencyMs;
      });
      setResults(sorted);
      const firstGood = sorted.findIndex((r) => r.reachable);
      setActiveIdx(firstGood >= 0 ? firstGood : 0);
      setProbeStatus("done");
      setIframeStatus("wait");
    });

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [embedUrl]);

  // Discovered Arabic source from backend resolver (Faselhd / Wecima / Cimaclub)
  const [discoveredArabic, setDiscoveredArabic] = useState<ProbeResult | null>(null);

  // ── Dynamic YouTube discovery ───────────────────────────────────────────────
  useEffect(() => {
    if (!youtubeSearchUrl) return;
    let cancelled = false;
    fetch(youtubeSearchUrl)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { embedUrl?: string } | null) => {
        if (cancelled || !data?.embedUrl) return;
        const alreadyHasYt = allSources.some((s) => s.url.includes("youtube.com"));
        if (alreadyHasYt) return;
        setDiscoveredYt({
          name: "يوتيوب",
          url: data.embedUrl,
          reachable: true,
          latencyMs: 1,
        });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [youtubeSearchUrl]);

  // ── Dynamic Arabic streaming discovery (Faselhd / Wecima / Cimaclub) ────────
  useEffect(() => {
    if (!arabicSearchUrl) return;
    let cancelled = false;
    fetch(arabicSearchUrl)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { url?: string | null } | null) => {
        if (cancelled || !data?.url) return;
        setDiscoveredArabic({
          name: "عربي HD",
          url: data.url,
          reachable: true,
          latencyMs: 1,
          isArabic: false,
        });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arabicSearchUrl]);

  // ── Inject discovered YouTube into results when found ──────────────────────
  useEffect(() => {
    if (!discoveredYt) return;
    setResults((prev) => {
      if (prev.some((r) => r.url.includes("youtube.com"))) return prev;
      const next = [discoveredYt, ...prev];
      if (!userPickedRef.current) {
        setActiveIdx(0);
        setIframeStatus("wait");
        setVideoDetected(false);
        setIframeUnlocked(false);
      }
      return next;
    });
  }, [discoveredYt]);

  // ── Inject discovered Arabic source when found ─────────────────────────────
  useEffect(() => {
    if (!discoveredArabic) return;
    setResults((prev) => {
      if (prev.some((r) => r.url === discoveredArabic.url)) return prev;
      // Insert after YouTube (if any), before the rest
      const ytIdx = prev.findIndex((r) => r.url.includes("youtube.com"));
      const insertAt = ytIdx >= 0 ? ytIdx + 1 : 0;
      const next = [...prev.slice(0, insertAt), discoveredArabic, ...prev.slice(insertAt)];
      if (!userPickedRef.current && ytIdx < 0) {
        setActiveIdx(0);
        setIframeStatus("wait");
        setVideoDetected(false);
        setIframeUnlocked(false);
      }
      return next;
    });
  }, [discoveredArabic]);

  // ── Reset when source changes ──────────────────────────────────────────────
  useEffect(() => {
    if (probeStatus !== "done") return;
    setIframeStatus("wait");
    setVideoDetected(false);
    setIframeUnlocked(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, probeStatus]);

  // ── PostMessage: detect real video playback ────────────────────────────────
  useEffect(() => {
    const handler = (ev: MessageEvent) => {
      try {
        const data = typeof ev.data === "string" ? JSON.parse(ev.data) : ev.data;
        if (
          data?.event === "ready" ||
          data?.event === "playing" ||
          data?.event === "timeupdate" ||
          data?.type === "video" ||
          typeof data?.currentTime === "number"
        ) {
          setVideoDetected(true);
        }
      } catch {}
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  // ── Block popunder navigation ──────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (document.activeElement?.tagName === "IFRAME") {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  const handleIframeLoad = useCallback(() => {
    setIframeStatus("loaded");
  }, []);

  const handleManualSwitch = useCallback((idx: number) => {
    userPickedRef.current = true;
    setVideoDetected(false);
    setActiveIdx(idx);
  }, []);

  const handleSkipNext = useCallback(() => {
    for (let i = 1; i < ordered.length; i++) {
      const idx = (activeIdx + i) % ordered.length;
      const item = ordered[idx];
      if (!item) continue;
      const probed = "reachable" in item;
      if (!probed || (item as ProbeResult).reachable) {
        handleManualSwitch(idx);
        return;
      }
    }
  }, [activeIdx, ordered, handleManualSwitch]);

  const hasAltReachable = ordered.some((s, i) => {
    if (i === activeIdx) return false;
    const probed = "reachable" in s;
    return !probed || (s as ProbeResult).reachable;
  });

  const isProbing = probeStatus !== "done";
  // YouTube embeds have their own play button — no click guard needed, and no popup ads
  const isYouTube = current.url.includes("youtube.com/embed");
  // Derive the watch URL for "open in YouTube" link
  const ytVideoId = isYouTube ? current.url.split("/embed/")[1]?.split("?")[0] : null;
  const ytWatchUrl = ytVideoId ? `https://www.youtube.com/watch?v=${ytVideoId}` : null;

  return (
    <div className="space-y-3">
      {/* ── Video area ── */}
      <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-white/10">

        {/* Probing overlay */}
        {isProbing && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-zinc-950 gap-5">
            <div className="relative">
              <Wifi className="w-14 h-14 text-primary animate-pulse" />
              <Loader2 className="w-5 h-5 text-primary/60 animate-spin absolute -bottom-1 -right-1" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-white font-bold text-xl">جاري اختبار السيرفرات…</p>
              <p className="text-zinc-400 text-sm">نفحص الاتصال من متصفحك مباشرةً ونختار الأسرع</p>
            </div>
            <div className="flex gap-1.5">
              {rawSources.map((_, i) => (
                <div
                  key={i}
                  className="w-2.5 h-2.5 rounded-full bg-primary/50 animate-pulse"
                  style={{ animationDelay: `${i * 120}ms` }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Waiting for iframe to load */}
        {!isProbing && iframeStatus === "wait" && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-zinc-950 gap-3 pointer-events-none">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <p className="text-zinc-200 text-sm font-semibold">{current.name}</p>
          </div>
        )}

        {/* Actual iframe */}
        {!isProbing && (
          <iframe
            ref={iframeRef}
            key={`${current.url}-${activeIdx}`}
            src={current.url}
            title={title ?? "Video Player"}
            className={`w-full h-full border-0 transition-opacity duration-700 ${
              iframeStatus === "loaded" || videoDetected ? "opacity-100" : "opacity-0"
            }`}
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy={isYouTube ? "strict-origin-when-cross-origin" : "no-referrer"}
            onLoad={handleIframeLoad}
          />
        )}

        {/* Click guard: only for non-YouTube embeds to block popup ad redirects.
            YouTube has its own safe player UI — no guard needed there. */}
        {!isProbing && iframeStatus === "loaded" && !iframeUnlocked && !isYouTube && (
          <div
            className="absolute inset-0 z-10 flex items-center justify-center cursor-pointer"
            style={{ background: "transparent" }}
            onClick={() => setIframeUnlocked(true)}
            title="انقر للتفاعل مع المشغّل"
          >
            <div className="flex flex-col items-center gap-2 bg-black/50 rounded-2xl px-5 py-4 backdrop-blur-sm border border-white/10 pointer-events-none select-none">
              <Play className="w-10 h-10 text-white" fill="white" />
              <span className="text-white text-xs font-medium">انقر للتفاعل</span>
            </div>
          </div>
        )}

        {/* YouTube fallback button — always visible in corner for YouTube sources */}
        {!isProbing && isYouTube && ytWatchUrl && iframeStatus === "loaded" && (
          <a
            href={ytWatchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-3 left-3 z-20 flex items-center gap-1.5 bg-red-600/90 hover:bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg backdrop-blur-sm border border-red-500/50 transition-all"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            فتح في يوتيوب
          </a>
        )}
      </div>

      {/* ── Controls bar ── */}
      <div className="rounded-xl border border-white/10 bg-zinc-900/70 backdrop-blur p-3 sm:p-4 space-y-3">
        {/* Status row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-start gap-2 text-xs sm:text-sm text-zinc-300">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-primary" />
            <span>
              {isProbing
                ? "جاري فحص السيرفرات من متصفحك…"
                : videoDetected
                ? "الفيديو يعمل بنجاح"
                : reachableCount > 0
                ? `${reachableCount} سيرفر متاح — إذا لم يعمل، اضغط "تخطّ"`
                : "تعذّر الوصول لجميع السيرفرات. جرّب VPN أو سيرفر يدوياً."}
            </span>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            {!isProbing && (
              <button
                onClick={handleSkipNext}
                disabled={!hasAltReachable}
                className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-yellow-500/15 text-yellow-300 hover:bg-yellow-500/25 border border-yellow-500/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                لا يعمل؟ تخطّ → التالي
              </button>
            )}
            <div className="flex items-center gap-1.5 text-xs text-emerald-400">
              <Shield className="w-3.5 h-3.5" />
              <span>محمي من الإعلانات</span>
            </div>
          </div>
        </div>

        {/* Arabic sources */}
        {arabicSources.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-zinc-400 flex items-center gap-1.5">
              <span className="text-base leading-none">🇸🇦</span>
              مصادر عربية متخصصة — تفتح في نافذة جديدة
            </p>
            <div className="flex flex-wrap gap-2">
              {arabicSources.map((s) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-amber-950/40 text-amber-300 border border-amber-500/30 hover:bg-amber-900/50 hover:border-amber-400/50 transition-all"
                >
                  <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                  {s.name}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Server buttons */}
        <div className={`flex flex-wrap gap-2 ${arabicSources.length > 0 ? "border-t border-white/10 pt-3" : ""}`}>
          {ordered.map((s, i) => {
            const active = i === activeIdx;
            const probed = "reachable" in s;
            const reachable = probed ? (s as ProbeResult).reachable : true;
            const latMs = probed ? (s as ProbeResult).latencyMs : null;
            const badge = latMs !== null && reachable ? latencyBadge(latMs) : null;

            return (
              <button
                key={s.url}
                type="button"
                disabled={isProbing}
                onClick={() => handleManualSwitch(i)}
                title={reachable ? (latMs ? `${latMs}ms` : "") : "غير متاح من موقعك"}
                className={`flex flex-col items-start px-3 py-2 rounded-lg text-sm font-medium transition-all border min-w-[90px] ${
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/30"
                    : reachable
                    ? "bg-zinc-800/80 text-zinc-200 border-white/10 hover:bg-zinc-700 hover:border-white/20"
                    : "bg-zinc-900/50 text-zinc-600 border-white/5 opacity-50 hover:opacity-75"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {probed && (
                    reachable
                      ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                      : <XCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                  )}
                  {!probed && <Loader2 className="w-3.5 h-3.5 animate-spin flex-shrink-0" />}
                  {s.name}
                  {active && videoDetected && (
                    <Zap className="w-3.5 h-3.5 text-yellow-300 flex-shrink-0" />
                  )}
                </span>
                {badge && (
                  <span className={`text-[10px] font-normal mt-0.5 ${active ? "text-primary-foreground/70" : badge.cls}`}>
                    {badge.text} · {latMs}ms
                  </span>
                )}
                {probed && !reachable && (
                  <span className="text-[10px] font-normal mt-0.5 text-red-400/70">غير متاح</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
