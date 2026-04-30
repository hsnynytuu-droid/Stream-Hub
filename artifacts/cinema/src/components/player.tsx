import { Loader2, AlertCircle } from "lucide-react";
import { useEffect, useState } from "react";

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

  useEffect(() => {
    setActiveIndex(0);
  }, [embedUrl]);

  useEffect(() => {
    setIsLoading(true);
  }, [activeIndex]);

  const current = allSources[activeIndex] ?? allSources[0]!;

  return (
    <div className="space-y-3">
      <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-white/10 group">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-zinc-900 z-10">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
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
          referrerPolicy="origin"
          onLoad={() => setIsLoading(false)}
        />
      </div>

      {allSources.length > 1 && (
        <div className="rounded-xl border border-white/10 bg-zinc-900/60 backdrop-blur p-3 sm:p-4">
          <div className="flex items-start gap-2 mb-3 text-xs sm:text-sm text-zinc-300">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-primary" />
            <span>
              إذا لم يعمل العرض، جرّب سيرفراً آخر من القائمة أدناه.
            </span>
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
