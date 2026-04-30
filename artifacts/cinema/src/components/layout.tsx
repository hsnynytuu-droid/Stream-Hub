import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Search, Menu, Tv, Film, Play, Trophy } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { motion, AnimatePresence } from "framer-motion";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();

  const navItems = [
    { label: "الرئيسية", href: "/", icon: Play },
    { label: "أفلام", href: "/movies", icon: Film },
    { label: "مسلسلات", href: "/tv", icon: Tv },
    { label: "كرة قدم مباشر", href: "/football", icon: Trophy },
  ];

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const q = formData.get("q") as string;
    if (q.trim()) {
      setLocation(`/search?q=${encodeURIComponent(q.trim())}`);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground dark">
      <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-background/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 text-2xl font-black text-primary">
              <Play className="h-6 w-6 fill-primary" />
              <span>Cinema</span>
            </Link>
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-4 py-2 rounded-full text-sm font-bold transition-colors hover:bg-white/10 ${
                    location === item.href ? "text-primary bg-primary/10" : "text-foreground/80"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <form onSubmit={handleSearch} className="hidden md:flex relative">
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                name="q"
                type="search"
                placeholder="ابحث عن فيلم أو مسلسل..."
                className="w-64 rounded-full bg-white/5 pl-4 pr-10 border-white/10 focus-visible:ring-primary focus-visible:border-primary"
              />
            </form>

            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] border-l-white/10 bg-background/95 backdrop-blur-xl">
                <div className="flex flex-col gap-6 pt-10">
                  <form onSubmit={handleSearch} className="relative">
                    <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      name="q"
                      type="search"
                      placeholder="بحث..."
                      className="w-full rounded-full bg-white/5 pl-4 pr-10 border-white/10"
                    />
                  </form>
                  <nav className="flex flex-col gap-2">
                    {navItems.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-colors ${
                          location === item.href ? "bg-primary/20 text-primary" : "hover:bg-white/5 text-foreground/80"
                        }`}
                      >
                        <item.icon className="h-5 w-5" />
                        {item.label}
                      </Link>
                    ))}
                  </nav>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={location}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="flex-1 flex flex-col"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-white/10 bg-background py-8 text-center text-sm text-muted-foreground mt-auto">
        <div className="container mx-auto px-4">
          <p>هذا الموقع هو محرك بحث فقط، ولا نقوم باستضافة أي محتوى على خوادمنا.</p>
        </div>
      </footer>
    </div>
  );
}