import React, { createContext, useCallback, useContext, useState } from "react";

const ToastContext = createContext({
  showToast: () => {},
});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismiss = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((t) => {
          const style =
            t.type === "success"
              ? "bg-emerald-900 text-white border-emerald-700"
              : t.type === "error"
              ? "bg-red-900 text-white border-red-700"
              : "bg-slate-900 text-white border-slate-700";
          const icon = t.type === "success" ? "✓" : t.type === "error" ? "⚠️" : "🔔";

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start justify-between gap-3 px-4 py-3 rounded-xl border shadow-xl text-xs font-semibold transition-all ${style}`}
            >
              <div className="flex items-start gap-2 leading-relaxed">
                <span className="shrink-0">{icon}</span>
                <span>{t.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="text-white/70 hover:text-white shrink-0 cursor-pointer"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
