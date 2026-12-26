import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Landmark } from "lucide-react";
import { TIMELINE } from "../../data/timeline";
import { SectionShell, SafeImage } from "./SectionShell";

export function CricketTimeline() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <SectionShell eyebrow="Cricket through time" title="FROM VILLAGE GREENS" accent="TO GLOBAL GLORY.">
      <div className="relative">
        {/* vertical spine */}
        <div className="absolute left-4 top-0 h-full w-px bg-gradient-to-b from-gold/60 via-gold/20 to-transparent sm:left-1/2" aria-hidden="true" />
        <div className="space-y-6 sm:space-y-10">
          {TIMELINE.map((ev, i) => {
            const left = i % 2 === 0;
            const isOpen = open === i;
            return (
              <motion.div
                key={ev.year}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.55, delay: (i % 3) * 0.08 }}
                className={`relative flex ${left ? "sm:justify-start" : "sm:justify-end"}`}
              >
                {/* node */}
                <span className="absolute left-4 top-8 z-10 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-gold bg-ink shadow-[0_0_12px_rgba(212,175,55,0.7)] sm:left-1/2" aria-hidden="true" />
                <div className={`ml-10 w-full sm:ml-0 sm:w-[calc(50%-3rem)] ${left ? "sm:pr-2" : "sm:pl-2"}`}>
                  <button
                    onClick={() => setOpen(isOpen ? null : i)}
                    className={`card glass-hover group block w-full overflow-hidden text-left ${isOpen ? "border-gold/50" : ""}`}
                    aria-expanded={isOpen}
                  >
                    <div className="relative h-44 overflow-hidden sm:h-52">
                      <SafeImage
                        src={ev.image}
                        alt={`${ev.title} — cricket history ${ev.year}`}
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
                      <span className="absolute left-4 top-4 rounded-full bg-gold-gradient px-4 py-1 font-display text-lg tracking-wide text-ink">
                        {ev.year}
                      </span>
                      <span className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                        <span className="font-display text-xl text-paper sm:text-2xl">{ev.title}</span>
                        <ChevronDown size={18} className={`mb-1 shrink-0 text-goldbright transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </span>
                    </div>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.35, ease: "easeInOut" }}
                          className="overflow-hidden"
                        >
                          <p className="border-t border-gold/15 p-5 text-sm leading-relaxed text-paper/80">{ev.story}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
      <p className="mt-10 flex items-center justify-center gap-2 text-xs text-muted">
        <Landmark size={13} className="text-gold" /> Tap any year to read its story
      </p>
    </SectionShell>
  );
}
