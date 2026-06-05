"use client";

import React, { useState } from "react";
import { useNotification } from "@/context/NotificationContext";
import { storage } from "@/utils/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

// ─── Design Tokens ────────────────────────────────────────────────────────────
const T = {
  primary: "#4f46e5",
  amber: "#f59e0b",
  teal: "#14b8a6",
  success: "#10b981",
  danger: "#ef4444",
  text: "#0f172a",
  textMuted: "#64748b",
  textFaint: "#94a3b8",
  surface: "#ffffff",
  surfaceSub: "#f8fafc",
  border: "rgba(15,23,42,0.07)",
  borderMid: "rgba(15,23,42,0.12)",
  shadow: "0 1px 3px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.05)",
  shadowHigh: "0 8px 32px rgba(0,0,0,0.10)",
  font: "'DM Sans', 'Inter', sans-serif",
  mono: "'DM Mono', 'Fira Code', monospace",
};

// ─── SVG Icon Library ─────────────────────────────────────────────────────────
const Icon = {
  Play: () => <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>,
  Pause: () => <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>,
  Check: () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>,
  Trash: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /></svg>,
  Link: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>,
  Upload: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" /><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" /></svg>,
  Rotate: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="spin"><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></svg>,
  External: () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
export function fmtTime(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

interface ActivityRowProps {
  act: {
    id: string;
    title: string;
    desc: string;
    seconds: number;
    link: string;
    fileUrl: string;
    isMain: boolean;
    status: string;
  };
  idx: number;
  onUpdate: (updates: any) => void;
  onRemove?: () => void;
  readOnly?: boolean;
  userId: string;
  dateStr: string;
  isRunning?: boolean;
  onToggleTimer?: () => void;
}

export default function ActivityRow({ act, idx, onUpdate, onRemove, readOnly, userId, dateStr, isRunning = false, onToggleTimer }: ActivityRowProps) {
  const { notify } = useNotification();
  const [showMeta, setShowMeta] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const isCompleted = act.status === "completed";
  const accentColor = act.isMain ? T.amber : T.teal;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || readOnly) return;
    
    if (!userId) {
      notify("error", "Verification failed: User session missing. Please restart or relogin.");
      return;
    }

    onUpdate({ fileUrl: "__uploading__" });
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
      const storageRef = ref(storage, `work_evidence/${userId}/${dateStr}/${act.id}_${safeName}`);
      const snap = await uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' });
      const url = await getDownloadURL(snap.ref);
      onUpdate({ fileUrl: url });
    } catch (err: any) {
      console.error("Upload failed:", err);
      if (err.code === 'storage/unauthorized') {
        notify("error", "Permission denied. Ensure your file is under 30MB.");
      }
      onUpdate({ fileUrl: "" });
    }
  };

  const actionBtn = (onClick: any, active: any, activeColor: any, children: any, danger = false) => (
    <button
      onClick={onClick}
      disabled={readOnly && !onClick.name.includes("setShowMeta")} // Only allow meta toggle if readOnly
      style={{
        width: 34, height: 34, borderRadius: 9, border: `1px solid ${active ? activeColor : T.border}`,
        background: active ? activeColor : T.surfaceSub,
        color: active ? "#fff" : (danger ? T.danger : T.textMuted),
        display: "flex", alignItems: "center", justifyContent: "center",
        transition: "all 0.15s ease", flexShrink: 0,
        opacity: readOnly && !active ? 0.4 : 1,
        cursor: readOnly ? (active ? "pointer" : "default") : "pointer",
      }}
    >
      {children}
    </button>
  );

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        background: T.surface,
        borderRadius: "16px",
        borderTop: `1px solid ${isRunning ? accentColor + "50" : T.border}`,
        borderRight: `1px solid ${isRunning ? accentColor + "50" : T.border}`,
        borderBottom: `1px solid ${isRunning ? accentColor + "50" : T.border}`,
        borderLeft: `5px solid ${accentColor}`,
        boxShadow: isRunning ? `0 8px 32px ${accentColor}20` : isHovered ? T.shadowHigh : T.shadow,
        transform: isRunning ? "translateY(-1px)" : "none",
        transition: "all 0.25s cubic-bezier(0.16,1,0.3,1)",
        overflow: "hidden",
        fontFamily: T.font,
      }}
    >
      <div style={{ padding: "1rem 1.25rem", display: "flex", alignItems: "center", gap: "1rem" }}>
        {/* Index badge */}
        <div style={{
          width: 28, height: 28, borderRadius: 8, flexShrink: 0,
          background: isCompleted ? T.success : `${accentColor}18`,
          color: isCompleted ? "#fff" : accentColor,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "0.72rem", fontWeight: 800, transition: "all 0.2s",
        }}>
          {isCompleted ? <Icon.Check /> : idx}
        </div>

        {/* Text inputs */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {readOnly ? (
             <div style={{ fontWeight: 700, fontSize: "0.95rem", color: T.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{act.title || "(Untitled)"}</div>
          ) : (
            <input
              value={act.title}
              onChange={(e) => onUpdate({ title: e.target.value })}
              placeholder={act.isMain ? "Mission goal…" : "Additional task…"}
              style={{
                width: "100%", border: "none", outline: "none", background: "transparent",
                fontSize: "0.95rem", fontWeight: 700, color: T.text,
                letterSpacing: "-0.02em", fontFamily: T.font,
              }}
            />
          )}
          {readOnly ? (
            <div style={{ fontSize: "0.8rem", color: T.textMuted, marginTop: 2 }}>{act.desc}</div>
          ) : (
            <input
              value={act.desc}
              onChange={(e) => onUpdate({ desc: e.target.value })}
              placeholder="Add nuance or context…"
              style={{
                width: "100%", border: "none", outline: "none", background: "transparent",
                fontSize: "0.8rem", fontWeight: 500, color: T.textMuted,
                marginTop: 3, fontFamily: T.font,
              }}
            />
          )}
        </div>

        {/* Timer */}
        <div style={{
          background: isRunning ? T.text : T.surfaceSub,
          color: isRunning ? "#fff" : T.text,
          border: `1px solid ${isRunning ? T.text : T.border}`,
          borderRadius: 10, padding: "5px 14px",
          fontFamily: T.mono, fontSize: "0.9rem", fontWeight: 500,
          minWidth: 90, textAlign: "center", flexShrink: 0,
        }}>
          {fmtTime(act.seconds)}
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
          {!readOnly && actionBtn(() => onToggleTimer?.(), isRunning, T.danger, isRunning ? <Icon.Pause /> : <Icon.Play />)}
          {!readOnly && actionBtn(() => onUpdate({ status: isCompleted ? "pending" : "completed" }), isCompleted, T.success, <Icon.Check />)}
          {actionBtn(() => setShowMeta(!showMeta), showMeta, T.primary, <Icon.Link />)}
          {!readOnly && !act.isMain && onRemove && actionBtn(onRemove, false, T.danger, <Icon.Trash />, true)}
        </div>
      </div>

      {/* Meta panel */}
      {showMeta && (
        <div style={{
          borderTop: `1px solid ${T.border}`,
          background: T.surfaceSub,
          padding: "1.1rem 1.25rem",
          display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem",
        }}>
          <div>
            <label style={{ fontSize: "0.68rem", fontWeight: 700, color: T.textFaint, textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 6 }}>
              Evidence Reference
            </label>
            {readOnly ? (
              <div style={{ fontSize: "0.82rem", fontWeight: 500, color: T.text, overflow: "hidden", textOverflow: "ellipsis" }}>
                {act.link ? <a href={act.link} target="_blank" rel="noreferrer" style={{ color: T.primary, textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>{act.link} <Icon.External /></a> : "No link provided"}
              </div>
            ) : (
              <input
                value={act.link}
                onChange={(e) => onUpdate({ link: e.target.value })}
                placeholder="https://…"
                style={{
                  width: "100%", padding: "7px 11px", borderRadius: "8px",
                  border: `1px solid ${T.border}`, background: T.surface,
                  fontSize: "0.83rem", fontWeight: 500, color: T.text, outline: "none",
                }}
              />
            )}
          </div>
          <div>
            <label style={{ fontSize: "0.68rem", fontWeight: 700, color: T.textFaint, textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 6 }}>
              Visual Proof
            </label>
            <div style={{ position: "relative", height: 36 }}>
              {!readOnly && <input
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"
                onChange={handleFileUpload}
                style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", zIndex: 2, width: "100%" }}
              />}
              <div style={{
                position: "absolute", inset: 0,
                border: `1px solid ${act.fileUrl && act.fileUrl !== "__uploading__" ? T.success : T.border}`,
                borderRadius: "8px", background: T.surface,
                display: "flex", alignItems: "center", gap: 8, padding: "0 11px",
                fontSize: "0.8rem", fontWeight: 500,
                color: act.fileUrl && act.fileUrl !== "__uploading__" ? T.success : T.textMuted,
              }}>
                {act.fileUrl === "__uploading__" ? (
                  <><Icon.Rotate /> Uploading…</>
                ) : act.fileUrl ? (
                  <><a href={act.fileUrl} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", gap: 6, color: "inherit", textDecoration: "none" }}><Icon.Check /> Evidence Loaded <Icon.External /></a></>
                ) : (
                  <><Icon.Upload /> {readOnly ? "No attachment" : "Attach media"}</>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      <style jsx>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
