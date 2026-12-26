import { useEffect, useRef } from "react";

/** Full-screen cinematic background: Ken Burns stadium, gold blobs, particles, mouse parallax. */
export function AnimatedBackground() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const x = (e.clientX / window.innerWidth - 0.5) * 2;
        const y = (e.clientY / window.innerHeight - 0.5) * 2;
        el.style.setProperty("--px", `${x * 14}px`);
        el.style.setProperty("--py", `${y * 10}px`);
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div
        className="ken-burns absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url(/stadium-night.jpg)",
          transform: "translate(var(--px, 0), var(--py, 0)) scale(1.05)",
          transition: "transform 0.6s cubic-bezier(0.22,1,0.36,1)",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#080808]/55 via-[#080808]/40 to-[#080808]/85" />

      <div className="blob left-[-10%] top-[-10%] h-[45vw] w-[45vw] bg-amber-600/35" />
      <div className="blob right-[-15%] top-[20%] h-[40vw] w-[40vw] bg-yellow-500/28" style={{ animationDelay: "-6s" }} />
      <div className="blob bottom-[-20%] left-[20%] h-[45vw] w-[45vw] bg-orange-700/28" style={{ animationDelay: "-12s" }} />

      <div className="absolute inset-0">
        {Array.from({ length: 40 }).map((_, i) => (
          <span
            key={i}
            className="absolute rounded-full"
            style={{
              left: `${(i * 37) % 100}%`,
              top: `${(i * 53) % 100}%`,
              width: i % 5 === 0 ? 3 : 1.5,
              height: i % 5 === 0 ? 3 : 1.5,
              background: i % 3 === 0 ? "#f5c542" : i % 3 === 1 ? "#d4af37" : "#fbbf24",
              opacity: 0.25 + (i % 4) * 0.12,
              boxShadow: i % 5 === 0 ? "0 0 8px currentColor" : "none",
              animation: `float-y ${5 + (i % 6)}s ease-in-out ${-(i % 7)}s infinite`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
