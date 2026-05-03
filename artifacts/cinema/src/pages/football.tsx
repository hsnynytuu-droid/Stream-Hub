import { useState } from "react";
import { Layout } from "@/components/layout";
import { useGetFootballFeed } from "@workspace/api-client-react";
import { Player, type EmbedSource } from "@/components/player";
import { Trophy, Calendar, Tv, Wifi } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface Channel {
  id: string;
  name: string;
  badge: string;
  badgeColor: string;
  logo: string;
  sources: EmbedSource[];
}

const BEIN_CHANNELS: Channel[] = [
  {
    id: "bein1",
    name: "beIN Sports HD 1",
    badge: "HD",
    badgeColor: "bg-emerald-500",
    logo: "1",
    sources: [
      { name: "مصدر 1", url: "https://streamtp2.com/global1.php?stream=beinsports1hd" },
      { name: "مصدر 2", url: "https://yallashoot.net/channels/beinsportshd1" },
      { name: "مصدر 3", url: "https://livetv.sx/r/36/beinsports1hd" },
    ],
  },
  {
    id: "bein2",
    name: "beIN Sports HD 2",
    badge: "HD",
    badgeColor: "bg-emerald-500",
    logo: "2",
    sources: [
      { name: "مصدر 1", url: "https://streamtp2.com/global1.php?stream=beinsports2hd" },
      { name: "مصدر 2", url: "https://yallashoot.net/channels/beinsportshd2" },
      { name: "مصدر 3", url: "https://livetv.sx/r/37/beinsports2hd" },
    ],
  },
  {
    id: "bein3",
    name: "beIN Sports HD 3",
    badge: "HD",
    badgeColor: "bg-emerald-500",
    logo: "3",
    sources: [
      { name: "مصدر 1", url: "https://streamtp2.com/global1.php?stream=beinsports3hd" },
      { name: "مصدر 2", url: "https://yallashoot.net/channels/beinsportshd3" },
      { name: "مصدر 3", url: "https://livetv.sx/r/38/beinsports3hd" },
    ],
  },
  {
    id: "bein4",
    name: "beIN Sports HD 4",
    badge: "HD",
    badgeColor: "bg-emerald-500",
    logo: "4",
    sources: [
      { name: "مصدر 1", url: "https://streamtp2.com/global1.php?stream=beinsports4hd" },
      { name: "مصدر 2", url: "https://yallashoot.net/channels/beinsportshd4" },
      { name: "مصدر 3", url: "https://livetv.sx/r/39/beinsports4hd" },
    ],
  },
  {
    id: "beinp1",
    name: "beIN Sports Premium 1",
    badge: "Premium",
    badgeColor: "bg-yellow-500",
    logo: "P1",
    sources: [
      { name: "مصدر 1", url: "https://streamtp2.com/global1.php?stream=beinsportspremium1" },
      { name: "مصدر 2", url: "https://yallashoot.net/channels/beinsportspremiumhd1" },
    ],
  },
  {
    id: "beinp2",
    name: "beIN Sports Premium 2",
    badge: "Premium",
    badgeColor: "bg-yellow-500",
    logo: "P2",
    sources: [
      { name: "مصدر 1", url: "https://streamtp2.com/global1.php?stream=beinsportspremium2" },
      { name: "مصدر 2", url: "https://yallashoot.net/channels/beinsportspremiumhd2" },
    ],
  },
  {
    id: "beinmax",
    name: "beIN Sports MAX",
    badge: "4K",
    badgeColor: "bg-purple-500",
    logo: "MAX",
    sources: [
      { name: "مصدر 1", url: "https://streamtp2.com/global1.php?stream=beinmaxhd" },
      { name: "مصدر 2", url: "https://yallashoot.net/channels/beinmax" },
    ],
  },
  {
    id: "bein5",
    name: "beIN Sports HD 5",
    badge: "HD",
    badgeColor: "bg-emerald-500",
    logo: "5",
    sources: [
      { name: "مصدر 1", url: "https://streamtp2.com/global1.php?stream=beinsports5hd" },
      { name: "مصدر 2", url: "https://yallashoot.net/channels/beinsportshd5" },
    ],
  },
  {
    id: "bein6",
    name: "beIN Sports HD 6",
    badge: "HD",
    badgeColor: "bg-emerald-500",
    logo: "6",
    sources: [
      { name: "مصدر 1", url: "https://streamtp2.com/global1.php?stream=beinsports6hd" },
      { name: "مصدر 2", url: "https://yallashoot.net/channels/beinsportshd6" },
    ],
  },
  {
    id: "bein7",
    name: "beIN Sports HD 7",
    badge: "HD",
    badgeColor: "bg-emerald-500",
    logo: "7",
    sources: [
      { name: "مصدر 1", url: "https://streamtp2.com/global1.php?stream=beinsports7hd" },
      { name: "مصدر 2", url: "https://yallashoot.net/channels/beinsportshd7" },
    ],
  },
];

