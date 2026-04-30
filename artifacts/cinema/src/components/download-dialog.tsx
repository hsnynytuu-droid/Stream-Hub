import { useGetMovieDownloads } from "@workspace/api-client-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Loader2, Download, Magnet, FileDown, ExternalLink, Info } from "lucide-react";

interface DownloadDialogProps {
  movieId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DownloadDialog({ movieId, open, onOpenChange }: DownloadDialogProps) {
  const { data, isLoading, error } = useGetMovieDownloads(movieId, {
    query: {
      enabled: open,
      queryKey: ["/api/movies/", movieId, "/downloads"] as any,
      staleTime: 5 * 60 * 1000,
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-zinc-950 border-white/10 text-white max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-3">
            <Download className="w-6 h-6 text-primary" />
            تنزيل الفيلم
          </DialogTitle>
          <DialogDescription className="text-white/60">
            اختر الجودة المناسبة وحمّلها على جهازك. الترجمة العربية متاحة من داخل المشغل بعد المشاهدة.
          </DialogDescription>
        </DialogHeader>

        {isLoading && (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <span className="text-zinc-400 text-sm">جاري البحث عن روابط التنزيل…</span>
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-200 text-sm">
            تعذّر جلب روابط التنزيل، حاول لاحقاً.
          </div>
        )}

        {data && !data.available && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-amber-100 text-sm flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <span>{data.message ?? "لا تتوفر روابط تنزيل لهذا الفيلم حالياً."}</span>
          </div>
        )}

        {data && data.available && data.options.length > 0 && (
          <>
            <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3 text-xs sm:text-sm text-blue-100 flex gap-2 mb-4">
              <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-blue-300" />
              <div className="space-y-1">
                <p>تحتاج إلى برنامج تورنت مثل <strong>qBittorrent</strong> أو <strong>µTorrent</strong> لتنزيل الفيلم.</p>
                <p className="text-blue-200/70">انسخ رابط Magnet ثم افتحه في برنامج التورنت، أو حمّل ملف Torrent مباشرة.</p>
              </div>
            </div>

            <div className="space-y-2">
              {data.options.map((opt, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-white/10 bg-zinc-900/60 p-4 flex flex-col sm:flex-row sm:items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="px-2.5 py-1 rounded-md bg-primary text-primary-foreground font-bold text-sm">
                        {opt.quality}
                      </span>
                      <span className="text-zinc-400 text-sm uppercase">{opt.type}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
                      <span>الحجم: <span className="text-zinc-200 font-medium">{opt.sizeText}</span></span>
                      {typeof opt.seeds === "number" && (
                        <span>المصادر: <span className="text-emerald-400 font-medium">{opt.seeds}</span></span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <a
                      href={opt.magnet}
                      className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground px-3 py-2 rounded-lg text-sm font-bold transition-colors"
                    >
                      <Magnet className="w-4 h-4" />
                      Magnet
                    </a>
                    {opt.torrentUrl && (
                      <a
                        href={opt.torrentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-white px-3 py-2 rounded-lg text-sm font-bold transition-colors border border-white/10"
                      >
                        <FileDown className="w-4 h-4" />
                        Torrent
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="text-xs text-zinc-500 mt-4 flex items-center gap-1.5">
              <ExternalLink className="w-3 h-3" />
              <span>الروابط مقدّمة عبر شبكة YTS العامة</span>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
