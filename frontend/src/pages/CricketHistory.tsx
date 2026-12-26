import { motion } from "framer-motion";
import { Landmark } from "lucide-react";
import { CricketSections } from "../components/cricket";

export default function CricketHistory() {
  return (
    <div className="stadium-bg min-h-screen">
      {/* Page hero */}
      <section className="cinematic-bg relative flex min-h-[55vh] items-center overflow-hidden border-b border-white/10">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-transparent to-transparent" />
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-16 pt-24 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: "easeOut" }}>
            <p className="mb-4 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.4em] text-goldbright">
              <Landmark size={13} /> The complete cricket story
            </p>
            <h1 className="font-display text-6xl leading-[0.9] text-paper sm:text-8xl">
              CRICKET
              <br />
              <span className="text-gold-metal">THROUGH TIME.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-balance text-base text-paper/80 sm:text-lg">
              From village greens to World Cup glory — legends, rivalries, records, rules and beyond.
            </p>
          </motion.div>
        </div>
      </section>

      <CricketSections />
    </div>
  );
}
