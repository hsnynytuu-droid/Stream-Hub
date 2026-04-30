import { Button } from "./ui/button";
import { ChevronRight, ChevronLeft } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-4 py-8">
      <Button
        variant="outline"
        size="icon"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        className="w-10 h-10 rounded-full border-white/10 bg-white/5 hover:bg-white/10 hover:text-white"
      >
        <ChevronRight className="w-5 h-5" /> {/* RTL: Right is previous */}
      </Button>
      
      <span className="text-sm font-medium text-white/70">
        صفحة {currentPage} من {totalPages}
      </span>

      <Button
        variant="outline"
        size="icon"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="w-10 h-10 rounded-full border-white/10 bg-white/5 hover:bg-white/10 hover:text-white"
      >
        <ChevronLeft className="w-5 h-5" /> {/* RTL: Left is next */}
      </Button>
    </div>
  );
}