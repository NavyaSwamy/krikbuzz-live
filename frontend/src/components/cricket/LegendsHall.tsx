import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Award, X } from "lucide-react";
import { LEGENDS, type Gender } from "../../data/legends";
import { SectionShell, SafeImage } from "./SectionShell";

type Filter = "all" | Gender;

export function LegendsHall() {
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<string | null>(null);

  const filtered = useMemo(() => LEGENDS.filter((l) => filter === "all" || l.gender === filter), [filter]);
  const legend = LEGENDS.find((l) => l.name === selected);

  return (
    <SectionShell eyebrow="Legends hall of fame" title="THE NAMES THAT" accent="MADE HISTORY.">
      {/* Filters */}
      <div className="mb-10 flex flex-wrap items-center justify-center gap-2">
        {(["all", "men", "women"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider transition ${
              filter === f ? "bg-gold-gradient text-ink" : "border border-gold/30 text-muted hover:border-gold/60 hover:text-goldbright"
            }`}
          >
            {f === "all" ? "All legends" : f === "men" ? "Men's cricket" : "Women's cricket"}
          </button>
        ))}
      </div>

      {/* Cards */}
      <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {filtered.map((l, i) => (
            <motion.button
              layout
              key={l.name}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.4, delay: i * 0.04 }}
              onClick={() => setSelected(l.name)}
              className="card glass-hover group relative overflow-hidden text-left"
            >
              <div className="relative h-64 overflow-hidden">
                <SafeImage
                  src={l.image}
                  alt={`${l.name} — ${l.country} cricket legend`}
                  className="h-full w-full object-cover object-top transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
                <span className="absolute right-3 top-3 rounded-full bg-ink/70 px-2.5 py-1 text-sm backdrop-blur-sm">{l.flag}</span>
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-goldbright">{l.nickname}</p>
                  <h3 className="font-display text-2xl leading-tight text-paper">{l.name}</h3>
                  <p className="text-xs text-muted">{l.country} · {l.era}</p>
                </div>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-xs text-muted">{l.role}</span>
                <span className="text-[10px] font-bold uppercase text-gold">View profile →</span>
              </div>
            </motion.button>
          ))}
        </AnimatePresence>
      </motion.div>

      {/* Profile modal */}
      <AnimatePresence>
        {legend && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/80 p-4 backdrop-blur-sm"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.96 }}
              transition={{ type: "spring", damping: 26, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-strong relative grid max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl md:grid-cols-2"
            >
              <button
                onClick={() => setSelected(null)}
                className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-ink/70 text-paper backdrop-blur-sm transition hover:bg-gold hover:text-ink"
                aria-label="Close profile"
              >
                <X size={16} />
              </button>
              <div className="relative h-64 md:h-full md:min-h-[420px]">
                <SafeImage src={legend.image} alt={legend.name} className="h-full w-full object-cover object-top" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent md:bg-gradient-to-r" />
              </div>
              <div className="p-6 sm:p-8">
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-goldbright">
                  {legend.flag} {legend.country} · {legend.gender === "men" ? "Men's" : "Women's"} cricket
                </p>
                <h3 className="mt-2 font-display text-4xl text-paper">{legend.name}</h3>
                <p className="mt-1 text-sm font-semibold text-gold">“{legend.nickname}” · {legend.role}</p>
                <p className="mt-1 text-xs uppercase tracking-wider text-muted">Career: {legend.era}</p>
                <p className="mt-4 text-sm leading-relaxed text-paper/80">{legend.bio}</p>
                <div className="mt-6">
                  <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold">
                    <Award size={14} /> Career highlights
                  </p>
                  <ul className="space-y-2">
                    {legend.achievements.map((a) => (
                      <li key={a} className="flex items-start gap-2 text-sm text-paper/80">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" /> {a}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </SectionShell>
  );
}
