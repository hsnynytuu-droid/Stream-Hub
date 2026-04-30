import { Link } from "wouter";
import { Play, Info } from "lucide-react";
import { Button } from "./ui/button";

interface HeroBannerProps {
  id: number;
  title: string;
  tagline?: string | null;
  overview: string;
  backdropUrl?: string | null;
  mediaType: "movie" | "tv";
}

export function HeroBanner({ id, title, tagline, overview, backdropUrl, mediaType }: HeroBannerProps) {
  const detailHref = `/${mediaType}/${id}`;

  return (
    <div className="relative w-full h-[70vh] min-h-[600px] flex items-end pb-24 group">
      {/* Background Image */}
      <div className="absolute inset-0 w-full h-full">
        {backdropUrl ? (
          <img
            src={backdropUrl}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
            loading="eager"
          />
        ) : (
          <div className="w-full h-full bg-zinc-900" />
        )}
      </div>

      {/* Gradient Overlays */}
      <div className="absolute inset-0 bg-gradient-to-r from-background via-background/60 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />

      {/* Content */}
      <div className="container relative z-10 mx-auto px-4 md:px-8 max-w-4xl rtl:mr-auto rtl:ml-0 ltr:ml-auto ltr:mr-0">
        <h1 className="text-5xl md:text-7xl font-black text-white mb-4 leading-tight drop-shadow-lg">
          {title}
        </h1>
        {tagline && (
          <p className="text-xl md:text-2xl text-primary font-bold mb-4 drop-shadow-md">
            {tagline}
          </p>
        )}
        <p className="text-lg md:text-xl text-white/80 line-clamp-3 mb-8 leading-relaxed max-w-2xl drop-shadow-md font-medium">
          {overview}
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <Link href={detailHref}>
            <Button size="lg" className="h-14 px-8 text-lg font-bold rounded-full gap-3 bg-primary hover:bg-primary/90 text-primary-foreground">
              <Play className="w-6 h-6 fill-current" />
              شاهد الآن
            </Button>
          </Link>
          <Link href={detailHref}>
            <Button size="lg" variant="outline" className="h-14 px-8 text-lg font-bold rounded-full gap-3 bg-white/10 hover:bg-white/20 border-white/20 text-white backdrop-blur-sm">
              <Info className="w-6 h-6" />
              التفاصيل
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}