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
}

type ProbeStatus = "idle" | "probing" | "done";
// "wait"   = iframe not loaded yet
// "loaded" = iframe onLoad fired (page delivered — may be blank/error)
// "switch" = auto-switching to next
type IframeStatus = "wait" | "loaded" | "switch";

const PROBE_TIMEOUT_MS = 6000;
const AUTO_SWITCH_MS = 12_000;

/** Probe a URL from the browser to check if it is reachable.
 *  Uses no-cors so CORS errors look like "opaque" responses rather than failures,
 *  while actual network errors (DNS fail, geo-block) throw TypeError. */
async function clientProbe(url: string): Promise<ProbeResult & { reachable: boolean }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  const start = Date.now();
  try {
    await fetch(url, { mode: "no-cors", method: "HEAD", signal: controller.signal });
    clearTimeout(timer);
    return { name: "", url, reachable: true, latencyMs: Date.now() - start };
  } catch {
    clearTimeout(timer);
    return { name: "", url, reachable: false, latencyMs: Date.now() - start };
  }
}

function latencyBadge(ms: number) {
  if (ms < 600) return { text: "سريع جداً", cls: "text-emerald-400" };
  if (ms < 1800) return { text: "سريع", cls: "text-green-400" };
  if (ms < 3500) return { text: "متوسط", cls: "text-yellow-400" };
  return { text: "بطيء", cls: "text-red-400" };
}

