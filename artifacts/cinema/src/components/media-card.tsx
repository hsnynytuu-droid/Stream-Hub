import { Link } from "wouter";
import { Star, Tv, Film } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "./ui/badge";

interface MediaCardProps {
  id: number | string;
  title: string;
  posterUrl?: string | null;
  voteAverage?: number;
  releaseDate?: string;
  mediaType?: "movie" | "tv";
  href: string;
}

export function MediaCard({ id, title, posterUrl, voteAverage, releaseDate, mediaType, href }: MediaCardProps) {
  const year = releaseDate ? new Date(releaseDate).getFullYear() : null;

  return (
    <Link href={href} className="group relative block rounded-xl overflow-hidden bg-white/5 aspect-[2/3] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background">
      {posterUrl ? (
        <img
          src={posterUrl}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 group-focus-visible:scale-105"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-white/5 transition-transform duration-500 group-hover:scale-105 group-focus-visible:scale-105">
          {mediaType === "tv" ? <Tv className="w-12 h-12 mb-4 text-white/20" /> : <Film className="w-12 h-12 mb-4 text-white/20" />}
          <span className="text-sm font-medium text-white/50 line-clamp-3">{title}</span>
        </div>
      )}

      {/* Hover Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 flex flex-col justify-end p-4">
        <h3 className="text-white font-bold text-lg leading-tight line-clamp-2 mb-2">{title}</h3>
        <div className="flex items-center justify-between text-sm">
          {year && <span className="text-white/80">{year}</span>}
          {voteAverage != null && voteAverage > 0 && (
            <div className="flex items-center gap-1 text-primary">
              <Star className="w-4 h-4 fill-current" />
              <span className="font-bold">{voteAverage.toFixed(1)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Badges */}
      <div className="absolute top-2 right-2 flex flex-col gap-2 items-end">
        {mediaType && (
          <Badge variant="secondary" className="bg-black/60 backdrop-blur-md text-white border-none font-bold">
            {mediaType === "tv" ? "مسلسل" : "فيلم"}
          </Badge>
        )}
      </div>
    </Link>
  );
}

export function MediaCardSkeleton() {
  return (
    <div className="rounded-xl overflow-hidden bg-white/5 aspect-[2/3] animate-pulse" />
  );
}