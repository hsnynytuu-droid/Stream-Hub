import { useGetHome } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { HeroBanner } from "@/components/hero-banner";
import { MediaRail } from "@/components/media-rail";
import { MediaCard, MediaCardSkeleton } from "@/components/media-card";
import { Link } from "wouter";
import { Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Home() {
  const { data, isLoading, error } = useGetHome();

  if (isLoading) {
    return (
      <Layout>
        <div className="w-full h-[70vh] bg-white/5 animate-pulse" />
        <div className="container mx-auto py-12 space-y-12">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-4">
              <div className="w-48 h-8 bg-white/5 rounded animate-pulse px-4 md:px-8 mx-4 md:mx-8" />
              <div className="flex gap-4 overflow-hidden px-4 md:px-8">
                {[1, 2, 3, 4, 5, 6].map((j) => (
                  <div key={j} className="flex-none w-[200px] md:w-[250px]">
                    <MediaCardSkeleton />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Layout>
    );
  }

  if (error || !data) {
    return (
      <Layout>
        <div className="min-h-[50vh] flex items-center justify-center flex-col gap-4">
          <p className="text-xl text-white/60">حدث خطأ أثناء تحميل الصفحة الرئيسية.</p>
        </div>
      </Layout>
    );
  }

  const { hero, trendingMovies, popularMovies, topRatedMovies, upcomingMovies, trendingTv, popularTv, topRatedTv, arabicMovies, arabicTv, liveFootballCount } = data;

  return (
    <Layout>
      {hero && (
        <HeroBanner
          id={hero.id}
          title={hero.title}
          tagline={hero.tagline}
          overview={hero.overview}
          backdropUrl={hero.backdropUrl}
          mediaType="movie"
        />
      )}

      {liveFootballCount > 0 && (
        <div className="container mx-auto px-4 md:px-8 mt-8">
          <Link href="/football" className="inline-flex items-center gap-3 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-full px-6 py-3 transition-colors">
            <div className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
            </div>
            <Trophy className="w-5 h-5" />
            <span className="font-bold">يوجد {liveFootballCount} مباريات مباشرة الآن</span>
          </Link>
        </div>
      )}

      <div className="py-8 space-y-4">
        {arabicMovies?.length > 0 && (
          <MediaRail title="أفلام عربية">
            {arabicMovies.map((movie) => (
              <div key={movie.id} className="flex-none w-[160px] md:w-[220px]">
                <MediaCard
                  id={movie.id}
                  title={movie.title}
                  posterUrl={movie.posterUrl}
                  voteAverage={movie.voteAverage}
                  releaseDate={movie.releaseDate}
                  mediaType="movie"
                  href={`/movie/${movie.id}`}
                />
              </div>
            ))}
          </MediaRail>
        )}

        {arabicTv?.length > 0 && (
          <MediaRail title="مسلسلات عربية">
            {arabicTv.map((tv) => (
              <div key={tv.id} className="flex-none w-[160px] md:w-[220px]">
                <MediaCard
                  id={tv.id}
                  title={tv.name}
                  posterUrl={tv.posterUrl}
                  voteAverage={tv.voteAverage}
                  releaseDate={tv.firstAirDate}
                  mediaType="tv"
                  href={`/tv/${tv.id}`}
                />
              </div>
            ))}
          </MediaRail>
        )}

        {trendingMovies?.length > 0 && (
          <MediaRail title="ترند الأفلام">
            {trendingMovies.map((movie) => (
              <div key={movie.id} className="flex-none w-[160px] md:w-[220px]">
                <MediaCard
                  id={movie.id}
                  title={movie.title}
                  posterUrl={movie.posterUrl}
                  voteAverage={movie.voteAverage}
                  releaseDate={movie.releaseDate}
                  mediaType="movie"
                  href={`/movie/${movie.id}`}
                />
              </div>
            ))}
          </MediaRail>
        )}

        {trendingTv?.length > 0 && (
          <MediaRail title="ترند المسلسلات">
            {trendingTv.map((tv) => (
              <div key={tv.id} className="flex-none w-[160px] md:w-[220px]">
                <MediaCard
                  id={tv.id}
                  title={tv.name}
                  posterUrl={tv.posterUrl}
                  voteAverage={tv.voteAverage}
                  releaseDate={tv.firstAirDate}
                  mediaType="tv"
                  href={`/tv/${tv.id}`}
                />
              </div>
            ))}
          </MediaRail>
        )}

        {popularMovies?.length > 0 && (
          <MediaRail title="الأفلام الشائعة">
            {popularMovies.map((movie) => (
              <div key={movie.id} className="flex-none w-[160px] md:w-[220px]">
                <MediaCard
                  id={movie.id}
                  title={movie.title}
                  posterUrl={movie.posterUrl}
                  voteAverage={movie.voteAverage}
                  releaseDate={movie.releaseDate}
                  mediaType="movie"
                  href={`/movie/${movie.id}`}
                />
              </div>
            ))}
          </MediaRail>
        )}

        {popularTv?.length > 0 && (
          <MediaRail title="المسلسلات الشائعة">
            {popularTv.map((tv) => (
              <div key={tv.id} className="flex-none w-[160px] md:w-[220px]">
                <MediaCard
                  id={tv.id}
                  title={tv.name}
                  posterUrl={tv.posterUrl}
                  voteAverage={tv.voteAverage}
                  releaseDate={tv.firstAirDate}
                  mediaType="tv"
                  href={`/tv/${tv.id}`}
                />
              </div>
            ))}
          </MediaRail>
        )}

        {upcomingMovies?.length > 0 && (
          <MediaRail title="قريباً في السينما">
            {upcomingMovies.map((movie) => (
              <div key={movie.id} className="flex-none w-[160px] md:w-[220px]">
                <MediaCard
                  id={movie.id}
                  title={movie.title}
                  posterUrl={movie.posterUrl}
                  voteAverage={movie.voteAverage}
                  releaseDate={movie.releaseDate}
                  mediaType="movie"
                  href={`/movie/${movie.id}`}
                />
              </div>
            ))}
          </MediaRail>
        )}

        {topRatedMovies?.length > 0 && (
          <MediaRail title="أفلام الأعلى تقييماً">
            {topRatedMovies.map((movie) => (
              <div key={movie.id} className="flex-none w-[160px] md:w-[220px]">
                <MediaCard
                  id={movie.id}
                  title={movie.title}
                  posterUrl={movie.posterUrl}
                  voteAverage={movie.voteAverage}
                  releaseDate={movie.releaseDate}
                  mediaType="movie"
                  href={`/movie/${movie.id}`}
                />
              </div>
            ))}
          </MediaRail>
        )}
      </div>
    </Layout>
  );
}