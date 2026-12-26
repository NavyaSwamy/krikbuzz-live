import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Quote } from "lucide-react";
import { QUOTES, STORIES } from "../../data/stories";
import { SectionShell, SafeImage } from "./SectionShell";

export function StoriesQuotes() {
  const [qi, setQi] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setQi((i) => (i + 1) % QUOTES.length), 6000);
    return () => clearInterval(t);
  }, []);

  const quote = QUOTES[qi];

  return (
    <SectionShell eyebrow="Cricket stories & quotes" title="BECAUSE CRICKET IS" accent="MORE THAN A GAME.">
      <div className="grid gap-6 lg:grid-cols-3">
        {STORIES.map((s, i) => (
          <motion.article
            key={s.title}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.12 }}
            className="card glass-hover group overflow-hidden"
          >
            <div className="relative h-48 overflow-hidden">
              <SafeImage src={s.image} alt={s.title} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
            </div>
            <div className="p-5">
              <h3 className="font-display text-xl text-paper">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-paper/75">{s.text}</p>
            </div>
          </motion.article>
        ))}
      </div>

      {/* Quote carousel */}
      <div className="card relative mt-10 overflow-hidden px-6 py-12 text-center sm:px-12">
        <Quote size={30} className="mx-auto mb-4 text-gold/60" />
        <div className="relative min-h-[90px]">
          <AnimatePresence mode="wait">
            <motion.blockquote
              key={qi}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.4 }}
            >
              <p className="font-display text-2xl leading-snug text-paper sm:text-3xl">“{quote.text}”</p>
              <footer className="mt-4 text-sm">
                <span className="font-semibold text-goldbright">{quote.author}</span>
                <span className="text-muted"> · {quote.role}</span>
              </footer>
            </motion.blockquote>
          </AnimatePresence>
        </div>
        <div className="mt-6 flex justify-center gap-1.5">
          {QUOTES.map((_, i) => (
            <button
              key={i}
              onClick={() => setQi(i)}
              aria-label={`Quote ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${i === qi ? "w-6 bg-gold" : "w-1.5 bg-white/20 hover:bg-gold/50"}`}
            />
          ))}
        </div>
      </div>
    </SectionShell>
  );
}
