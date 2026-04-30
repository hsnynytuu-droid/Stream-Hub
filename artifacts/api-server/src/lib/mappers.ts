import type { TmdbMovie, TmdbTv } from "./tmdb";
import { backdropUrl, posterUrl } from "./tmdb";

export function mapMovie(m: TmdbMovie) {
  return {
    id: m.id,
    title: m.title,
    overview: m.overview ?? "",
    posterUrl: posterUrl(m.poster_path),
    backdropUrl: backdropUrl(m.backdrop_path),
    releaseDate: m.release_date ?? "",
    voteAverage: m.vote_average ?? 0,
    genreIds: m.genre_ids ?? [],
  };
}

export function mapTv(t: TmdbTv) {
  return {
    id: t.id,
    name: t.name,
    overview: t.overview ?? "",
    posterUrl: posterUrl(t.poster_path),
    backdropUrl: backdropUrl(t.backdrop_path),
    firstAirDate: t.first_air_date ?? "",
    voteAverage: t.vote_average ?? 0,
    genreIds: t.genre_ids ?? [],
  };
}
