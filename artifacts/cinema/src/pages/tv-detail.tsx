import { useParams } from "wouter";
import { Layout } from "@/components/layout";
import { useGetTvDetails, useGetTvSeason } from "@workspace/api-client-react";
import { HeroBanner } from "@/components/hero-banner";
import { Badge } from "@/components/ui/badge";
import { MediaRail } from "@/components/media-rail";
import { MediaCard } from "@/components/media-card";
import { Player } from "@/components/player";
import { Star, Calendar, Tv2, Play } from "lucide-react";
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export default function TvDetail() {
  const { id } = useParams<{ id: string }>();
  const [selectedSeason, setSelectedSeason] = useState<string>("1");
  const [selectedEpisode, setSelectedEpisode] = useState<{
    embedUrl: string;
    embedSources: { name: string; url: string }[];
    title: string;
    youtubeSearchUrl: string;
    arabicSearchUrl?: string;
  } | null>(null);

  const { data: tv, isLoading, error } = useGetTvDetails(Number(id), {
    query: {
      enabled: !!id,
      queryKey: ["/api/tv/", id] as any
    }
  });

  // Auto-select first available season when show data loads (fixes Turkish/non-standard series)
  useEffect(() => {
    if (tv?.seasons && tv.seasons.length > 0) {
      const first = tv.seasons[0];
      if (first) setSelectedSeason(String(first.seasonNumber));
    }
  }, [tv?.id]);

  const { data: seasonData, isLoading: seasonLoading } = useGetTvSeason(Number(id), Number(selectedSeason), {
    query: {
      enabled: !!id && !!selectedSeason,
      queryKey: ["/api/tv/", id, "/season/", selectedSeason] as any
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

  if (error || !tv) {
    return (
      <Layout>
        <div className="min-h-[50vh] flex items-center justify-center flex-col gap-4">
          <p className="text-xl text-white/60">حدث خطأ أثناء تحميل تفاصيل المسلسل.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <HeroBanner
        id={tv.id}
        title={tv.name}
        tagline={tv.tagline}
        overview={tv.overview}
        backdropUrl={tv.backdropUrl}
        mediaType="tv"
      />

      <div className="container mx-auto px-4 md:px-8 -mt-24 relative z-20 mb-12">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-48 md:w-64 flex-shrink-0">
            {tv.posterUrl ? (
              <img src={tv.posterUrl} alt={tv.name} className="w-full rounded-xl shadow-2xl border border-white/10" />
            ) : (
              <div className="w-full aspect-[2/3] bg-white/5 rounded-xl border border-white/10" />
            )}
          </div>
          
          <div className="flex flex-col justify-end pb-4 space-y-6 flex-1">
            <div className="flex flex-wrap gap-2">
              {tv.genres.map(g => (
                <Badge key={g.id} variant="secondary" className="bg-white/10 hover:bg-white/20 text-white border-none font-bold px-3 py-1">
                  {g.name}
                </Badge>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-6 text-white/80">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-primary fill-primary" />
                <span className="font-bold text-white">{tv.voteAverage.toFixed(1)}</span>
              </div>
              {tv.firstAirDate && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  <span>{new Date(tv.firstAirDate).getFullYear()}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Tv2 className="w-5 h-5" />
                <span>{tv.numberOfSeasons} مواسم</span>
              </div>
              <div className="flex items-center gap-2">
                <Play className="w-5 h-5" />
                <span>{tv.numberOfEpisodes} حلقة</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {tv.seasons && tv.seasons.length > 0 && (
        <div className="container mx-auto px-4 md:px-8 py-8 mb-12">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl md:text-3xl font-bold text-white">الحلقات</h2>
            <Select value={selectedSeason} onValueChange={setSelectedSeason}>
              <SelectTrigger className="w-[180px] bg-white/5 border-white/10 text-white rounded-full">
                <SelectValue placeholder="اختر الموسم" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-950 border-white/10 text-white">
                {tv.seasons.map((s) => (
                  <SelectItem key={s.seasonNumber} value={s.seasonNumber.toString()}>
                    الموسم {s.seasonNumber}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {seasonLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="aspect-video bg-white/5 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : seasonData?.episodes ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {seasonData.episodes.map(ep => (
                <div key={ep.id} className="group relative rounded-xl overflow-hidden bg-white/5 border border-white/10 flex flex-col">
                  <div className="aspect-video relative overflow-hidden bg-zinc-900">
                    {ep.stillUrl ? (
                      <img src={ep.stillUrl} alt={ep.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/20">
                        <Tv2 className="w-8 h-8" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Button 
                        onClick={() => setSelectedEpisode({
                          embedUrl: ep.embedUrl,
                          embedSources: ep.embedSources,
                          title: `${tv.name} — ${ep.name}`,
                          youtubeSearchUrl: `/api/youtube/tv/${id}/${ep.seasonNumber}/${ep.episodeNumber}`,
                          arabicSearchUrl:
                            tv.originalLanguage === "ar" || tv.originalLanguage === "tr"
                              ? `/api/arabic/tv/${id}/${ep.seasonNumber}/${ep.episodeNumber}?title=${encodeURIComponent(tv.name)}`
                              : undefined,
                        })}
                        className="rounded-full w-14 h-14 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xl"
                      >
                        <Play className="w-6 h-6 fill-current ml-1" />
                      </Button>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="text-primary font-bold text-sm mb-1">حلقة {ep.episodeNumber}</div>
                    <h3 className="text-white font-bold mb-2 line-clamp-1">{ep.name}</h3>
                    <p className="text-white/60 text-sm line-clamp-2">{ep.overview}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-white/60">لا توجد حلقات متاحة لهذا الموسم.</p>
          )}
        </div>
      )}

      {tv.recommendations && tv.recommendations.length > 0 && (
        <div className="mb-12">
          <MediaRail title="قد يعجبك أيضاً">
            {tv.recommendations.map((rec) => (
              <div key={rec.id} className="flex-none w-[160px] md:w-[220px]">
                <MediaCard
                  id={rec.id}
                  title={rec.name}
                  posterUrl={rec.posterUrl}
                  voteAverage={rec.voteAverage}
                  releaseDate={rec.firstAirDate}
                  mediaType="tv"
                  href={`/tv/${rec.id}`}
                />
              </div>
            ))}
          </MediaRail>
        </div>
      )}

      <Dialog open={!!selectedEpisode} onOpenChange={(open) => !open && setSelectedEpisode(null)}>
        <DialogContent className="max-w-5xl p-0 bg-black border-white/10 overflow-hidden [&>button]:text-white">
          <DialogTitle className="sr-only">{selectedEpisode?.title ?? "مشاهدة الحلقة"}</DialogTitle>
          <DialogDescription className="sr-only">مشاهدة الحلقة</DialogDescription>
          {selectedEpisode && (
            <Player
              embedUrl={selectedEpisode.embedUrl}
              sources={selectedEpisode.embedSources}
              title={selectedEpisode.title}
              youtubeSearchUrl={selectedEpisode.youtubeSearchUrl}
              arabicSearchUrl={selectedEpisode.arabicSearchUrl}
            />
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}