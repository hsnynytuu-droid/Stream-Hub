import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import healthRouter from "./health";
import homeRouter from "./home";
import moviesRouter from "./movies";
import tvRouter from "./tv";
import searchRouter from "./search";
import footballRouter from "./football";
import probeRouter from "./probe";
import youtubeRouter from "./youtube";
import arabicRouter from "./arabic";

const router: IRouter = Router();

router.use(healthRouter);
router.use(homeRouter);
router.use(probeRouter);
router.use(moviesRouter);
router.use(tvRouter);
router.use(searchRouter);
router.use(footballRouter);
router.use(youtubeRouter);
router.use(arabicRouter);

// Centralized error handler so upstream/parse errors return JSON
router.use((err: unknown, req: Request, res: Response, _next: NextFunction): void => {
  req.log.error({ err }, "Route error");
  const message = err instanceof Error ? err.message : "Internal server error";
  res.status(500).json({ error: message });
});

export default router;