interface SelectedStream {
  title: string;
  sources: EmbedSource[];
}

export default function Football() {
  const { data, isLoading, error } = useGetFootballFeed();
  const [selectedMatchUrl, setSelectedMatchUrl] = useState<string | null>(null);
  const [selectedChannel, setSelectedChannel] = useState<SelectedStream | null>(null);

  const { liveCount = 0, matches = [] } = data ?? {};
  const liveMatches = matches.filter((m) => m.isLive);
  const recentMatches = matches.filter((m) => !m.isLive);

  return (
    <Layout>
      <div className="container mx-auto px-4 md:px-8 py-8 mt-16">

        {/* ── Header ── */}
        <div className="flex items-center gap-4 mb-10">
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

        {/* ── beIN Sports Channels ── */}
        <section className="mb-14">
          <div className="flex items-center gap-3 mb-6">
            <Tv className="w-6 h-6 text-primary" />
            <h2 className="text-2xl font-bold text-white">قنوات beIN Sports</h2>
            <span className="bg-primary/15 text-primary border border-primary/30 text-xs font-bold px-2.5 py-1 rounded-full">
              بث مباشر
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {BEIN_CHANNELS.map((ch) => (
              <button
                key={ch.id}
                onClick={() => setSelectedChannel({ title: ch.name, sources: ch.sources })}
                className="group relative rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900 to-zinc-950 border border-white/10 hover:border-primary/40 transition-all hover:scale-[1.03] hover:shadow-xl hover:shadow-primary/10 p-5 flex flex-col items-center gap-3 text-center"
              >
                {/* Logo circle */}
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#8B0000] to-[#c0392b] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                  <span className="text-white font-black text-lg leading-none">{ch.logo}</span>
                </div>
                <div>
                  <p className="text-white font-bold text-sm leading-snug">{ch.name}</p>
                  <span className={`inline-block mt-1.5 text-white text-[10px] font-bold px-2 py-0.5 rounded-full ${ch.badgeColor}`}>
                    {ch.badge}
                  </span>
                </div>
                {/* Hover play indicator */}
                <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-center justify-center">
                  <div className="w-10 h-10 rounded-full bg-primary/90 flex items-center justify-center">
                    <div className="w-0 h-0 border-t-[7px] border-t-transparent border-l-[11px] border-l-white border-b-[7px] border-b-transparent mr-[-1px]" />
                  </div>
                </div>
              </button>
            ))}
          </div>
          <p className="text-zinc-500 text-xs mt-4 flex items-center gap-1.5">
            <Wifi className="w-3.5 h-3.5" />
            القنوات مقدّمة عبر بث مباشر — إذا لم تعمل قناة اضغط "تخطّ" لتجربة مصدر آخر
          </p>
        </section>

        {/* ── Live Matches from Scorebat ── */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="aspect-video bg-white/5 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : error || !data || matches.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-10 text-center text-white/50 mb-12">
            <Trophy className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">لا تتوفر مباريات حالياً. يرجى العودة لاحقاً.</p>
          </div>
        ) : (
          <div className="space-y-12">
            {liveMatches.length > 0 && (
              <section>
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                  <span className="w-2 h-8 bg-red-500 rounded-full"></span>
                  البث المباشر الآن
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {liveMatches.map((match) => (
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
                  {recentMatches.map((match) => (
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
                          {new Date(match.date).toLocaleDateString("ar-EG")}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      {/* ── Channel player dialog ── */}
      <Dialog open={!!selectedChannel} onOpenChange={(open) => !open && setSelectedChannel(null)}>
        <DialogContent className="max-w-4xl p-0 bg-black border-white/10 overflow-hidden [&>button]:text-white">
          <DialogTitle className="sr-only">{selectedChannel?.title ?? "قناة beIN Sports"}</DialogTitle>
          <DialogDescription className="sr-only">بث مباشر</DialogDescription>
          {selectedChannel && (
            <Player
              embedUrl={selectedChannel.sources[0]!.url}
              sources={selectedChannel.sources}
              title={selectedChannel.title}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* ── Match player dialog ── */}
      <Dialog open={!!selectedMatchUrl} onOpenChange={(open) => !open && setSelectedMatchUrl(null)}>
        <DialogContent className="max-w-4xl p-0 bg-black border-white/10 overflow-hidden [&>button]:text-white">
          <DialogTitle className="sr-only">مباراة</DialogTitle>
          <DialogDescription className="sr-only">مشاهدة المباراة</DialogDescription>
          {selectedMatchUrl && <Player embedUrl={selectedMatchUrl} />}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