export function Player({ embedUrl, title, sources }: PlayerProps) {
  const allSources: EmbedSource[] =
    sources && sources.length > 0 ? sources : [{ name: "سيرفر 1", url: embedUrl }];

  const arabicSources = allSources.filter((s) => s.isArabic);
  const rawSources: EmbedSource[] = allSources.filter((s) => !s.isArabic);

  const [probeStatus, setProbeStatus] = useState<ProbeStatus>("idle");
  const [results, setResults] = useState<ProbeResult[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [iframeStatus, setIframeStatus] = useState<IframeStatus>("wait");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [videoDetected, setVideoDetected] = useState(false);
  // Click guard: absorb the first click on the iframe to prevent ad-redirect
  const [iframeUnlocked, setIframeUnlocked] = useState(false);

  const switchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cdIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Ordered sources: probed results first (reachable before unreachable), else raw
  const ordered: (EmbedSource & Partial<ProbeResult>)[] =
    results.length > 0 ? results : rawSources;

  const current = ordered[activeIdx] ?? ordered[0]!;
  const reachableCount = results.filter((r) => r.reachable).length;

  // ── Client-side probe on open ───────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    setProbeStatus("probing");
    setResults([]);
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

  // ── Auto-switch timer when activeIdx changes ───────────────────────────────
  useEffect(() => {
    if (probeStatus !== "done") return;
    setIframeStatus("wait");
    setVideoDetected(false);
    setIframeUnlocked(false);

    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    if (cdIntervalRef.current) clearInterval(cdIntervalRef.current);

    let secs = Math.floor(AUTO_SWITCH_MS / 1000);
    setCountdown(secs);

    cdIntervalRef.current = setInterval(() => {
      secs -= 1;
      setCountdown(secs > 0 ? secs : null);
      if (secs <= 0 && cdIntervalRef.current) clearInterval(cdIntervalRef.current);
    }, 1000);

    switchTimerRef.current = setTimeout(() => {
      if (cdIntervalRef.current) clearInterval(cdIntervalRef.current);
      setCountdown(null);
      setIframeStatus("switch");
      const list = results.length > 0 ? results : rawSources.map(s => ({ ...s, reachable: true, latencyMs: 0 }));
      for (let i = 1; i < list.length; i++) {
        const idx = (activeIdx + i) % list.length;
        const item = list[idx];
        if (!item) continue;
        if (!("reachable" in item) || (item as ProbeResult).reachable) {
          setActiveIdx(idx);
          return;
        }
      }
    }, AUTO_SWITCH_MS);

    return () => {
      if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
      if (cdIntervalRef.current) clearInterval(cdIntervalRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, probeStatus]);

  // ── PostMessage listener: cancel auto-switch only when video is confirmed ───
  useEffect(() => {
    const handler = (ev: MessageEvent) => {
      try {
        const data = typeof ev.data === "string" ? JSON.parse(ev.data) : ev.data;
        const isVideoEvent =
          data?.event === "ready" ||
          data?.event === "playing" ||
          data?.event === "timeupdate" ||
          data?.type === "video" ||
          typeof data?.currentTime === "number";
        if (isVideoEvent) {
          setVideoDetected(true);
          // Only NOW cancel the auto-switch — confirmed real playback
          if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
          if (cdIntervalRef.current) clearInterval(cdIntervalRef.current);
          setCountdown(null);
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

  // ── iframe onLoad: show content but KEEP the auto-switch timer running ─────
  // An error/blank page also fires onLoad — we only confirm success via postMessage.
  const handleIframeLoad = useCallback(() => {
    setIframeStatus("loaded");
    // Intentionally NOT cancelling the switch timer here.
    // Timer stays alive until postMessage confirms real video, or time runs out.
  }, []);

  const handleManualSwitch = useCallback((idx: number) => {
    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    if (cdIntervalRef.current) clearInterval(cdIntervalRef.current);
    setCountdown(null);
    setVideoDetected(false);
    setActiveIdx(idx);
  }, []);

  const handleSkipNext = useCallback(() => {
    const list = ordered;
    for (let i = 1; i < list.length; i++) {
      const idx = (activeIdx + i) % list.length;
      const item = list[idx];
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

  // ── Render ─────────────────────────────────────────────────────────────────
  const isProbing = probeStatus !== "done";
  const showIframe = !isProbing && iframeStatus !== "switch";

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

        {/* Waiting for iframe (before first load) */}
        {!isProbing && iframeStatus === "wait" && !videoDetected && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-zinc-950 gap-3 pointer-events-none">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <div className="text-center">
              <p className="text-zinc-200 text-sm font-semibold">{current.name}</p>
              {countdown !== null && countdown > 0 && (
                <p className="text-zinc-500 text-xs mt-1">
                  تبديل تلقائي خلال <span className="text-yellow-400 font-bold">{countdown}</span>ث إذا لم يستجب
                </p>
              )}
            </div>
          </div>
        )}

        {/* Switching overlay */}
        {!isProbing && iframeStatus === "switch" && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-zinc-950 gap-3">
            <RefreshCw className="w-10 h-10 text-yellow-400 animate-spin" />
            <p className="text-zinc-200 text-sm">جاري التبديل للسيرفر التالي…</p>
          </div>
        )}

        {/* Actual iframe */}
        {showIframe && (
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
            referrerPolicy="no-referrer"
            onLoad={handleIframeLoad}
          />
        )}

        {/* Countdown badge — shown over the loaded iframe so user can see auto-switch timer */}
        {!isProbing && iframeStatus === "loaded" && !videoDetected && countdown !== null && countdown > 0 && (
          <div className="absolute bottom-3 left-3 z-20 pointer-events-none">
            <div className="flex items-center gap-1.5 bg-black/70 backdrop-blur-sm border border-white/15 rounded-lg px-2.5 py-1.5">
              <RefreshCw className="w-3 h-3 text-yellow-400 animate-spin" />
              <span className="text-yellow-300 text-xs font-bold">{countdown}ث</span>
              <span className="text-zinc-400 text-xs">← تبديل تلقائي</span>
            </div>
          </div>
        )}

        {/* Click guard: absorbs the first click which embed ad-code uses to hijack page navigation.
            After the user's first intentional click here, the guard disappears and
            subsequent clicks go directly to the video player controls. */}
        {!isProbing && iframeStatus === "loaded" && !iframeUnlocked && (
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
                title="تخطّ إلى السيرفر التالي"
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

        {/* Arabic sources — shown first for Arabic content */}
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
