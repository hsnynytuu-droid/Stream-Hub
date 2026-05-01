import { AlertCircle, CheckCircle2, Loader2, RefreshCw, Shield, Wifi, XCircle, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

interface EmbedSource {
  name: string;
  url: string;
}

interface ProbeResult {
  name: string;
  url: string;
  available: boolean;
  latencyMs: number;
  reason?: string;
}

interface PlayerProps {
  embedUrl: string;
  title?: string;
  sources?: EmbedSource[];
}

type ProbeStatus = "idle" | "probing" | "done";
type LoadStatus = "loading" | "loaded" | "timeout";

const AUTO_SWITCH_AFTER_MS = 20_000;

function latencyLabel(ms: number): { label: string; color: string } {
  if (ms < 800) return { label: "سريع جداً", color: "text-emerald-400" };
  if (ms < 2000) return { label: "سريع", color: "text-green-400" };
  if (ms < 4000) return { label: "متوسط", color: "text-yellow-400" };
  return { label: "بطيء", color: "text-red-400" };
}

export function Player({ embedUrl, title, sources }: PlayerProps) {
  const allSources: EmbedSource[] =
    sources && sources.length > 0
      ? sources
      : [{ name: "سيرفر 1", url: embedUrl }];

  const [probeStatus, setProbeStatus] = useState<ProbeStatus>("idle");
  const [probeResults, setProbeResults] = useState<ProbeResult[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [autoSwitchCountdown, setAutoSwitchCountdown] = useState<number | null>(null);
  const switchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const iframeMountedRef = useRef(false);

  // The ordered list of sources (probed or raw)
  const orderedSources: (EmbedSource & Partial<ProbeResult>)[] =
    probeResults.length > 0 ? probeResults : allSources;

  const availableSources = probeResults.length > 0
    ? probeResults.filter((r) => r.available)
    : allSources;

  const current = orderedSources[activeIndex] ?? orderedSources[0]!;

  // Run probe once on mount
  useEffect(() => {
    let cancelled = false;
    setProbeStatus("probing");
    setProbeResults([]);
    setActiveIndex(0);

    fetch("/api/probe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sources: allSources }),
    })
      .then((r) => r.json())
      .then((data: { results: ProbeResult[] }) => {
        if (cancelled) return;
        setProbeResults(data.results);
        // Auto-select first available
        const firstGood = data.results.findIndex((r) => r.available);
        setActiveIndex(firstGood >= 0 ? firstGood : 0);
        setProbeStatus("done");
        setLoadStatus("loading");
      })
      .catch(() => {
        if (cancelled) return;
        setProbeStatus("done");
        setActiveIndex(0);
      });

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [embedUrl]);

  // When activeIndex changes, reset load state and start auto-switch timer
  useEffect(() => {
    setLoadStatus("loading");
    iframeMountedRef.current = false;

    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);
    setAutoSwitchCountdown(null);

    let secs = Math.floor(AUTO_SWITCH_AFTER_MS / 1000);
    const countdown = setInterval(() => {
      secs -= 1;
      setAutoSwitchCountdown(secs);
      if (secs <= 0) clearInterval(countdown);
    }, 1000);
    countdownRef.current = countdown;

    const timer = setTimeout(() => {
      clearInterval(countdown);
      setAutoSwitchCountdown(null);
      setLoadStatus("timeout");
      // Auto-switch to next available source
      const nextIdx = findNextAvailable(activeIndex);
      if (nextIdx !== null) {
        setActiveIndex(nextIdx);
      }
    }, AUTO_SWITCH_AFTER_MS);
    switchTimerRef.current = timer;

    return () => {
      clearTimeout(timer);
      clearInterval(countdown);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, embedUrl]);

  function findNextAvailable(currentIdx: number): number | null {
    const list = probeResults.length > 0 ? probeResults : allSources.map(s => ({ ...s, available: true, latencyMs: 0 }));
    for (let i = 1; i <= list.length - 1; i++) {
      const idx = (currentIdx + i) % list.length;
      const item = list[idx];
      if (!item) continue;
      if (!("available" in item) || item.available) return idx;
    }
    return null;
  }

  const handleIframeLoad = useCallback(() => {
    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);
    setAutoSwitchCountdown(null);
    setLoadStatus("loaded");
    iframeMountedRef.current = true;
  }, []);

  const handleRetry = useCallback(() => {
    setActiveIndex((prev) => prev);
    setLoadStatus("loading");
  }, []);

  // Block popunder navigation attempts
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

  const isProbingOrLoading = probeStatus !== "done" || loadStatus === "loading";

  return (
    <div className="space-y-3">
      {/* Player area */}
      <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-white/10">
        {/* Probe overlay */}
        {probeStatus === "probing" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950 z-20 gap-4">
            <div className="relative">
              <Wifi className="w-12 h-12 text-primary animate-pulse" />
            </div>
            <div className="text-center">
              <p className="text-white font-bold text-lg">جاري اختبار السيرفرات…</p>
              <p className="text-zinc-400 text-sm mt-1">نختار لك أسرع سيرفر متاح تلقائياً</p>
            </div>
            <div className="flex gap-2">
              {allSources.map((_, i) => (
                <div
                  key={i}
                  className="w-2 h-2 rounded-full bg-primary/40 animate-pulse"
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Loading overlay */}
        {probeStatus === "done" && loadStatus === "loading" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950 z-10 gap-3">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <div className="text-center">
              <p className="text-zinc-300 text-sm font-medium">{current.name}</p>
              {autoSwitchCountdown !== null && autoSwitchCountdown > 0 && (
                <p className="text-zinc-500 text-xs mt-1">
                  تبديل تلقائي خلال {autoSwitchCountdown}ث إذا لم يستجب
                </p>
              )}
            </div>
          </div>
        )}

        {probeStatus === "done" && (
          <iframe
            key={`${current.url}-${activeIndex}`}
            src={current.url}
            title={title ?? "Video Player"}
            className={`w-full h-full border-0 transition-opacity duration-500 ${
              loadStatus === "loaded" ? "opacity-100" : "opacity-0"
            }`}
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="no-referrer"
            sandbox="allow-scripts allow-same-origin allow-forms allow-presentation allow-orientation-lock"
            onLoad={handleIframeLoad}
          />
        )}
      </div>

      {/* Controls bar */}
      <div className="rounded-xl border border-white/10 bg-zinc-900/70 backdrop-blur p-3 sm:p-4 space-y-3">
        {/* Top row: info + shield */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-start gap-2 text-xs sm:text-sm text-zinc-300">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-primary" />
            <span>
              {probeStatus === "probing"
                ? "جاري فحص السيرفرات…"
                : availableSources.length > 0
                ? `${availableSources.length} سيرفر متاح — الترجمة العربية من زر CC داخل المشغل`
                : "جميع السيرفرات بطيئة — جرّب يدوياً"}
            </span>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            {loadStatus === "timeout" && (
              <button
                onClick={handleRetry}
                className="flex items-center gap-1.5 text-xs text-yellow-400 hover:text-yellow-300 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                إعادة المحاولة
              </button>
            )}
            <div className="flex items-center gap-1.5 text-xs text-emerald-400">
              <Shield className="w-3.5 h-3.5" />
              <span>حماية من الإعلانات</span>
            </div>
          </div>
        </div>

        {/* Server buttons */}
        <div className="flex flex-wrap gap-2">
          {orderedSources.map((s, i) => {
            const active = i === activeIndex;
            const probed = "available" in s;
            const available = probed ? (s as ProbeResult).available : true;
            const latMs = probed ? (s as ProbeResult).latencyMs : null;
            const lat = latMs !== null ? latencyLabel(latMs) : null;

            return (
              <button
                key={s.url}
                type="button"
                onClick={() => setActiveIndex(i)}
                disabled={probeStatus === "probing"}
                className={`relative flex flex-col items-start px-3 py-2 rounded-lg text-sm font-medium transition-all border min-w-[80px] ${
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/30"
                    : available
                    ? "bg-zinc-800/80 text-zinc-200 border-white/10 hover:bg-zinc-700 hover:border-white/20"
                    : "bg-zinc-900/60 text-zinc-500 border-white/5 cursor-pointer opacity-60 hover:opacity-80"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {probed && (
                    available
                      ? <CheckCircle2 className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                      : <XCircle className="w-3 h-3 text-red-400 flex-shrink-0" />
                  )}
                  {s.name}
                  {active && loadStatus === "loading" && (
                    <Loader2 className="w-3 h-3 animate-spin flex-shrink-0" />
                  )}
                  {active && loadStatus === "loaded" && (
                    <Zap className="w-3 h-3 text-yellow-300 flex-shrink-0" />
                  )}
                </span>
                {lat && (
                  <span className={`text-[10px] font-normal mt-0.5 ${active ? "text-primary-foreground/70" : lat.color}`}>
                    {lat.label} · {latMs}ms
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
