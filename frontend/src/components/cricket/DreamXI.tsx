import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, RotateCcw, Search, Shield, UserMinus, Users } from "lucide-react";
import { LEGENDS } from "../../data/legends";
import { SectionShell, SafeImage } from "./SectionShell";

interface PoolPlayer {
  name: string;
  country: string;
  flag: string;
  role: string;
  image: string;
}

const EXTRA: PoolPlayer[] = [
  { name: "Jacques Kallis", country: "South Africa", flag: "🇿🇦", role: "All-rounder", image: "/cricket/lg-gavaskar.jpg" },
  { name: "Shane Warne", country: "Australia", flag: "🇦🇺", role: "Leg-spin", image: "/cricket/lg-murali.jpg" },
  { name: "Glenn McGrath", country: "Australia", flag: "🇦🇺", role: "Fast bowler", image: "/cricket/lg-wasim.jpg" },
  { name: "AB de Villiers", country: "South Africa", flag: "🇿🇦", role: "Wicketkeeper-bat", image: "/cricket/lg-ponting.jpg" },
  { name: "Ben Stokes", country: "England", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", role: "All-rounder", image: "/cricket/lg-kohli.jpg" },
  { name: "Smriti Mandhana", country: "India", flag: "🇮🇳", role: "Opening bat", image: "/cricket/lg-mithali.jpg" },
  { name: "Harmanpreet Kaur", country: "India", flag: "🇮🇳", role: "All-rounder", image: "/cricket/lg-jhulan.jpg" },
  { name: "Ellyse Perry", country: "Australia", flag: "🇦🇺", role: "All-rounder", image: "/cricket/lg-gavaskar.jpg" },
];

const POOL: PoolPlayer[] = [
  ...LEGENDS.map((l) => ({ name: l.name, country: l.country, flag: l.flag, role: l.role, image: l.image })),
  ...EXTRA,
];

/** Formation slots on an SVG cricket ground. */
const SLOTS = [
  { pos: "WK", x: 100, y: 118, label: "Wicketkeeper" },
  { pos: "1", x: 100, y: 96, label: "Bowler" },
  { pos: "2", x: 62, y: 78, label: "Slip" },
  { pos: "3", x: 138, y: 78, label: "Gully" },
  { pos: "4", x: 40, y: 52, label: "Point" },
  { pos: "5", x: 160, y: 52, label: "Fine leg" },
  { pos: "6", x: 55, y: 30, label: "Cover" },
  { pos: "7", x: 145, y: 30, label: "Mid-wicket" },
  { pos: "8", x: 30, y: 88, label: "Third man" },
  { pos: "9", x: 170, y: 88, label: "Long-off" },
  { pos: "10", x: 100, y: 18, label: "Mid-off" },
  { pos: "11", x: 100, y: 60, label: "Square leg" },
];

export function DreamXI() {
  const [team, setTeam] = useState<(PoolPlayer | null)[]>(Array(11).fill(null));
  const [captain, setCaptain] = useState<number | null>(null);
  const [vice, setVice] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);

  const pickedNames = useMemo(() => new Set(team.filter(Boolean).map((p) => p!.name)), [team]);
  const results = useMemo(
    () => POOL.filter((p) => !pickedNames.has(p.name) && p.name.toLowerCase().includes(query.toLowerCase())),
    [query, pickedNames],
  );

  const addToSlot = (player: PoolPlayer) => {
    if (selectedSlot == null) return;
    const next = [...team];
    // if already in another slot, remove there
    const existing = next.findIndex((p) => p?.name === player.name);
    if (existing >= 0) next[existing] = null;
    next[selectedSlot] = player;
    setTeam(next);
    setSelectedSlot(null);
    setQuery("");
  };

  const removeSlot = (i: number) => {
    const next = [...team];
    next[i] = null;
    setTeam(next);
    if (captain === i) setCaptain(null);
    if (vice === i) setVice(null);
  };

  const reset = () => {
    setTeam(Array(11).fill(null));
    setCaptain(null);
    setVice(null);
    setSelectedSlot(null);
    setQuery("");
  };

  const filled = team.filter(Boolean).length;

  return (
    <SectionShell eyebrow="Build your dream XI" title="IF YOU COULD PICK" accent="ANY 11...">
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        {/* Ground formation */}
        <div className="card relative overflow-hidden p-4 sm:p-6">
          <div className="mb-3 flex items-center justify-between">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold">
              <Users size={14} /> {filled}/11 selected {selectedSlot != null && <span className="text-goldbright">— pick a player for {SLOTS[selectedSlot].label}</span>}
            </p>
            <button onClick={reset} className="flex items-center gap-1.5 rounded-full border border-gold/30 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-muted transition hover:border-gold/60 hover:text-goldbright">
              <RotateCcw size={12} /> Reset
            </button>
          </div>
          <svg viewBox="0 0 200 140" className="mx-auto w-full max-w-md">
            {/* pitch */}
            <rect x="88" y="8" width="24" height="124" rx="2" fill="#c8a165" opacity="0.85" />
            <line x1="88" y1="52" x2="112" y2="52" stroke="#fff" strokeWidth="1.5" />
            <line x1="88" y1="88" x2="112" y2="88" stroke="#fff" strokeWidth="1.5" />
            {/* boundary */}
            <ellipse cx="100" cy="70" rx="92" ry="62" fill="none" stroke="#f5c542" strokeWidth="0.8" strokeDasharray="5 4" opacity="0.5" />
            {SLOTS.map((s, i) => {
              const p = team[i];
              const isC = captain === i;
              const isVC = vice === i;
              return (
                <g key={s.pos} onClick={() => setSelectedSlot(selectedSlot === i ? null : i)} className="cursor-pointer">
                  {p ? (
                    <>
                      <circle cx={s.x} cy={s.y} r="11" fill={isC ? "#f5c542" : isVC ? "#d4af37" : "#171717"} stroke={isC || isVC ? "#f5c542" : "#d4af37"} strokeWidth="1.5" />
                      <text x={s.x} y={s.y + 3.5} textAnchor="middle" fontSize="7" fill={isC || isVC ? "#090909" : "#f5c542"} fontWeight="bold">
                        {p.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
                      </text>
                      {(isC || isVC) && (
                        <text x={s.x} y={s.y - 14} textAnchor="middle" fontSize="8" fill="#f5c542" fontWeight="bold">
                          {isC ? "C" : "VC"}
                        </text>
                      )}
                    </>
                  ) : (
                    <>
                      <circle cx={s.x} cy={s.y} r="11" fill="rgba(255,255,255,0.04)" stroke={selectedSlot === i ? "#f5c542" : "rgba(212,175,55,0.4)"} strokeWidth="1.2" strokeDasharray={selectedSlot === i ? "0" : "3 2"} />
                      <text x={s.x} y={s.y + 3} textAnchor="middle" fontSize="7" fill="#a1a1aa">{s.pos}</text>
                    </>
                  )}
                </g>
              );
            })}
          </svg>
          {/* Selected player cards */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {team.map((p, i) => (
              <AnimatePresence key={i}>
                {p && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className={`rounded-xl border p-2.5 ${captain === i ? "border-gold bg-gold/10" : vice === i ? "border-gold/60 bg-gold/5" : "border-white/10 bg-ink/50"}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">{p.flag}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-paper">{p.name}</p>
                        <p className="truncate text-[10px] text-muted">{SLOTS[i].label}</p>
                      </div>
                      <button onClick={() => removeSlot(i)} className="text-muted hover:text-red-400" aria-label={`Remove ${p.name}`}>
                        <UserMinus size={13} />
                      </button>
                    </div>
                    <div className="mt-2 flex gap-1">
                      <button
                        onClick={() => setCaptain(captain === i ? null : i)}
                        className={`flex flex-1 items-center justify-center gap-1 rounded-md py-1 text-[9px] font-bold uppercase ${captain === i ? "bg-gold-gradient text-ink" : "bg-white/5 text-muted hover:text-goldbright"}`}
                      >
                        <Crown size={9} /> C
                      </button>
                      <button
                        onClick={() => setVice(vice === i ? null : i)}
                        className={`flex flex-1 items-center justify-center gap-1 rounded-md py-1 text-[9px] font-bold uppercase ${vice === i ? "bg-gold/70 text-ink" : "bg-white/5 text-muted hover:text-goldbright"}`}
                      >
                        <Shield size={9} /> VC
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            ))}
          </div>
        </div>

        {/* Player pool */}
        <div className="card flex flex-col p-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-gold">Player pool</p>
          <div className="relative mb-3">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search players…"
              className="w-full rounded-xl border border-white/10 bg-ink/60 py-2.5 pl-9 pr-3 text-sm text-paper placeholder:text-muted focus:border-gold/50 focus:outline-none"
            />
          </div>
          <div className="max-h-[480px] flex-1 space-y-1.5 overflow-y-auto pr-1">
            {results.map((p) => (
              <button
                key={p.name}
                onClick={() => addToSlot(p)}
                disabled={selectedSlot == null}
                className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                  selectedSlot == null ? "border-white/5 opacity-50" : "border-white/10 hover:border-gold/50 hover:bg-gold/5"
                }`}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold/15 text-sm">{p.flag}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-paper">{p.name}</p>
                  <p className="truncate text-[11px] text-muted">{p.country} · {p.role}</p>
                </div>
              </button>
            ))}
            {results.length === 0 && <p className="py-8 text-center text-xs text-muted">No players found.</p>}
          </div>
          <p className="mt-3 text-[10px] text-muted">Tip: click a position on the ground, then pick a player. Tap C/VC on a card to set captain and vice-captain.</p>
        </div>
      </div>
    </SectionShell>
  );
}
