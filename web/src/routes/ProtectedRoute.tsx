import { Navigate, Outlet } from "react-router-dom";

import { LoadingBlock } from "@/components/ui/Feedback";
import { useAuth } from "@/context/AuthContext";

export function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50">
        <LoadingBlock label="Vérification de la session…" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return <Outlet />;
}
