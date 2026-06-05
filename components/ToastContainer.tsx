"use client";
import React from "react";
import { useNotification, NotificationType } from "@/context/NotificationContext";

const T = {
  success: "#10b981",
  error: "#ef4444",
  warning: "#f59e0b",
  info: "#3b82f6",
};

const Icons: Record<NotificationType, React.ReactNode> = {
  success: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  error: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  ),
  warning: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  info: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  ),
};

export default function ToastContainer() {
  const { notifications, dismiss } = useNotification();

  if (notifications.length === 0) return null;

  return (
    <>
      <style>{`
        @keyframes toastIn {
          from { opacity: 0; transform: translateX(100%) scale(0.9); }
          to { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes toastOut {
          from { opacity: 1; transform: translateX(0) scale(1); }
          to { opacity: 0; transform: translateX(100%) scale(0.9); }
        }
        .toast-enter { animation: toastIn 0.3s cubic-bezier(0.16,1,0.3,1) forwards; }
        .toast-exit { animation: toastOut 0.2s ease forwards; }
      `}</style>
      <div
        style={{
          position: "fixed",
          top: "1rem",
          right: "1rem",
          zIndex: 99999,
          display: "flex",
          flexDirection: "column",
          gap: "0.5rem",
          maxWidth: 420,
          pointerEvents: "none",
        }}
      >
        {[...notifications].reverse().map((n) => (
          <div
            key={n.id}
            className="toast-enter"
            style={{
              pointerEvents: "auto",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              padding: "0.85rem 1.1rem",
              borderRadius: 12,
              background: "#fff",
              border: `1px solid ${T[n.type]}30`,
              borderLeft: `4px solid ${T[n.type]}`,
              boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
              color: "#0f172a",
              fontSize: "0.88rem",
              fontWeight: 600,
              fontFamily: "'DM Sans', 'Inter', sans-serif",
            }}
          >
            <span style={{ color: T[n.type], flexShrink: 0, display: "flex" }}>
              {Icons[n.type]}
            </span>
            <span style={{ flex: 1, lineHeight: 1.4 }}>{n.message}</span>
            <button
              onClick={() => dismiss(n.id)}
              style={{
                background: "none", border: "none", cursor: "pointer",
                color: "#94a3b8", padding: 2, display: "flex", flexShrink: 0,
                fontSize: "1.1rem", lineHeight: 1,
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
