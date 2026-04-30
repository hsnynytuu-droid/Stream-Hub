import { useState } from "react";
import { Layout } from "@/components/layout";
import { useGetFootballFeed } from "@workspace/api-client-react";
import { Player } from "@/components/player";
import { EmptyState } from "@/components/empty-state";
import { Trophy, Calendar } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";

export default function Football() {
  const { data, isLoading, error } = useGetFootballFeed();
  const [selectedMatchUrl, setSelectedMatchUrl] = useState<string | null>(null);

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 md:px-8 py-8 mt-16">
          <div className="w-64 h-10 bg-white/5 rounded animate-pulse mb-8" />
          <div className="w-full aspect-video bg-white/5 rounded-xl animate-pulse mb-12" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="aspect-video bg-white/5 rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !data) {
    return (
      <Layout>
        <div className="min-h-[50vh] flex items-center justify-center flex-col gap-4">
          <p className="text-xl text-white/60">حدث خطأ أثناء تحميل المباريات.</p>
        </div>
      </Layout>
    );
  }

  const { liveCount, matches } = data;
  const liveMatches = matches.filter(m => m.isLive);
  const recentMatches = matches.filter(m => !m.isLive);

  return (
    <Layout>
      <div className="container mx-auto px-4 md:px-8 py-8 mt-16">
        <div className="flex items-center gap-4 mb-8">
          <h1 className="text-3xl md:text-4xl font-black text-white">كرة قدم مباشر</h1>
          {liveCount > 0 && (
            <div className="bg-red-500/10 text-red-500 border border-red-500/20 rounded-full px-4 py-1.5 text-sm font-bold flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              {liveCount} مباريات مباشرة
            </div>
          )}
        </div>

        {matches.length === 0 ? (
          <EmptyState type="football" title="لا توجد مباريات" description="لا تتوفر أي مباريات حالياً. يرجى العودة لاحقاً." />
        ) : (
          <div className="space-y-12">
            {liveMatches.length > 0 && (
              <section>
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                  <span className="w-2 h-8 bg-red-500 rounded-full"></span>
                  البث المباشر الآن
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {liveMatches.map(match => (
                    <div key={match.id} className="space-y-4">
                      <Player embedUrl={match.embedUrl} title={match.title} />
                      <div>
                        <h3 className="text-xl font-bold text-white mb-1">{match.title}</h3>
                        <p className="text-primary font-medium">{match.competition}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {recentMatches.length > 0 && (
              <section>
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                  <span className="w-2 h-8 bg-primary rounded-full"></span>
                  مباريات سابقة وملخصات
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {recentMatches.map(match => (
                    <button
                      key={match.id}
                      onClick={() => setSelectedMatchUrl(match.embedUrl)}
                      className="group text-right text-start w-full outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
                    >
                      <div className="relative aspect-video rounded-xl overflow-hidden bg-zinc-900 border border-white/10 mb-3">
                        {match.thumbnailUrl ? (
                          <img
                            src={match.thumbnailUrl}
                            alt={match.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-white/20">
                            <Trophy className="w-12 h-12" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground">
                            <div className="w-0 h-0 border-t-8 border-t-transparent border-l-[12px] border-l-current border-b-8 border-b-transparent ml-1"></div>
                          </div>
                        </div>
                      </div>
                      <h3 className="font-bold text-white mb-1 line-clamp-2">{match.title}</h3>
                      <div className="flex items-center justify-between text-sm text-white/60">
                        <span className="text-primary">{match.competition}</span>
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {new Date(match.date).toLocaleDateString('ar-EG')}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        <Dialog open={!!selectedMatchUrl} onOpenChange={(open) => !open && setSelectedMatchUrl(null)}>
          <DialogContent className="max-w-4xl p-0 bg-black border-white/10 overflow-hidden [&>button]:text-white">
            {selectedMatchUrl && <Player embedUrl={selectedMatchUrl} />}
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}