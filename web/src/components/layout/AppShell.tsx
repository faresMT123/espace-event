import { CalendarHeart, LogOut } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useAuth } from "@/context/AuthContext";

export function AppShell({ children }: { children: ReactNode }) {
  const { user, signOut, mode } = useAuth();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const confirmSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
      setLogoutOpen(false);
    }
  };

  const label = user?.full_name?.trim() || user?.email?.split("@")[0] || "Compte";
  const avatar = label.slice(0, 2).toUpperCase();

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/events" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm shadow-brand-600/30">
              <CalendarHeart className="h-5 w-5" />
            </span>
            <span className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
              Espace <span className="text-brand-600">Événement</span>
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-tight text-slate-800">{label}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <span
              aria-hidden
              className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700"
            >
              {avatar}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Se déconnecter"
              title="Se déconnecter"
              onClick={() => setLogoutOpen(true)}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      <footer className="border-t border-slate-200/70 bg-white/60 py-4">
        <p className="mx-auto max-w-6xl px-4 text-xs text-slate-400 sm:px-6">
          Espace Événement · {mode === "firebase" ? "Authentification Firebase" : "Authentification locale"}
        </p>
      </footer>

      <ConfirmDialog
        open={logoutOpen}
        title="Se déconnecter ?"
        message="Vous allez quitter votre compte. Vous devrez vous reconnecter pour retrouver vos événements."
        confirmLabel="Se déconnecter"
        loading={signingOut}
        onClose={() => setLogoutOpen(false)}
        onConfirm={() => void confirmSignOut()}
      />
    </div>
  );
}
