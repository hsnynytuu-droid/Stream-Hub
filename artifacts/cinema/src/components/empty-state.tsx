import { Film, Tv, Trophy, SearchX } from "lucide-react";

interface EmptyStateProps {
  title?: string;
  description?: string;
  type?: "movie" | "tv" | "football" | "search";
}

export function EmptyState({ 
  title = "لا توجد نتائج", 
  description = "لم نتمكن من العثور على ما تبحث عنه. حاول استخدام كلمات مفتاحية مختلفة.",
  type = "search"
}: EmptyStateProps) {
  
  const Icon = {
    movie: Film,
    tv: Tv,
    football: Trophy,
    search: SearchX
  }[type];

  return (
    <div className="flex flex-col items-center justify-center p-12 text-center min-h-[400px]">
      <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-6">
        <Icon className="w-12 h-12 text-white/20" />
      </div>
      <h3 className="text-2xl font-bold text-white mb-2">{title}</h3>
      <p className="text-white/60 max-w-md mx-auto leading-relaxed">
        {description}
      </p>
    </div>
  );
}