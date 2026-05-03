import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { MediaCard, MediaCardSkeleton } from "@/components/media-card";
import { Pagination } from "@/components/pagination";
import { EmptyState } from "@/components/empty-state";
import { useSearchAll, getSearchAllQueryKey } from "@workspace/api-client-react";

export default function SearchPage() {
  const [location] = useLocation();
  const [page, setPage] = useState(1);
  const searchParams = new URLSearchParams(window.location.search);
  const q = searchParams.get("q") || "";

  // Reset page when search query changes
  useEffect(() => {
    setPage(1);
  }, [q]);

  const { data, isLoading, isFetching } = useSearchAll({ q, page }, {
    query: {
      enabled: !!q,
      queryKey: getSearchAllQueryKey({ q, page }),
    }
  });

  return (
    <Layout>
      <div className="container mx-auto px-4 md:px-8 py-8 mt-16">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-black text-white mb-2">نتائج البحث</h1>
          <p className="text-white/60">
            {q ? `عرض النتائج لـ "${q}"` : "أدخل كلمة للبحث"}
          </p>
        </div>

        <div className="w-full min-h-[50vh]">
          {!q ? (
            <EmptyState type="search" title="ابحث عن شيء ما" description="اكتب اسم فيلم أو مسلسل للبحث عنه." />
          ) : (isLoading || isFetching) ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
              {Array.from({ length: 12 }).map((_, i) => (
                <MediaCardSkeleton key={i} />
              ))}
            </div>
          ) : !data?.results || data.results.length === 0 ? (
            <EmptyState type="search" />
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
                {data.results.map((item) => (
                  <MediaCard
                    key={`${item.mediaType}-${item.id}`}
                    id={item.id}
                    title={item.title}
                    posterUrl={item.posterUrl}
                    voteAverage={item.voteAverage}
                    releaseDate={item.releaseDate}
                    mediaType={item.mediaType as "movie" | "tv"}
                    href={`/${item.mediaType}/${item.id}`}
                  />
                ))}
              </div>
              <Pagination
                currentPage={data.page}
                totalPages={Math.min(data.totalPages, 500)}
                onPageChange={setPage}
              />
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}