import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut as firebaseSignOut } from "firebase/auth";

import { api, setTokenProvider } from "@/lib/api";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import type { UserProfile } from "@/types";

const LOCAL_TOKEN_KEY = "espace_event_token";

/** Both modes send a Bearer token to the API. */
setTokenProvider(async () => {
  if (auth) return auth.currentUser ? auth.currentUser.getIdToken() : null;
  return localStorage.getItem(LOCAL_TOKEN_KEY);
});

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  mode: "firebase" | "local";
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function toMessage(error: unknown): string {
  if (error && typeof error === "object" && "code" in error) {
    const code = String((error as { code: unknown }).code);
    if (code === "auth/invalid-credential" || code === "auth/wrong-password") {
      return "Email ou mot de passe incorrect.";
    }
    if (code === "auth/user-not-found") return "Aucun compte avec cet email.";
    if (code === "auth/invalid-email") return "Adresse email invalide.";
    if (code === "auth/too-many-requests") return "Trop de tentatives. Réessayez plus tard.";
    if (code === "auth/network-request-failed") return "Problème de réseau. Réessayez.";
  }
  if (error instanceof Error && error.message) return error.message;
  return "Une erreur est survenue.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const mode: "firebase" | "local" = isFirebaseConfigured ? "firebase" : "local";

  useEffect(() => {
    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (!firebaseUser) {
          setUser(null);
          setLoading(false);
          return;
        }
        api.auth
          .me()
          .then(setUser)
          .catch(() =>
            setUser({
              id: firebaseUser.uid,
              email: firebaseUser.email ?? "",
              full_name: firebaseUser.displayName,
              auth_provider: "firebase",
            }),
          )
          .finally(() => setLoading(false));
      });
      return unsubscribe;
    }

    const token = localStorage.getItem(LOCAL_TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }
    api.auth
      .me()
      .then(setUser)
      .catch(() => {
        localStorage.removeItem(LOCAL_TOKEN_KEY);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  /** Accounts are created outside the app (Firebase console or SQL insert). */
  const signIn = useCallback(async (email: string, password: string) => {
    try {
      if (auth) {
        await signInWithEmailAndPassword(auth, email, password);
        return;
      }
      const { access_token } = await api.auth.login(email, password);
      localStorage.setItem(LOCAL_TOKEN_KEY, access_token);
      setUser(await api.auth.me());
    } catch (error) {
      throw new Error(toMessage(error));
    }
  }, []);

  const signOut = useCallback(async () => {
    if (auth) {
      await firebaseSignOut(auth);
      return;
    }
    localStorage.removeItem(LOCAL_TOKEN_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, mode, signIn, signOut }),
    [user, loading, mode, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
