import { Loader2 } from "lucide-react";
import { useState } from "react";

interface PlayerProps {
  embedUrl: string;
  title?: string;
}

export function Player({ embedUrl, title }: PlayerProps) {
  const [isLoading, setIsLoading] = useState(true);

  return (
    <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-white/10 group">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      )}
      <iframe
        src={embedUrl}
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
  );
}