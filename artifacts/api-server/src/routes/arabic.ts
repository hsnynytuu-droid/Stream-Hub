import { Router } from "express";
import { resolveArabicEmbed } from "../lib/arabic-resolver";

const router = Router();

router.get("/arabic/movie/:tmdbId", async (req, res): Promise<void> => {
  const title = String(req.query["title"] ?? "").trim();
  if (!title) {
    res.json({ url: null });
    return;
  }
  const url = await resolveArabicEmbed(title, "movie");
  res.json({ url });
});

router.get(
  "/arabic/tv/:tmdbId/:season/:episode",
  async (req, res): Promise<void> => {
    const season = Number(req.params["season"]);
    const episode = Number(req.params["episode"]);
    const title = String(req.query["title"] ?? "").trim();
    if (!title || isNaN(season) || isNaN(episode)) {
      res.json({ url: null });
      return;
    }
    const url = await resolveArabicEmbed(title, "tv", season, episode);
    res.json({ url });
  },
);

export default router;
