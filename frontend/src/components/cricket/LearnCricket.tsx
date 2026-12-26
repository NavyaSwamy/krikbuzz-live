import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, ChevronRight } from "lucide-react";
import { FORMATS, RULES, type Rule } from "../../data/rules";
import { SectionShell, SafeImage } from "./SectionShell";

/** Minimal cricket-ground SVG diagrams, drawn inline (no external assets). */
function Diagram({ type }: { type: Rule["diagram"] }) {
  const common = { viewBox: "0 0 200 140", className: "h-full w-full" } as const;
  switch (type) {
    case "lbw":
      return (
        <svg {...common}>
          <rect width="200" height="140" fill="#0d2818" />
          <rect x="85" y="10" width="30" height="120" fill="#c8a165" opacity="0.9" />
          <circle cx="100" cy="70" r="6" fill="#f5c542" />
          <path d="M60 70 L100 70" stroke="#f5c542" strokeWidth="1.5" strokeDasharray="4 3" />
          <text x="30" y="66" fill="#f5f5f5" fontSize="9">PAD</text>
          <text x="120" y="66" fill="#f5c542" fontSize="9">STUMPS</text>
          <text x="70" y="30" fill="#a1a1aa" fontSize="8">ball path</text>
        </svg>
      );
    case "wide":
      return (
        <svg {...common}>
          <rect width="200" height="140" fill="#0d2818" />
          <rect x="85" y="10" width="30" height="120" fill="#c8a165" opacity="0.9" />
          <line x1="30" y1="70" x2="170" y2="70" stroke="#f5c542" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx="150" cy="95" r="5" fill="#f5c542" />
          <path d="M60 95 Q105 60 150 95" stroke="#f5c542" strokeWidth="1.5" fill="none" />
          <text x="140" y="115" fill="#f5c542" fontSize="8">outside reach = wide</text>
        </svg>
      );
    case "runout":
      return (
        <svg {...common}>
          <rect width="200" height="140" fill="#0d2818" />
          <rect x="85" y="10" width="30" height="120" fill="#c8a165" opacity="0.9" />
          <circle cx="100" cy="30" r="4" fill="#f5c542" />
          <circle cx="100" cy="110" r="4" fill="#f5c542" />
          <circle cx="60" cy="70" r="5" fill="#f5f5f5" />
          <path d="M60 70 L100 70" stroke="#f5c542" strokeWidth="1.5" strokeDasharray="4 3" />
          <text x="45" y="60" fill="#f5f5f5" fontSize="8">fielder</text>
          <text x="110" y="35" fill="#f5c542" fontSize="8">bails</text>
        </svg>
      );
    case "powerplay":
      return (
        <svg {...common}>
          <rect width="200" height="140" fill="#0d2818" />
          <circle cx="100" cy="70" r="55" fill="none" stroke="#f5c542" strokeWidth="1" strokeDasharray="4 3" />
          <rect x="85" y="10" width="30" height="120" fill="#c8a165" opacity="0.8" />
          <circle cx="100" cy="70" r="4" fill="#f5c542" />
          <circle cx="45" cy="70" r="3" fill="#f5f5f5" />
          <circle cx="155" cy="70" r="3" fill="#f5f5f5" />
          <text x="30" y="30" fill="#a1a1aa" fontSize="8">infield ring</text>
          <text x="120" y="30" fill="#f5c542" fontSize="8">2 fielders only</text>
        </svg>
      );
    case "freehit":
      return (
        <svg {...common}>
          <rect width="200" height="140" fill="#0d2818" />
          <rect x="85" y="10" width="30" height="120" fill="#c8a165" opacity="0.9" />
          <circle cx="100" cy="70" r="10" fill="none" stroke="#f5c542" strokeWidth="2" />
          <text x="88" y="74" fill="#f5c542" fontSize="10" fontWeight="bold">FH</text>
          <circle cx="60" cy="70" r="4" fill="#f5f5f5" />
          <text x="30" y="60" fill="#a1a1aa" fontSize="8">can't be out</text>
        </svg>
      );
    case "drs":
      return (
        <svg {...common}>
          <rect width="200" height="140" fill="#0d2818" />
          <rect x="85" y="10" width="30" height="120" fill="#c8a165" opacity="0.9" />
          <rect x="20" y="30" width="50" height="35" rx="4" fill="#171717" stroke="#f5c542" strokeWidth="1" />
          <text x="28" y="52" fill="#f5c542" fontSize="9">DRS</text>
          <path d="M70 47 L85 47" stroke="#f5c542" strokeWidth="1.5" />
          <circle cx="100" cy="70" r="4" fill="#f5c542" />
          <text x="110" y="50" fill="#a1a1aa" fontSize="8">ball-tracking</text>
        </svg>
      );
    case "dls":
      return (
        <svg {...common}>
          <rect width="200" height="140" fill="#0d2818" />
          <path d="M20 110 Q60 60 100 80 T180 50" stroke="#f5c542" strokeWidth="2" fill="none" />
          <path d="M20 110 Q60 90 100 95 T180 90" stroke="#a1a1aa" strokeWidth="1.5" strokeDasharray="4 3" fill="none" />
          <text x="30" y="40" fill="#f5c542" fontSize="8">revised target</text>
          <text x="120" y="105" fill="#a1a1aa" fontSize="8">original</text>
          <text x="80" y="125" fill="#a1a1aa" fontSize="8">overs remaining →</text>
        </svg>
      );
    default: // pitch
      return (
        <svg {...common}>
          <rect width="200" height="140" fill="#0d2818" />
          <rect x="85" y="10" width="30" height="120" fill="#c8a165" opacity="0.9" />
          <line x1="85" y1="55" x2="115" y2="55" stroke="#fff" strokeWidth="2" />
          <line x1="85" y1="85" x2="115" y2="85" stroke="#fff" strokeWidth="2" />
          <circle cx="100" cy="70" r="4" fill="#f5c542" />
          <text x="125" y="60" fill="#a1a1aa" fontSize="8">bowler</text>
          <text x="125" y="90" fill="#a1a1aa" fontSize="8">batsman</text>
          <text x="40" y="70" fill="#f5f5f5" fontSize="8">field</text>
        </svg>
      );
  }
}

