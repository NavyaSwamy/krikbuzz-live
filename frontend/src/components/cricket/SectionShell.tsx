import { motion } from "framer-motion";
import type { ReactNode } from "react";

export function SectionShell({
  eyebrow,
  title,
  accent,
  children,
  className = "",
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`cx-section relative overflow-hidden py-16 sm:py-24 ${className}`}>
      <div className="pointer-events-none absolute inset-0 cx-section-glow" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="mb-10 text-center sm:mb-14"
        >
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.35em] text-goldbright">{eyebrow}</p>
          <h2 className="font-display text-4xl leading-[0.95] text-paper sm:text-6xl">
            {title} {accent && <span className="text-gold-metal">{accent}</span>}
          </h2>
        </motion.div>
        {children}
      </div>
    </section>
  );
}

export function SafeImage({
  src,
  alt,
  className = "",
  fallback = "/stadium-night.jpg",
}: {
  src: string;
  alt: string;
  className?: string;
  fallback?: string;
}) {
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={className}
      onError={(e) => {
        const img = e.currentTarget;
        if (img.src.endsWith(fallback)) return;
        img.src = fallback;
      }}
    />
  );
}
