import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Radio, Trophy, User as UserIcon, LogOut, Shield, Landmark } from "lucide-react";

export function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="glass-strong sticky top-0 z-50 border-b border-white/10">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-gradient font-display text-sm text-ink shadow-[0_0_20px_rgba(212,175,55,0.4)]">KB</span>
          <span className="font-display text-lg tracking-wide">
            KRIK<span className="text-gold-metal">BUZZ</span> LIVE
          </span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium text-muted md:flex">
          <Link to="/" className="transition hover:text-goldbright">Home</Link>
          <Link to="/matches" className="transition hover:text-goldbright">Matches</Link>
          <Link to="/cricket" className="flex items-center gap-1 transition hover:text-goldbright">
            <Landmark size={15} className="text-gold" /> Cricket
          </Link>
          <Link to="/leaderboard" className="flex items-center gap-1 transition hover:text-goldbright">
            <Trophy size={15} className="text-gold" /> Leaderboard
          </Link>
          {user?.role === "ADMIN" && (
            <Link to="/admin" className="flex items-center gap-1 transition hover:text-goldbright">
              <Shield size={15} className="text-gold" /> Admin
            </Link>
          )}
        </nav>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link to="/profile" className="glass flex items-center gap-2 rounded-full px-3 py-1.5 text-sm transition hover:border-gold/50">
                <UserIcon size={15} className="text-gold" />
                <span className="hidden sm:inline">{user.displayName}</span>
              </Link>
              <button onClick={logout} className="rounded-full p-2 text-muted transition hover:text-goldbright" title="Sign out">
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-2 rounded-full bg-gold-gradient px-4 py-2 text-sm font-bold text-ink shadow-[0_0_20px_rgba(212,175,55,0.35)] transition hover:brightness-110"
            >
              <Radio size={15} /> Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
