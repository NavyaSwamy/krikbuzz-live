import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/** Animated boot screen: logo + progress bar. Shows once per session. */
export function PageLoader({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(() => !sessionStorage.getItem("kb-loaded"));
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!loading) return;
    const start = performance.now();
    const dur = 1400;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      setProgress(Math.round(p * 100));
      if (p < 1) raf = requestAnimationFrame(tick);
      else {
        sessionStorage.setItem("kb-loaded", "1");
        setTimeout(() => setLoading(false), 250);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [loading]);

  return (
    <>
      <AnimatePresence>
        {loading && (
          <motion.div
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.4 }}
            className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#080808]"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 18 }}
              className="font-display text-5xl tracking-wide"
            >
              KRIK<span className="text-gold-metal">BUZZ</span>
            </motion.div>
            <div className="mt-8 h-[3px] w-48 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full bg-gold-gradient"
                style={{ width: `${progress}%` }}
                transition={{ ease: "easeOut" }}
              />
            </div>
            <p className="mt-3 text-xs font-bold uppercase tracking-[0.3em] text-muted">{progress}%</p>
          </motion.div>
        )}
      </AnimatePresence>
      {children}
    </>
  );
}
