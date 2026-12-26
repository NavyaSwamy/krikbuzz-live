import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Swords } from "lucide-react";
import { RIVALRIES } from "../../data/rivalries";
import { SectionShell, SafeImage } from "./SectionShell";

export function Rivalries() {
  const [active, setActive] = useState(0);
  const r = RIVALRIES[active];

  return (
    <SectionShell eyebrow="Cricket's greatest rivalries" title="RIVALRIES THAT" accent="STOP THE WORLD.">
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Selector */}
        <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
          {RIVALRIES.map((rv, i) => (
            <button
              key={rv.name}
              onClick={() => setActive(i)}
              className={`shrink-0 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
                i === active
                  ? "bg-gold-gradient text-ink shadow-[0_0_20px_rgba(212,175,55,0.3)]"
                  : "card text-paper/70 hover:border-gold/40 hover:text-paper"
              }`}
            >
              {rv.name}
            </button>
          ))}
        </div>

        {/* Feature panel */}
        <AnimatePresence mode="wait">
          <motion.div
            key={r.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
            className="card overflow-hidden"
          >
            <div className="relative h-64 sm:h-80">
              <SafeImage src={r.image} alt={`${r.name} — cricket rivalry`} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-goldbright">
                  <Swords size={13} /> {r.teams[0]} vs {r.teams[1]}
                </p>
                <h3 className="mt-1 font-display text-3xl text-paper sm:text-4xl">{r.name}</h3>
              </div>
            </div>
            <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-2">
              <p className="text-sm leading-relaxed text-paper/80">{r.story}</p>
              <ul className="space-y-2.5">
                {r.facts.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm text-paper/80">
                    <Flame size={14} className="mt-0.5 shrink-0 text-gold" /> {f}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </SectionShell>
  );
}
