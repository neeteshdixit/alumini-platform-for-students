import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { ensureValidSession, getValidAuthUser } from "../../utils/authSession";

export default function ProtectedRoute({ children }) {
  const [isChecking, setIsChecking] = useState(true);
  const [isValid, setIsValid] = useState(() => !!getValidAuthUser());

  useEffect(() => {
    let active = true;
    ensureValidSession()
      .then((user) => {
        if (!active) return;
        setIsValid(!!user);
      })
      .finally(() => {
        if (active) setIsChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isChecking && !isValid) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs font-semibold text-slate-500">
        Restoring your secure session...
      </div>
    );
  }

  if (!isValid && !isChecking) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
