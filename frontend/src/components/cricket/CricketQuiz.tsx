import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { QUIZ_LEVELS, QUIZ_QUESTIONS, type QuizLevel } from "../../data/quiz";
import { SectionShell, SafeImage } from "./SectionShell";

type Phase = "pick" | "play" | "result";

export function CricketQuiz() {
  const [phase, setPhase] = useState<Phase>("pick");
  const [level, setLevel] = useState<QuizLevel>("beginner");
  const [qIndex, setQIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<boolean[]>([]);

  const questions = useMemo(() => QUIZ_QUESTIONS.filter((q) => q.level === level), [level]);
  const q = questions[qIndex];
  const total = questions.length;

  const start = (lvl: QuizLevel) => {
    setLevel(lvl);
    setQIndex(0);
    setPicked(null);
    setScore(0);
    setAnswers([]);
    setPhase("play");
  };

  const choose = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const correct = i === q.answer;
    if (correct) setScore((s) => s + 1);
    setAnswers((a) => [...a, correct]);
  };

  const next = () => {
    if (qIndex + 1 >= total) {
      setPhase("result");
    } else {
      setQIndex((i) => i + 1);
      setPicked(null);
    }
  };

  const verdict =
    score === total ? "Perfect innings! 🏆" : score >= total * 0.8 ? "Champion knock!" : score >= total * 0.6 ? "Solid middle-order effort" : score >= total * 0.4 ? "Promising start" : "Back to the nets!";

  return (
    <SectionShell eyebrow="Cricket IQ quiz" title="HOW WELL DO YOU" accent="KNOW CRICKET?">
      <div className="mx-auto max-w-3xl">
        <AnimatePresence mode="wait">
          {phase === "pick" && (
            <motion.div key="pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-4 sm:grid-cols-3">
              {QUIZ_LEVELS.map((l) => (
                <button key={l.id} onClick={() => start(l.id)} className="card glass-hover group p-6 text-left">
                  <Brain size={26} className="mb-3 text-gold" />
                  <h3 className="font-display text-2xl text-paper">{l.label}</h3>
                  <p className="mt-1 text-xs text-muted">{l.desc}</p>
                  <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-goldbright">{l.count} questions →</p>
                </button>
              ))}
            </motion.div>
          )}

          {phase === "play" && q && (
            <motion.div key={`q-${qIndex}`} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="card overflow-hidden">
              {/* progress */}
              <div className="flex items-center gap-3 border-b border-gold/15 px-6 py-4">
                <span className="text-xs font-bold uppercase tracking-wider text-goldbright">{level}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink">
                  <motion.div
                    className="h-full bg-gold-gradient"
                    animate={{ width: `${((qIndex + (picked !== null ? 1 : 0)) / total) * 100}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
                <span className="text-xs text-muted">{qIndex + 1}/{total}</span>
              </div>
              <div className="p-6 sm:p-8">
                <h3 className="text-lg font-semibold text-paper sm:text-xl">{q.question}</h3>
                <div className="mt-6 grid gap-3">
                  {q.options.map((opt, i) => {
                    const isPicked = picked === i;
                    const isAnswer = q.answer === i;
                    const revealed = picked !== null;
                    return (
                      <button
                        key={opt}
                        onClick={() => choose(i)}
                        disabled={revealed}
                        className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                          revealed && isAnswer
                            ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-300"
                            : revealed && isPicked && !isAnswer
                              ? "border-red-500/60 bg-red-500/10 text-red-300"
                              : revealed
                                ? "border-white/10 text-muted"
                                : "border-white/10 text-paper/85 hover:border-gold/50 hover:bg-gold/5"
                        }`}
                      >
                        {revealed && isAnswer ? <CheckCircle2 size={16} className="shrink-0" /> : revealed && isPicked ? <XCircle size={16} className="shrink-0" /> : null}
                        <span className="font-display text-gold/70">{String.fromCharCode(65 + i)}.</span> {opt}
                      </button>
                    );
                  })}
                </div>
                <AnimatePresence>
                  {picked !== null && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-xl border border-gold/25 bg-gold/5 p-4">
                      <p className="text-sm text-paper/85">{q.explanation}</p>
                      <button onClick={next} className="mt-3 rounded-full bg-gold-gradient px-5 py-2 text-xs font-bold uppercase tracking-wider text-ink transition hover:brightness-110">
                        {qIndex + 1 >= total ? "See result" : "Next question"}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}

          {phase === "result" && (
            <motion.div key="result" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="card overflow-hidden text-center">
              <div className="relative h-44">
                <SafeImage src="/cricket/qz-hero.jpg" alt="Cricket quiz" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink to-transparent" />
              </div>
              <div className="p-8">
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-goldbright">{level} · final score</p>
                <p className="mt-2 font-display text-7xl text-gold-metal">{score}<span className="text-3xl text-muted">/{total}</span></p>
                <p className="mt-3 text-lg font-semibold text-paper">{verdict}</p>
                <div className="mx-auto mt-5 flex max-w-md justify-center gap-1.5">
                  {answers.map((ok, i) => (
                    <span key={i} className={`h-2.5 w-2.5 rounded-full ${ok ? "bg-emerald-400" : "bg-red-400/70"}`} />
                  ))}
                </div>
                <button onClick={() => setPhase("pick")} className="mt-7 inline-flex items-center gap-2 rounded-full bg-gold-gradient px-7 py-3 font-display text-sm tracking-wide text-ink transition hover:brightness-110">
                  <RotateCcw size={15} /> PLAY AGAIN
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </SectionShell>
  );
}
