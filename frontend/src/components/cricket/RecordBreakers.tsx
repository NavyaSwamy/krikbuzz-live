import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { RECORDS, type RecordCategory } from "../../data/records";
import { SectionShell, SafeImage } from "./SectionShell";

const CATS: { id: RecordCategory | "all"; label: string }[] = [
  { id: "all", label: "All records" },
  { id: "batting", label: "Batting" },
  { id: "bowling", label: "Bowling" },
  { id: "worldcup", label: "World Cup" },
  { id: "partnership", label: "Partnerships" },
  { id: "team", label: "Team records" },
];

export function RecordBreakers() {
  const [cat, setCat] = useState<RecordCategory | "all">("all");
  const rows = useMemo(() => RECORDS.filter((r) => cat === "all" || r.category === cat), [cat]);

  return (
    <SectionShell eyebrow="Record breakers" title="NUMBERS THAT" accent="DEFY BELIEF.">
      <div className="mb-10 flex flex-wrap items-center justify-center gap-2">
        {CATS.map((c) => (
          <button
            key={c.id}
            onClick={() => setCat(c.id)}
            className={`rounded-full px-4 py-2 text-[11px] font-bold uppercase tracking-wider transition ${
              cat === c.id ? "bg-gold-gradient text-ink" : "border border-gold/30 text-muted hover:border-gold/60 hover:text-goldbright"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {rows.map((r, i) => (
            <motion.article
              layout
              key={r.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35, delay: i * 0.04 }}
              className="card glass-hover group overflow-hidden"
            >
              <div className="relative h-36 overflow-hidden">
                <SafeImage src={r.image} alt={r.title} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
                <span className="absolute left-3 top-3 rounded-full bg-ink/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-goldbright backdrop-blur-sm">
                  {r.format}
                </span>
              </div>
              <div className="p-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">{r.categoryLabel}</p>
                <p className="mt-1 font-display text-4xl text-gold-metal">{r.value}</p>
                <h3 className="mt-1 text-sm font-semibold text-paper">{r.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-muted">{r.detail}</p>
                {r.date && <p className="mt-2 text-[10px] uppercase tracking-wider text-muted/70">Set in {r.date}</p>}
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>
      <p className="mt-8 flex items-center justify-center gap-2 text-xs text-muted">
        <BarChart3 size={13} className="text-gold" /> Verified records with format and date
      </p>
    </SectionShell>
  );
}
