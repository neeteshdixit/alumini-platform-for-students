import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getValidAuthUser, getSessionToken, saveAuthSession, clearAuthSession } from "../../utils/authSession";

export default function ProtectedRoute({ children }) {
  const [isChecking, setIsChecking] = useState(true);
  const [isValid, setIsValid] = useState(() => !!getValidAuthUser());

  useEffect(() => {
    const user = getValidAuthUser();
    if (!user) {
      setIsValid(false);
      setIsChecking(false);
      return;
    }

    const token = getSessionToken();
    if (!token) {
      setIsValid(true);
      setIsChecking(false);
      return;
    }

    // Verify 2-hour session against backend cleanly
    fetch(`http://localhost:8080/api/auth/session?userId=${user.id}&token=${encodeURIComponent(token)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          saveAuthSession(data.data);
          setIsValid(true);
        } else {
          clearAuthSession();
          setIsValid(false);
        }
      })
      .catch(() => {
        // Fallback to local 2-hour expiry check if backend is briefly unreachable
        setIsValid(!!getValidAuthUser());
      })
      .finally(() => {
        setIsChecking(false);
      });
  }, []);

  if (!isValid && !isChecking) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
