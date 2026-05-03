import { Router, type IRouter } from "express";
import {
  GetTrendingTvQueryParams,
  GetPopularTvQueryParams,
  GetTopRatedTvQueryParams,
  GetAiringTodayTvQueryParams,
  GetArabicTvQueryParams,
  DiscoverTvQueryParams,
  GetTvDetailsParams,
  GetTvSeasonParams,
  GetTrendingTvResponse,
  GetPopularTvResponse,
  GetTopRatedTvResponse,
  GetAiringTodayTvResponse,
  GetArabicTvResponse,
  GetTvGenresResponse,
  DiscoverTvResponse,
  GetTvDetailsResponse,
  GetTvSeasonResponse,
} from "@workspace/api-zod";
import {
  tmdb,
  posterUrl,
  backdropUrl,
  stillUrl,
  tvEpisodeEmbedUrl,
  tvEpisodeEmbedSources,
  type TmdbTv,
  type TmdbPaged,
  type TmdbGenre,
} from "../lib/tmdb";
import { mapTv } from "../lib/mappers";

const router: IRouter = Router();

router.get("/tv/trending", async (req, res): Promise<void> => {
  const q = GetTrendingTvQueryParams.parse(req.query);
  const data = await tmdb<TmdbPaged<TmdbTv>>("/trending/tv/day", {
    page: q.page,
  });
  res.json(
    GetTrendingTvResponse.parse({
      page: data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      results: data.results.map(mapTv),
    }),
  );
});

router.get("/tv/popular", async (req, res): Promise<void> => {
  const q = GetPopularTvQueryParams.parse(req.query);
  const data = await tmdb<TmdbPaged<TmdbTv>>("/tv/popular", { page: q.page });
  res.json(
    GetPopularTvResponse.parse({
      page: data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      results: data.results.map(mapTv),
    }),
  );
});

router.get("/tv/top-rated", async (req, res): Promise<void> => {
  const q = GetTopRatedTvQueryParams.parse(req.query);
  const data = await tmdb<TmdbPaged<TmdbTv>>("/tv/top_rated", { page: q.page });
  res.json(
    GetTopRatedTvResponse.parse({
      page: data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      results: data.results.map(mapTv),
    }),
  );
});

router.get("/tv/airing-today", async (req, res): Promise<void> => {
  const q = GetAiringTodayTvQueryParams.parse(req.query);
  const data = await tmdb<TmdbPaged<TmdbTv>>("/tv/airing_today", {
    page: q.page,
  });
  res.json(
    GetAiringTodayTvResponse.parse({
      page: data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      results: data.results.map(mapTv),
    }),
  );
});

router.get("/tv/arabic", async (req, res): Promise<void> => {
  const q = GetArabicTvQueryParams.parse(req.query);
  const data = await tmdb<TmdbPaged<TmdbTv>>("/discover/tv", {
    page: q.page,
    with_original_language: "ar",
    sort_by: "popularity.desc",
    include_adult: "false",
    "vote_count.gte": 5,
  });
  res.json(
    GetArabicTvResponse.parse({
      page: data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      results: data.results.map(mapTv),
    }),
  );
});

router.get("/tv/genres", async (_req, res): Promise<void> => {
  const data = await tmdb<{ genres: TmdbGenre[] }>("/genre/tv/list");
  res.json(GetTvGenresResponse.parse({ genres: data.genres }));
});

router.get("/tv/discover", async (req, res): Promise<void> => {
  const q = DiscoverTvQueryParams.parse(req.query);
  const data = await tmdb<TmdbPaged<TmdbTv>>("/discover/tv", {
    page: q.page,
    with_genres: q.genreId,
    first_air_date_year: q.year,
    sort_by: q.sortBy ?? "popularity.desc",
    include_adult: "false",
  });
  res.json(
    DiscoverTvResponse.parse({
      page: data.page,
      totalPages: data.total_pages,
      totalResults: data.total_results,
      results: data.results.map(mapTv),
    }),
  );
});

interface TmdbSeasonSummary {
  id: number;
  season_number: number;
  name: string;
  overview: string | null;
  episode_count: number;
  air_date: string | null;
  poster_path: string | null;
}

interface TmdbTvDetails {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  first_air_date: string;
  vote_average: number;
  number_of_seasons: number;
  number_of_episodes: number;
  tagline: string | null;
  genres: TmdbGenre[];
  seasons: TmdbSeasonSummary[];
  original_language: string;
}

router.get("/tv/:id", async (req, res): Promise<void> => {
  const params = GetTvDetailsParams.parse(req.params);
  const [details, recs] = await Promise.all([
    tmdb<TmdbTvDetails>(`/tv/${params.id}`),
    tmdb<TmdbPaged<TmdbTv>>(`/tv/${params.id}/recommendations`),
  ]);

  const seasons = (details.seasons ?? [])
    .filter((s) => s.season_number >= 1)
    .map((s) => ({
      id: s.id,
      seasonNumber: s.season_number,
      name: s.name,
      overview: s.overview ?? null,
      episodeCount: s.episode_count,
      airDate: s.air_date,
      posterUrl: posterUrl(s.poster_path),
    }));

  res.json(
    GetTvDetailsResponse.parse({
      id: details.id,
      name: details.name,
      originalLanguage: details.original_language,
      overview: details.overview ?? "",
      posterUrl: posterUrl(details.poster_path),
      backdropUrl: backdropUrl(details.backdrop_path),
      firstAirDate: details.first_air_date ?? "",
      voteAverage: details.vote_average ?? 0,
      numberOfSeasons: details.number_of_seasons ?? 0,
      numberOfEpisodes: details.number_of_episodes ?? 0,
      tagline: details.tagline,
      genres: details.genres ?? [],
      seasons,
      recommendations: recs.results.slice(0, 12).map(mapTv),
    }),
  );
});

interface TmdbEpisode {
  id: number;
  episode_number: number;
  season_number: number;
  name: string;
  overview: string;
  air_date: string | null;
  still_path: string | null;
  vote_average: number | null;
  runtime: number | null;
}

interface TmdbSeasonDetails {
  id: number;
  season_number: number;
  name: string;
  overview: string | null;
  air_date: string | null;
  poster_path: string | null;
  episodes: TmdbEpisode[];
}

router.get("/tv/:id/season/:seasonNumber", async (req, res): Promise<void> => {
  const params = GetTvSeasonParams.parse(req.params);
  const [data, showDetails] = await Promise.all([
    tmdb<TmdbSeasonDetails>(`/tv/${params.id}/season/${params.seasonNumber}`),
    tmdb<Pick<TmdbTvDetails, "original_language" | "name">>(`/tv/${params.id}`),
  ]);

  const embedOpts = {
    title: showDetails.name,
    originalLanguage: showDetails.original_language,
  };

  res.json(
    GetTvSeasonResponse.parse({
      id: data.id,
      seasonNumber: data.season_number,
      name: data.name,
      overview: data.overview,
      airDate: data.air_date,
      posterUrl: posterUrl(data.poster_path),
      episodes: (data.episodes ?? []).map((e) => ({
        id: e.id,
        episodeNumber: e.episode_number,
        seasonNumber: e.season_number,
        name: e.name,
        overview: e.overview ?? "",
        airDate: e.air_date,
        stillUrl: stillUrl(e.still_path),
        voteAverage: e.vote_average,
        runtime: e.runtime,
        embedUrl: tvEpisodeEmbedUrl(params.id, e.season_number, e.episode_number),
        embedSources: tvEpisodeEmbedSources(
          params.id,
          e.season_number,
          e.episode_number,
          embedOpts,
        ),
      })),
    }),
  );
});

export default router;
