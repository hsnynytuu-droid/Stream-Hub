import { useState } from "react";
import { Layout } from "@/components/layout";
import { MediaCard, MediaCardSkeleton } from "@/components/media-card";
import { Pagination } from "@/components/pagination";
import { EmptyState } from "@/components/empty-state";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  useGetPopularMovies,
  useGetTrendingMovies,
  useGetTopRatedMovies,
  useGetUpcomingMovies,
  useGetMovieGenres,
  useDiscoverMovies,
  useGetArabicMovies,
  getGetArabicMoviesQueryKey,
  getGetPopularMoviesQueryKey,
  getGetTrendingMoviesQueryKey,
  getGetTopRatedMoviesQueryKey,
  getGetUpcomingMoviesQueryKey,
  getDiscoverMoviesQueryKey,
} from "@workspace/api-client-react";

export default function Movies() {
  const [tab, setTab] = useState("arabic");
  const [page, setPage] = useState(1);
  const [genreId, setGenreId] = useState<string>("all");
  const [year, setYear] = useState<string>("all");

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 30 }, (_, i) => (currentYear - i).toString());

  const { data: genresData } = useGetMovieGenres();

  const isDiscover = tab === "discover";

  // Fetches based on tab
  const arabicQuery = useGetArabicMovies({ page }, { query: { enabled: tab === "arabic", queryKey: getGetArabicMoviesQueryKey({ page }) } });
  const popularQuery = useGetPopularMovies({ page }, { query: { enabled: tab === "popular", queryKey: getGetPopularMoviesQueryKey({ page }) } });
  const trendingQuery = useGetTrendingMovies({ page }, { query: { enabled: tab === "trending", queryKey: getGetTrendingMoviesQueryKey({ page }) } });
  const topRatedQuery = useGetTopRatedMovies({ page }, { query: { enabled: tab === "top-rated", queryKey: getGetTopRatedMoviesQueryKey({ page }) } });
  const upcomingQuery = useGetUpcomingMovies({ page }, { query: { enabled: tab === "upcoming", queryKey: getGetUpcomingMoviesQueryKey({ page }) } });

  const discoverParams = {
    page,
    genreId: genreId !== "all" ? Number(genreId) : undefined,
    year: year !== "all" ? Number(year) : undefined,
  };
  const discoverQuery = useDiscoverMovies(
    discoverParams,
    { query: { enabled: isDiscover, queryKey: getDiscoverMoviesQueryKey(discoverParams) } }
  );

  const activeQuery = 
    tab === "arabic" ? arabicQuery :
    tab === "popular" ? popularQuery :
    tab === "trending" ? trendingQuery :
    tab === "top-rated" ? topRatedQuery :
    tab === "upcoming" ? upcomingQuery :
    discoverQuery;

  const { data, isLoading, isFetching } = activeQuery;

  const handleTabChange = (v: string) => {
    setTab(v);
    setPage(1);
  };

  const handleGenreChange = (v: string) => {
    setGenreId(v);
    setPage(1);
    setTab("discover");
  };

  const handleYearChange = (v: string) => {
    setYear(v);
    setPage(1);
    setTab("discover");
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 md:px-8 py-8 mt-16">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div>
            <h1 className="text-3xl md:text-4xl font-black text-white mb-2">الأفلام</h1>
            <p className="text-white/60">استكشف أحدث وأفضل الأفلام العالمية</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Select value={genreId} onValueChange={handleGenreChange}>
              <SelectTrigger className="w-[140px] bg-white/5 border-white/10 text-white rounded-full">
                <SelectValue placeholder="التصنيف" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-950 border-white/10 text-white">
                <SelectItem value="all">كل التصنيفات</SelectItem>
                {genresData?.genres.map((g) => (
                  <SelectItem key={g.id} value={g.id.toString()}>{g.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={year} onValueChange={handleYearChange}>
              <SelectTrigger className="w-[120px] bg-white/5 border-white/10 text-white rounded-full">
                <SelectValue placeholder="السنة" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-950 border-white/10 text-white">
                <SelectItem value="all">كل السنوات</SelectItem>
                {years.map((y) => (
                  <SelectItem key={y} value={y}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Tabs value={tab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="w-full md:w-auto flex overflow-x-auto bg-transparent border-b border-white/10 rounded-none h-auto p-0 justify-start gap-6 hide-scrollbar mb-8">
            <TabsTrigger value="arabic" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3 pt-2 text-base data-[state=active]:text-primary text-white/60">عربية</TabsTrigger>
            <TabsTrigger value="popular" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3 pt-2 text-base data-[state=active]:text-primary text-white/60">شائعة</TabsTrigger>
            <TabsTrigger value="trending" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3 pt-2 text-base data-[state=active]:text-primary text-white/60">ترند</TabsTrigger>
            <TabsTrigger value="top-rated" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3 pt-2 text-base data-[state=active]:text-primary text-white/60">الأعلى تقييماً</TabsTrigger>
            <TabsTrigger value="upcoming" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3 pt-2 text-base data-[state=active]:text-primary text-white/60">قادم قريباً</TabsTrigger>
            <TabsTrigger value="discover" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3 pt-2 text-base data-[state=active]:text-primary text-white/60">استكشف</TabsTrigger>
          </TabsList>

          <div className="w-full min-h-[50vh]">
            {(isLoading || isFetching) ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
                {Array.from({ length: 12 }).map((_, i) => (
                  <MediaCardSkeleton key={i} />
                ))}
              </div>
            ) : !data?.results || data.results.length === 0 ? (
              <EmptyState type="movie" />
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
                  {data.results.map((movie) => (
                    <MediaCard
                      key={movie.id}
                      id={movie.id}
                      title={movie.title}
                      posterUrl={movie.posterUrl}
                      voteAverage={movie.voteAverage}
                      releaseDate={movie.releaseDate}
                      mediaType="movie"
                      href={`/movie/${movie.id}`}
                    />
                  ))}
                </div>
                <Pagination
                  currentPage={data.page}
                  totalPages={Math.min(data.totalPages, 500)} // TMDB limit
                  onPageChange={setPage}
                />
              </>
            )}
          </div>
        </Tabs>
      </div>
    </Layout>
  );
}