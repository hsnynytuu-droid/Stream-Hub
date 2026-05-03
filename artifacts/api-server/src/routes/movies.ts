import { Router, type IRouter } from "express";
import {
  GetTrendingMoviesQueryParams,
  GetPopularMoviesQueryParams,
  GetTopRatedMoviesQueryParams,
  GetUpcomingMoviesQueryParams,
  GetArabicMoviesQueryParams,
  DiscoverMoviesQueryParams,
  GetMovieDetailsParams,
  GetMovieDownloadsParams,
  GetTrendingMoviesResponse,
  GetPopularMoviesResponse,
  GetTopRatedMoviesResponse,
  GetUpcomingMoviesResponse,
  GetArabicMoviesResponse,
  GetMovieGenresResponse,
  DiscoverMoviesResponse,
  GetMovieDetailsResponse,
  GetMovieDownloadsResponse,
} from "@workspace/api-zod";
import {
  tmdb,
  movieEmbedUrl,
  movieEmbedSources,
  posterUrl,
  backdropUrl,
  type TmdbMovie,
  type TmdbPaged,
  type TmdbGenre,
} from "../lib/tmdb";
import { mapMovie } from "../lib/mappers";
import { fetchYtsByImdb, buildMagnet } from "../lib/yts";

const router: IRouter = Router();

router.get("/movies/trending", async (req, res): Promise<void> => {
  const q = GetTrendingMoviesQueryParams.parse(req.query);
  const data = await tmdb<TmdbPaged<TmdbMovie>>("/trending/movie/day", {
    page: q.page,
  });
  res.json(
    GetTrendingMoviesResponse.parse({
      page: data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      results: data.results.map(mapMovie),
    }),
  );
});

router.get("/movies/popular", async (req, res): Promise<void> => {
  const q = GetPopularMoviesQueryParams.parse(req.query);
  const data = await tmdb<TmdbPaged<TmdbMovie>>("/movie/popular", {
    page: q.page,
  });
  res.json(
    GetPopularMoviesResponse.parse({
      page: data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      results: data.results.map(mapMovie),
    }),
  );
});

router.get("/movies/top-rated", async (req, res): Promise<void> => {
  const q = GetTopRatedMoviesQueryParams.parse(req.query);
  const data = await tmdb<TmdbPaged<TmdbMovie>>("/movie/top_rated", {
    page: q.page,
  });
  res.json(
    GetTopRatedMoviesResponse.parse({
      page: data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      results: data.results.map(mapMovie),
    }),
  );
});

router.get("/movies/upcoming", async (req, res): Promise<void> => {
  const q = GetUpcomingMoviesQueryParams.parse(req.query);
  const data = await tmdb<TmdbPaged<TmdbMovie>>("/movie/upcoming", {
    page: q.page,
  });
  res.json(
    GetUpcomingMoviesResponse.parse({
      page: data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      results: data.results.map(mapMovie),
    }),
  );
});

router.get("/movies/arabic", async (req, res): Promise<void> => {
  const q = GetArabicMoviesQueryParams.parse(req.query);
  const data = await tmdb<TmdbPaged<TmdbMovie>>("/discover/movie", {
    page: q.page,
    with_original_language: "ar",
    sort_by: "popularity.desc",
    include_adult: "false",
    "vote_count.gte": 5,
  });
  res.json(
    GetArabicMoviesResponse.parse({
      page: data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      results: data.results.map(mapMovie),
    }),
  );
});

router.get("/movies/genres", async (_req, res): Promise<void> => {
  const data = await tmdb<{ genres: TmdbGenre[] }>("/genre/movie/list");
  res.json(GetMovieGenresResponse.parse({ genres: data.genres }));
});

router.get("/movies/discover", async (req, res): Promise<void> => {
  const q = DiscoverMoviesQueryParams.parse(req.query);
  const data = await tmdb<TmdbPaged<TmdbMovie>>("/discover/movie", {
    page: q.page,
    with_genres: q.genreId,
    primary_release_year: q.year,
    sort_by: q.sortBy ?? "popularity.desc",
    include_adult: "false",
  });
  res.json(
    DiscoverMoviesResponse.parse({
      page: data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      results: data.results.map(mapMovie),
    }),
  );
});

interface TmdbMovieDetails {
  id: number;
  imdb_id: string | null;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  runtime: number | null;
  tagline: string | null;
  genres: TmdbGenre[];
  original_language: string;
}

router.get("/movies/:id", async (req, res): Promise<void> => {
  const params = GetMovieDetailsParams.parse(req.params);
  const [details, recs] = await Promise.all([
    tmdb<TmdbMovieDetails>(`/movie/${params.id}`),
    tmdb<TmdbPaged<TmdbMovie>>(`/movie/${params.id}/recommendations`),
  ]);

  const embedOpts = { title: details.title, originalLanguage: details.original_language };

  res.json(
    GetMovieDetailsResponse.parse({
      id: details.id,
      imdbId: details.imdb_id,
      title: details.title,
      originalLanguage: details.original_language,
      overview: details.overview ?? "",
      posterUrl: posterUrl(details.poster_path),
      backdropUrl: backdropUrl(details.backdrop_path),
      releaseDate: details.release_date ?? "",
      voteAverage: details.vote_average ?? 0,
      runtime: details.runtime,
      tagline: details.tagline,
      genres: details.genres,
      embedUrl: movieEmbedUrl(details.id),
      embedSources: movieEmbedSources(details.id, embedOpts),
      recommendations: recs.results.slice(0, 12).map(mapMovie),
    }),
  );
});

router.get("/movies/:id/downloads", async (req, res): Promise<void> => {
  const params = GetMovieDownloadsParams.parse(req.params);
  const details = await tmdb<TmdbMovieDetails & { imdb_id: string | null }>(
    `/movie/${params.id}`,
  );
  if (!details.imdb_id) {
    res.json(
      GetMovieDownloadsResponse.parse({
        available: false,
        title: details.title,
        year: details.release_date
          ? Number(details.release_date.slice(0, 4))
          : null,
        options: [],
        message: "لا يتوفر معرّف IMDB لهذا الفيلم.",
      }),
    );
    return;
  }

  const yts = await fetchYtsByImdb(details.imdb_id);
  if (!yts || !yts.torrents || yts.torrents.length === 0) {
    res.json(
      GetMovieDownloadsResponse.parse({
        available: false,
        title: details.title,
        year: details.release_date
          ? Number(details.release_date.slice(0, 4))
          : null,
        options: [],
        message:
          "لا تتوفر روابط تنزيل لهذا الفيلم حالياً. جرّب فيلماً آخر أو شاهده مباشرة من المشغل.",
      }),
    );
    return;
  }

  const titleForMagnet = yts.title_english || yts.title || details.title;
  const options = yts.torrents.map((t) => ({
    quality: t.quality,
    type: t.type,
    sizeBytes: t.size_bytes,
    sizeText: t.size,
    magnet: buildMagnet(t.hash, titleForMagnet, t.quality),
    torrentUrl: t.url,
    seeds: t.seeds,
    peers: t.peers,
  }));

  res.json(
    GetMovieDownloadsResponse.parse({
      available: true,
      title: yts.title,
      year: yts.year,
      options,
    }),
  );
});

export default router;
