"use client";

// Global toast notifications.
import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext(() => {});

export function useToast() {
  return useContext(ToastContext);
}

let nextId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef({});

  const dismiss = useCallback((id) => {
    setToasts((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => {
      setToasts((list) => list.filter((t) => t.id !== id));
      delete timers.current[id];
    }, 320);
  }, []);

  const toast = useCallback(
    (message, type = "info") => {
      const id = nextId++;
      setToasts((list) => [...list.slice(-3), { id, message, type, leaving: false }]);
      timers.current[id] = setTimeout(() => dismiss(id), 3800);
      return id;
    },
    [dismiss]
  );

  const icons = { success: "✓", error: "!", info: "i" };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type} ${t.leaving ? "leaving" : ""}`}>
            <span aria-hidden="true" style={{ fontWeight: 700 }}>
              {icons[t.type] || "i"}
            </span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
