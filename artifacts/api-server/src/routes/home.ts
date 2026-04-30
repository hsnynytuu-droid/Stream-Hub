import { Router, type IRouter } from "express";
import { GetHomeResponse } from "@workspace/api-zod";
import {
  tmdb,
  movieEmbedUrl,
  movieEmbedSources,
  posterUrl,
  backdropUrl,
  type TmdbMovie,
  type TmdbTv,
  type TmdbPaged,
  type TmdbGenre,
} from "../lib/tmdb";
import { mapMovie, mapTv } from "../lib/mappers";
import { fetchScorebatFeed, isLiveMatch } from "../lib/scorebat";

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
}

const router: IRouter = Router();

router.get("/home", async (_req, res): Promise<void> => {
  const [
    trendingMovies,
    popularMovies,
    topRatedMovies,
    upcomingMovies,
    trendingTv,
    popularTv,
    topRatedTv,
    arabicMovies,
    arabicTv,
    feed,
  ] = await Promise.all([
    tmdb<TmdbPaged<TmdbMovie>>("/trending/movie/day"),
    tmdb<TmdbPaged<TmdbMovie>>("/movie/popular"),
    tmdb<TmdbPaged<TmdbMovie>>("/movie/top_rated"),
    tmdb<TmdbPaged<TmdbMovie>>("/movie/upcoming"),
    tmdb<TmdbPaged<TmdbTv>>("/trending/tv/day"),
    tmdb<TmdbPaged<TmdbTv>>("/tv/popular"),
    tmdb<TmdbPaged<TmdbTv>>("/tv/top_rated"),
    tmdb<TmdbPaged<TmdbMovie>>("/discover/movie", {
      with_original_language: "ar",
      sort_by: "popularity.desc",
      include_adult: "false",
      "vote_count.gte": 5,
    }),
    tmdb<TmdbPaged<TmdbTv>>("/discover/tv", {
      with_original_language: "ar",
      sort_by: "popularity.desc",
      include_adult: "false",
      "vote_count.gte": 5,
    }),
    fetchScorebatFeed(),
  ]);

  // Pick a hero from trending movies that has a backdrop
  const heroCandidate =
    trendingMovies.results.find((m) => m.backdrop_path) ??
    trendingMovies.results[0];

  if (!heroCandidate) {
    res.status(502).json({ error: "Unable to load home feed" });
    return;
  }

  const heroDetails = await tmdb<TmdbMovieDetails>(
    `/movie/${heroCandidate.id}`,
  );

  const liveCount = feed.response.filter(isLiveMatch).length;

  res.json(
    GetHomeResponse.parse({
      hero: {
        id: heroDetails.id,
        imdbId: heroDetails.imdb_id,
        title: heroDetails.title,
        overview: heroDetails.overview ?? "",
        posterUrl: posterUrl(heroDetails.poster_path),
        backdropUrl: backdropUrl(heroDetails.backdrop_path),
        releaseDate: heroDetails.release_date ?? "",
        voteAverage: heroDetails.vote_average ?? 0,
        runtime: heroDetails.runtime,
        tagline: heroDetails.tagline,
        genres: heroDetails.genres ?? [],
        embedUrl: movieEmbedUrl(heroDetails.id),
        embedSources: movieEmbedSources(heroDetails.id),
      },
      trendingMovies: trendingMovies.results.slice(0, 18).map(mapMovie),
      popularMovies: popularMovies.results.slice(0, 18).map(mapMovie),
      topRatedMovies: topRatedMovies.results.slice(0, 18).map(mapMovie),
      upcomingMovies: upcomingMovies.results.slice(0, 18).map(mapMovie),
      trendingTv: trendingTv.results.slice(0, 18).map(mapTv),
      popularTv: popularTv.results.slice(0, 18).map(mapTv),
      topRatedTv: topRatedTv.results.slice(0, 18).map(mapTv),
      arabicMovies: arabicMovies.results.slice(0, 18).map(mapMovie),
      arabicTv: arabicTv.results.slice(0, 18).map(mapTv),
      liveFootballCount: liveCount,
    }),
  );
});

export default router;
