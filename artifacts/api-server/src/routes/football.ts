import { Router, type IRouter } from "express";
import { GetFootballFeedResponse } from "@workspace/api-zod";
import {
  fetchScorebatFeed,
  isLiveMatch,
  extractEmbedSrc,
} from "../lib/scorebat";

const router: IRouter = Router();

router.get("/football/feed", async (_req, res): Promise<void> => {
  const feed = await fetchScorebatFeed();

  const matches = feed.response.flatMap((m, idx) => {
    const live = isLiveMatch(m);
    const firstVideo = m.videos?.[0];
    if (!firstVideo) return [];
    const embedSrc =
      extractEmbedSrc(firstVideo.embed) ?? firstVideo.embed;

    return [
      {
        id: `${idx}-${encodeURIComponent(m.title).slice(0, 60)}`,
        title: m.title,
        competition: m.competition ?? "",
        date: m.date,
        isLive: live,
        thumbnailUrl: m.thumbnail ?? null,
        embedUrl: embedSrc,
        sourceUrl: m.matchviewUrl ?? null,
      },
    ];
  });

  // Live first, then by date desc
  matches.sort((a, b) => {
    if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  const liveCount = matches.filter((m) => m.isLive).length;

  res.json(
    GetFootballFeedResponse.parse({
      liveCount,
      matches,
    }),
  );
});

export default router;
