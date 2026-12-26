import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, MapPin, Trophy } from "lucide-react";
import { WORLD_CUPS, type CupFormat } from "../../data/worldCups";
import { SectionShell, SafeImage } from "./SectionShell";

const FORMAT_IMAGES: Record<CupFormat, string> = {
  "odi-men": "/cricket/wc-odi-trophy.jpg",
  "t20-men": "/cricket/wc-t20-trophy.jpg",
  "odi-women": "/cricket/wc-wodi-trophy.jpg",
  "t20-women": "/cricket/wc-wt20-trophy.jpg",
};

const FILTERS: { id: CupFormat | "all"; label: string }[] = [
  { id: "all", label: "All tournaments" },
  { id: "odi-men", label: "Men's ODI WC" },
  { id: "t20-men", label: "Men's T20 WC" },
  { id: "odi-women", label: "Women's ODI WC" },
  { id: "t20-women", label: "Women's T20 WC" },
];

export function WorldCupChronicles() {
  const [filter, setFilter] = useState<CupFormat | "all">("all");
  const cups = useMemo(() => WORLD_CUPS.filter((c) => filter === "all" || c.format === filter), [filter]);

  return (
    <SectionShell eyebrow="World Cup chronicles" title="WHERE CHAMPIONS" accent="ARE BORN.">
      <div className="mb-10 flex flex-wrap items-center justify-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`rounded-full px-4 py-2 text-[11px] font-bold uppercase tracking-wider transition ${
              filter === f.id ? "bg-gold-gradient text-ink" : "border border-gold/30 text-muted hover:border-gold/60 hover:text-goldbright"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <AnimatePresence mode="popLayout">
          {cups.map((cup) => (
            <motion.article
              layout
              key={cup.format}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.4 }}
              className="card overflow-hidden"
            >
              <div className="relative h-44 overflow-hidden">
                <SafeImage src={FORMAT_IMAGES[cup.format]} alt={`${cup.formatLabel} trophy`} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                  <h3 className="font-display text-2xl text-paper">{cup.formatLabel}</h3>
                  <span className="rounded-full bg-ink/70 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-goldbright backdrop-blur-sm">
                    {cup.editions.length} editions
                  </span>
                </div>
              </div>
              <div className="max-h-72 overflow-y-auto p-4">
                <ul className="space-y-2">
                  {[...cup.editions].reverse().map((e) => (
                    <li key={e.year} className="flex items-start gap-3 rounded-xl bg-ink/40 p-3">
                      <span className="w-10 shrink-0 font-display text-lg text-gold">{e.year}</span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-sm font-semibold text-paper">
                          <Crown size={12} className="shrink-0 text-gold" /> {e.champion}
                        </p>
                        <p className="text-xs text-muted">beat {e.runnerUp} · {e.host}</p>
                        {e.finalScore && <p className="text-[11px] text-paper/60">{e.finalScore}</p>}
                        {e.note && <p className="mt-0.5 text-[11px] italic text-goldbright/80">{e.note}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </div>
      <p className="mt-8 flex items-center justify-center gap-2 text-xs text-muted">
        <Trophy size={13} className="text-gold" /> <MapPin size={12} /> Champions, runners-up, hosts and finals — every edition
      </p>
    </SectionShell>
  );
}
