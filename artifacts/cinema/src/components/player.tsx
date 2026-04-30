import { Loader2, AlertCircle, Shield } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface EmbedSource {
  name: string;
  url: string;
}

interface PlayerProps {
  embedUrl: string;
  title?: string;
  sources?: EmbedSource[];
}

export function Player({ embedUrl, title, sources }: PlayerProps) {
  const allSources: EmbedSource[] =
    sources && sources.length > 0
      ? sources
      : [{ name: "سيرفر 1", url: embedUrl }];

  const [activeIndex, setActiveIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveIndex(0);
  }, [embedUrl]);

  useEffect(() => {
    setIsLoading(true);
  }, [activeIndex]);

  // Block top-level navigation attempts from popunder ads in the iframe
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      // Only intercept if the unload originated very recently after a click on the iframe
      if (document.activeElement?.tagName === "IFRAME") {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  const current = allSources[activeIndex] ?? allSources[0]!;

  return (
    <div className="space-y-3" ref={containerRef}>
      <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-white/10 group">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-zinc-900 z-10 flex-col gap-3">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <span className="text-sm text-zinc-400">جاري تحميل المشغل…</span>
          </div>
        )}
        <iframe
          key={current.url}
          src={current.url}
          title={title || "Video Player"}
          className={`w-full h-full border-0 transition-opacity duration-500 ${
            isLoading ? "opacity-0" : "opacity-100"
          }`}
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="no-referrer"
          // Sandboxing blocks the iframe from opening popups, redirecting the
          // top-level page, or running ad scripts that hijack navigation —
          // this is what fixes the "redirected to another page" issue.
          sandbox="allow-scripts allow-same-origin allow-forms allow-presentation allow-orientation-lock"
          onLoad={() => setIsLoading(false)}
        />
      </div>

      {allSources.length > 1 && (
        <div className="rounded-xl border border-white/10 bg-zinc-900/60 backdrop-blur p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
            <div className="flex items-start gap-2 text-xs sm:text-sm text-zinc-300">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-primary" />
              <span>إذا لم يعمل العرض جرّب سيرفراً آخر، الترجمة العربية متاحة من زر CC داخل المشغل.</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-emerald-400 flex-shrink-0">
              <Shield className="w-3.5 h-3.5" />
              <span>حماية من الإعلانات المنبثقة</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {allSources.map((s, i) => {
              const active = i === activeIndex;
              return (
                <button
                  key={s.url}
                  type="button"
                  onClick={() => setActiveIndex(i)}
                  className={`px-3 sm:px-4 py-2 rounded-lg text-sm sm:text-base font-medium transition-all border ${
                    active
                      ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/30"
                      : "bg-zinc-800/80 text-zinc-200 border-white/10 hover:bg-zinc-700 hover:border-white/20"
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
