import { Routes, Route, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Navbar } from "./components/Navbar";
import { BottomNav } from "./components/BottomNav";
import { ToastProvider } from "./components/Toast";
import { AnimatedBackground } from "./components/AnimatedBackground";
import { CustomCursor } from "./components/CustomCursor";
import { ScrollProgress } from "./components/ScrollProgress";
import { PageLoader } from "./components/PageLoader";
import Home from "./pages/Home";
import Matches from "./pages/Matches";
import CricketHistory from "./pages/CricketHistory";
import MatchDetail from "./pages/MatchDetail";
import Leaderboard from "./pages/Leaderboard";
import Predictions from "./pages/Predictions";
import Profile from "./pages/Profile";
import { Login, Signup } from "./pages/Auth";
import Admin from "./pages/Admin";

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      >
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/cricket" element={<CricketHistory />} />
          <Route path="/matches/:slug" element={<MatchDetail />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/predictions" element={<Predictions />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <PageLoader>
      <ToastProvider>
        <>
          <AnimatedBackground />
          <div className="noise relative z-10 min-h-screen text-paper">
            <CustomCursor />
            <ScrollProgress />
            <Navbar />
            <div className="pb-16 lg:pb-0">
              <AnimatedRoutes />
            </div>
            <BottomNav />
            <footer className="border-t border-white/10 py-8 text-center text-xs text-muted">
              KRIKBUZZ LIVE · AI-powered cricket · Built for the India AI Open Round 2 Full Stack Challenge
            </footer>
          </div>
        </>
      </ToastProvider>
    </PageLoader>
  );
}
