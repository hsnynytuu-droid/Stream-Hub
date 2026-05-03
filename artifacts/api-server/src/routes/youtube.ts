import { Router, type IRouter } from "express";
import { tmdb } from "../lib/tmdb";
import { findYouTubeTvId, findYouTubeMovieId } from "../lib/youtube";

const router: IRouter = Router();

router.get("/youtube/tv/:tmdbId/:season/:episode", async (req, res): Promise<void> => {
  const tmdbId = Number(req.params["tmdbId"]);
  const season = Number(req.params["season"]);
  const episode = Number(req.params["episode"]);

  if (!tmdbId || !season || !episode) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }

  try {
    const show = await tmdb<{ name: string; original_name?: string }>(`/tv/${tmdbId}`);
    const title = show.original_name || show.name;
    const videoId = await findYouTubeTvId(title, season, episode);
    if (!videoId) {
      res.json({ videoId: null, embedUrl: null });
      return;
    }
    res.json({
      videoId,
      embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`,
    });
  } catch (err) {
    req.log.warn({ err }, "YouTube TV search failed");
    res.json({ videoId: null, embedUrl: null });
  }
});

router.get("/youtube/movie/:tmdbId", async (req, res): Promise<void> => {
  const tmdbId = Number(req.params["tmdbId"]);
  if (!tmdbId) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }

  try {
    const movie = await tmdb<{ title: string; original_title?: string; release_date?: string }>(
      `/movie/${tmdbId}`,
    );
    const title = movie.original_title || movie.title;
    const year = movie.release_date ? Number(movie.release_date.slice(0, 4)) : null;
    const videoId = await findYouTubeMovieId(title, year);
    if (!videoId) {
      res.json({ videoId: null, embedUrl: null });
      return;
    }
    res.json({
      videoId,
      embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`,
    });
  } catch (err) {
    req.log.warn({ err }, "YouTube movie search failed");
    res.json({ videoId: null, embedUrl: null });
  }
});

export default router;
