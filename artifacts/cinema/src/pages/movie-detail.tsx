import { useParams } from "wouter";
import { Layout } from "@/components/layout";
import { useGetMovieDetails } from "@workspace/api-client-react";
import { HeroBanner } from "@/components/hero-banner";
import { Badge } from "@/components/ui/badge";
import { MediaRail } from "@/components/media-rail";
import { MediaCard } from "@/components/media-card";
import { Player } from "@/components/player";
import { DownloadDialog } from "@/components/download-dialog";
import { Star, Clock, Calendar, Play, Download } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export default function MovieDetail() {
  const { id } = useParams<{ id: string }>();
  const [showPlayer, setShowPlayer] = useState(false);
  const [showDownload, setShowDownload] = useState(false);

  const { data: movie, isLoading, error } = useGetMovieDetails(Number(id), {
    query: {
      enabled: !!id,
      queryKey: ["/api/movies/", id] as any // Use the path-based queryKey to match Orval pattern
    }
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="w-full h-[70vh] bg-white/5 animate-pulse" />
        <div className="container mx-auto px-4 md:px-8 py-12">
          <div className="w-64 h-10 bg-white/5 rounded animate-pulse mb-8" />
          <div className="flex gap-4 overflow-hidden">
            {[1, 2, 3, 4].map(i => <div key={i} className="w-[200px] aspect-[2/3] bg-white/5 rounded-xl animate-pulse" />)}
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !movie) {
    return (
      <Layout>
        <div className="min-h-[50vh] flex items-center justify-center flex-col gap-4">
          <p className="text-xl text-white/60">حدث خطأ أثناء تحميل تفاصيل الفيلم.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <HeroBanner
        id={movie.id}
        title={movie.title}
        tagline={movie.tagline}
        overview={movie.overview}
        backdropUrl={movie.backdropUrl}
        mediaType="movie"
      />

      <div className="container mx-auto px-4 md:px-8 -mt-24 relative z-20 mb-12">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-48 md:w-64 flex-shrink-0">
            {movie.posterUrl ? (
              <img src={movie.posterUrl} alt={movie.title} className="w-full rounded-xl shadow-2xl border border-white/10" />
            ) : (
              <div className="w-full aspect-[2/3] bg-white/5 rounded-xl border border-white/10" />
            )}
          </div>
          
          <div className="flex flex-col justify-end pb-4 space-y-6 flex-1">
            <div className="flex flex-wrap gap-2">
              {movie.genres.map(g => (
                <Badge key={g.id} variant="secondary" className="bg-white/10 hover:bg-white/20 text-white border-none font-bold px-3 py-1">
                  {g.name}
                </Badge>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-6 text-white/80">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-primary fill-primary" />
                <span className="font-bold text-white">{movie.voteAverage.toFixed(1)}</span>
              </div>
              {movie.releaseDate && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  <span>{new Date(movie.releaseDate).getFullYear()}</span>
                </div>
              )}
              {movie.runtime && (
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  <span>{movie.runtime} دقيقة</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setShowPlayer(true)}
                className="inline-flex items-center justify-center gap-3 bg-primary hover:bg-primary/90 text-primary-foreground h-14 px-8 rounded-full font-bold text-lg transition-colors"
              >
                <Play className="w-5 h-5 fill-current" />
                شاهد الفيلم كامل
              </button>
              <button
                onClick={() => setShowDownload(true)}
                className="inline-flex items-center justify-center gap-3 bg-white/10 hover:bg-white/20 text-white border border-white/20 h-14 px-8 rounded-full font-bold text-lg transition-colors"
              >
                <Download className="w-5 h-5" />
                تنزيل الفيلم
              </button>
            </div>
          </div>
        </div>
      </div>

      {movie.recommendations && movie.recommendations.length > 0 && (
        <div className="mb-12">
          <MediaRail title="قد يعجبك أيضاً">
            {movie.recommendations.map((rec) => (
              <div key={rec.id} className="flex-none w-[160px] md:w-[220px]">
                <MediaCard
                  id={rec.id}
                  title={rec.title}
                  posterUrl={rec.posterUrl}
                  voteAverage={rec.voteAverage}
                  releaseDate={rec.releaseDate}
                  mediaType="movie"
                  href={`/movie/${rec.id}`}
                />
              </div>
            ))}
          </MediaRail>
        </div>
      )}

      <Dialog open={showPlayer} onOpenChange={setShowPlayer}>
        <DialogContent className="max-w-5xl p-0 bg-black border-white/10 overflow-hidden [&>button]:text-white">
          <DialogTitle className="sr-only">{movie.title}</DialogTitle>
          <DialogDescription className="sr-only">مشاهدة الفيلم</DialogDescription>
          <Player
            embedUrl={movie.embedUrl}
            sources={movie.embedSources}
            title={movie.title}
            youtubeSearchUrl={`/api/youtube/movie/${movie.id}`}
            arabicSearchUrl={
              movie.originalLanguage === "ar" || movie.originalLanguage === "tr"
                ? `/api/arabic/movie/${movie.id}?title=${encodeURIComponent(movie.title)}`
                : undefined
            }
          />
        </DialogContent>
      </Dialog>

      <DownloadDialog
        movieId={movie.id}
        open={showDownload}
        onOpenChange={setShowDownload}
      />
    </Layout>
  );
}