export function LearnCricket() {
  const [open, setOpen] = useState<string | null>("batting");

  return (
    <SectionShell eyebrow="Understand the game" title="EVERY RULE HAS" accent="A STORY.">
      {/* Formats */}
      <div className="mb-12 grid gap-5 md:grid-cols-3">
        {FORMATS.map((f, i) => (
          <motion.div
            key={f.name}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            className="card glass-hover overflow-hidden"
          >
            <div className="relative h-36">
              <SafeImage src={f.image} alt={f.name} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink to-transparent" />
              <h3 className="absolute bottom-3 left-4 font-display text-2xl text-paper">{f.name}</h3>
            </div>
            <div className="p-5">
              <div className="mb-3 flex gap-4 text-[11px] font-bold uppercase tracking-wider text-gold">
                <span>{f.overs}</span>
                <span>{f.days}</span>
                <span>{f.years}</span>
              </div>
              <p className="text-sm leading-relaxed text-paper/75">{f.description}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Rules accordion */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {RULES.map((rule) => {
          const isOpen = open === rule.id;
          return (
            <button
              key={rule.id}
              onClick={() => setOpen(isOpen ? null : rule.id)}
              className={`card text-left transition ${isOpen ? "border-gold/50 sm:col-span-2 lg:col-span-1" : "hover:border-gold/40"}`}
            >
              <div className="flex items-center gap-3 p-4">
                <span className="text-2xl">{rule.icon}</span>
                <div className="flex-1">
                  <h3 className="font-display text-lg text-paper">{rule.title}</h3>
                  <p className="text-xs text-muted">{rule.summary}</p>
                </div>
                <ChevronRight size={16} className={`text-gold transition-transform ${isOpen ? "rotate-90" : ""}`} />
              </div>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <div className="grid gap-4 border-t border-gold/15 p-4 sm:grid-cols-[1fr_140px]">
                      <p className="text-sm leading-relaxed text-paper/80">{rule.detail}</p>
                      <div className="h-28 overflow-hidden rounded-xl border border-gold/20">
                        <Diagram type={rule.diagram} />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </button>
          );
        })}
      </div>
      <p className="mt-8 flex items-center justify-center gap-2 text-xs text-muted">
        <BookOpen size={13} className="text-gold" /> Beginner-friendly explanations with diagrams
      </p>
    </SectionShell>
  );
}
