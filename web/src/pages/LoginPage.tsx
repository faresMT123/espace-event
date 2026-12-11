import { CalendarHeart, Package, ShieldCheck, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";

import { Button } from "@/components/ui/Button";
import { FormError, Input } from "@/components/ui/Field";
import { LoadingBlock } from "@/components/ui/Feedback";
import { useAuth } from "@/context/AuthContext";

const features = [
  { icon: Users, text: "Listes d'invités avec statut présent ou absent" },
  { icon: Package, text: "Produits et quantités rattachés à chaque événement" },
  { icon: ShieldCheck, text: "Comptes protégés, données séparées par utilisateur" },
];

export function LoginPage() {
  const { user, loading, mode, signIn } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50">
        <LoadingBlock label="Ouverture de l'application…" />
      </div>
    );
  }

  if (user) return <Navigate to="/events" replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Connexion impossible.");
    } finally {
      setSubmitting(false);
    }
  };

  const useDemoAccount = () => {
    setEmail("demo@espace.tn");
    setPassword("demo1234");
    setError(null);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 lg:flex-row">
      <aside className="relative overflow-hidden bg-gradient-to-br from-brand-800 via-brand-600 to-violet-600 px-6 py-10 text-white lg:flex lg:w-[46%] lg:flex-col lg:justify-between lg:p-12">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-violet-400/20 blur-3xl"
        />

        <div className="relative">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
              <CalendarHeart className="h-5 w-5" />
            </span>
            <span className="text-base font-extrabold tracking-tight">Espace Événement</span>
          </div>

          <h1 className="mt-8 max-w-md text-2xl font-extrabold leading-tight sm:text-3xl lg:mt-12 lg:text-4xl">
            Organisez vos événements, sans effort.
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">
            Créez un événement, ajoutez vos invités, suivez les présences et gérez les produits
            nécessaires. Sur ordinateur comme sur mobile.
          </p>

          <ul className="mt-6 space-y-3 lg:mt-10">
            {features.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm text-white/90">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative mt-8 hidden text-xs text-white/60 lg:block">
          Application web responsive · API FastAPI · TypeScript
        </p>
      </aside>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-6 lg:hidden">
            <p className="text-lg font-extrabold text-slate-900">Espace Événement</p>
            <p className="text-sm text-slate-500">Connectez-vous pour gérer vos événements.</p>
          </div>

          <div className="card p-6 sm:p-7">
            <h2 className="text-lg font-bold text-slate-900">Connexion</h2>
            <p className="mt-1 text-sm text-slate-500">
              Entrez votre adresse email et votre mot de passe.
            </p>

            <form onSubmit={(event) => void handleSubmit(event)} className="mt-5 space-y-4">
              <Input
                label="Adresse email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="vous@exemple.com"
                autoComplete="email"
              />
              <Input
                label="Mot de passe"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Votre mot de passe"
                autoComplete="current-password"
              />

              <FormError>{error}</FormError>

              <Button type="submit" className="w-full" loading={submitting}>
                Se connecter
              </Button>
            </form>

            <p className="mt-4 text-center text-xs text-slate-400">
              {mode === "firebase"
                ? "Comptes créés dans Firebase Authentication"
                : "Connexion locale sécurisée par l'API"}
            </p>
          </div>

          {mode === "firebase" ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Comptes utilisateurs
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Les comptes se créent dans la console Firebase, onglet Authentication → Users →
                « Add user ». Ensuite, connectez-vous ici avec cet email et ce mot de passe.
              </p>
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Compte de démonstration
              </p>
              <p className="mt-1 font-mono text-sm text-slate-700">demo@espace.tn / demo1234</p>
              <Button variant="secondary" size="sm" className="mt-3" onClick={useDemoAccount}>
                Remplir les champs
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
