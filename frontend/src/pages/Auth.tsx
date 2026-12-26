import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Eye, EyeOff, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api, ApiError } from "../lib/api";
import type { TeamProfile } from "../lib/types";
import { useEffect } from "react";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};
const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell headline="YOUR GAME." sub="Enter the world of live cricket." title="Welcome back" subtitle="Sign in to predict, chat and climb the leaderboard.">
      <motion.form onSubmit={submit} variants={container} initial="hidden" animate="show" className="space-y-4">
        <motion.div variants={item}>
          <Field label="Email" type="email" value={email} onChange={setEmail} required placeholder="you@example.com" />
        </motion.div>
        <motion.div variants={item}>
          <PasswordField label="Password" value={password} onChange={setPassword} show={showPw} onToggle={() => setShowPw((v) => !v)} required />
        </motion.div>
        {error && (
          <motion.p initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="text-sm text-red-400">
            {error}
          </motion.p>
        )}
        <motion.button
          variants={item}
          disabled={busy}
          className="w-full rounded-xl bg-gold-gradient py-3.5 font-display text-lg tracking-wide text-ink transition hover:brightness-110 hover:shadow-[0_0_30px_rgba(212,175,55,0.35)] disabled:opacity-50"
        >
          {busy ? "Signing in…" : "SIGN IN"}
        </motion.button>
      </motion.form>
      <p className="mt-5 text-center text-sm text-muted">
        New here? <Link to="/signup" className="font-bold text-goldbright hover:underline">Create account</Link>
      </p>
    </AuthShell>
  );
}

export function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", username: "", password: "", displayName: "", favoriteTeam: "" });
  const [teams, setTeams] = useState<TeamProfile[]>([]);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get<TeamProfile[]>("/matches/teams").then(setTeams).catch(() => undefined);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signup({ ...form, favoriteTeam: form.favoriteTeam || undefined });
      navigate("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Signup failed");
    } finally {
      setBusy(false);
    }
  }

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const strength = passwordStrength(form.password);

  return (
    <AuthShell headline="JOIN THE BUZZ." sub="Create your fan account in seconds." title="Create account" subtitle="Predictions, chat and leaderboard await.">
      <motion.form onSubmit={submit} variants={container} initial="hidden" animate="show" className="space-y-4">
        <motion.div variants={item}>
          <Field label="Display name" value={form.displayName} onChange={set("displayName")} required maxLength={40} />
        </motion.div>
        <motion.div variants={item}>
          <Field label="Username" value={form.username} onChange={set("username")} required maxLength={24} placeholder="letters, numbers, _" />
        </motion.div>
        <motion.div variants={item}>
          <Field label="Email" type="email" value={form.email} onChange={set("email")} required placeholder="you@example.com" />
        </motion.div>
        <motion.div variants={item}>
          <PasswordField label="Password (min 8 chars)" value={form.password} onChange={set("password")} show={showPw} onToggle={() => setShowPw((v) => !v)} required minLength={8} />
          {form.password && (
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  className={`h-full ${strength.color}`}
                  animate={{ width: `${strength.score}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <span className="text-[10px] font-bold uppercase text-muted">{strength.label}</span>
            </div>
          )}
        </motion.div>
        <motion.div variants={item}>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted">Favorite team (optional)</label>
          <select value={form.favoriteTeam} onChange={(e) => set("favoriteTeam")(e.target.value)} className="w-full rounded-xl border border-white/10 bg-ink px-3 py-2.5 text-sm text-paper focus:border-gold/50 focus:outline-none">
            <option value="">Choose later</option>
            {teams.map((t) => (
              <option key={t.code} value={t.code}>{t.name}</option>
            ))}
          </select>
        </motion.div>
        {error && (
          <motion.p initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="text-sm text-red-400">
            {error}
          </motion.p>
        )}
        <motion.button
          variants={item}
          disabled={busy}
          className="w-full rounded-xl bg-gold-gradient py-3.5 font-display text-lg tracking-wide text-ink transition hover:brightness-110 hover:shadow-[0_0_30px_rgba(212,175,55,0.35)] disabled:opacity-50"
        >
          {busy ? "Creating account…" : "CREATE ACCOUNT"}
        </motion.button>
      </motion.form>
      <p className="mt-5 text-center text-sm text-muted">
        Have an account? <Link to="/login" className="font-bold text-goldbright hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}

function passwordStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 8) score += 25;
  if (pw.length >= 12) score += 15;
  if (/[A-Z]/.test(pw)) score += 20;
  if (/[0-9]/.test(pw)) score += 20;
  if (/[^A-Za-z0-9]/.test(pw)) score += 20;
  if (score < 40) return { score, label: "Weak", color: "bg-red-500" };
  if (score < 70) return { score, label: "Fair", color: "bg-amber-500" };
  return { score, label: "Strong", color: "bg-emerald-500" };
}

function Field({ label, value, onChange, ...rest }: { label: string; value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/10 bg-ink/80 px-4 py-3 text-sm text-paper placeholder:text-muted/40 focus:border-gold/60 focus:outline-none transition"
        {...rest}
      />
    </div>
  );
}

function PasswordField({ label, value, onChange, show, onToggle, ...rest }: { label: string; value: string; onChange: (v: string) => void; show: boolean; onToggle: () => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "type">) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">{label}</label>
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-ink/80 px-4 py-3 pr-11 text-sm text-paper placeholder:text-muted/40 focus:border-gold/60 focus:outline-none transition"
          {...rest}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted transition hover:text-goldbright"
        >
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}

function AuthShell({ headline, sub, title, subtitle, children }: { headline: string; sub: string; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="cinematic-bg flex min-h-[calc(100vh-4rem)]">
      {/* Left: cinematic brand panel (desktop) */}
      <div className="relative hidden w-1/2 flex-col justify-between p-12 lg:flex">
        <Link to="/" className="font-display text-2xl tracking-wide text-paper">
          KRIK<span className="text-gold-metal">BUZZ</span> LIVE
        </Link>
        <div>
          <motion.h2
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="font-display text-6xl leading-[0.95] text-paper"
          >
            {headline}
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-4 max-w-sm text-muted"
          >
            {sub}
          </motion.p>
        </div>
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.3em] text-muted">
          <Sparkles size={12} className="text-gold" /> Ball-by-ball · AI commentary · Predictions
        </p>
      </div>

      {/* Right: auth card */}
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="card w-full max-w-md border-gold/25 bg-ink/80 p-8 backdrop-blur-md shadow-gold-lg"
        >
          <h1 className="font-display text-3xl tracking-wide text-paper">{title}</h1>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </motion.div>
      </div>
    </div>
  );
}
