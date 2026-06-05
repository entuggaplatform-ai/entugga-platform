"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useNotification } from "@/context/NotificationContext";
import { db } from "@/utils/firebase";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { format, isSameDay, subDays, addDays } from "date-fns";
import ActivityRow, { fmtTime } from "@/components/ActivityRow";
import WorkBoardAnalytics from "@/components/WorkBoardAnalytics";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

// ─── Design Tokens ────────────────────────────────────────────────────────────
const T = {
  bg: "#fdfaf3",
  surface: "#ffffff",
  surfaceSub: "#f8fafc",
  primary: "#4f46e5",
  amber: "#f59e0b",
  teal: "#14b8a6",
  success: "#10b981",
  danger: "#ef4444",
  text: "#0f172a",
  textMuted: "#64748b",
  textFaint: "#94a3b8",
  border: "rgba(15,23,42,0.07)",
  borderMid: "rgba(15,23,42,0.12)",
  shadow: "0 1px 3px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.05)",
  shadowHigh: "0 8px 32px rgba(0,0,0,0.10)",
  radius: "16px",
  radiusSm: "10px",
  radiusXl: "24px",
  font: "'DM Sans', 'Inter', sans-serif",
  mono: "'DM Mono', 'Fira Code', monospace",
};

function fmtHours(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// ─── SVG Icon Library ─────────────────────────────────────────────────────────
const Icon = {
  Star: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>,
  Board: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>,
  Chart: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>,
  Lock: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>,
  Plus: () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>,
  Check: () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>,
  Rotate: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></svg>,
  Clock: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>,
  Activity: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>,
  Chevron: ({ dir = "right" }: any) => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ transform: dir === "left" ? "rotate(180deg)" : "none" }}><polyline points="9 18 15 12 9 6" /></svg>,
  Calendar: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>,
};

// ─── Global Styles ─────────────────────────────────────────────────────────────
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800;1,9..40,400&family=DM+Mono:wght@400;500&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: ${T.font}; background: ${T.bg}; }
    input, textarea { font-family: ${T.font}; }
    button { font-family: ${T.font}; cursor: pointer; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes fadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
    .spin { animation: spin 1s linear infinite; }
    .fade-up { animation: fadeUp 0.3s ease forwards; }
    .pulse { animation: pulse 1.5s ease-in-out infinite; }

    /* Scrollbar */
    ::-webkit-scrollbar { width: 6px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 3px; }

    /* DatePicker custom styling */
    .react-datepicker-wrapper { width: auto; }
    .react-datepicker {
      font-family: ${T.font};
      border-radius: 16px;
      border: 1px solid ${T.borderMid};
      box-shadow: ${T.shadowHigh};
      background: ${T.surface};
      overflow: hidden;
    }
    .react-datepicker__header {
      background: ${T.surfaceSub};
      border-bottom: 1px solid ${T.border};
      padding-top: 15px;
    }
    .react-datepicker__current-month {
      font-weight: 800;
      color: ${T.text};
      font-size: 0.95rem;
      letter-spacing: -0.02em;
    }
    .react-datepicker__day-name { color: ${T.textFaint}; font-weight: 700; font-size: 0.72rem; }
    .react-datepicker__day {
      color: ${T.text};
      font-weight: 600;
      border-radius: 10px;
      transition: all 0.2s;
    }
    .react-datepicker__day:hover { background: ${T.surfaceSub}; color: ${T.primary}; }
    .react-datepicker__day--selected { background: ${T.primary} !important; color: #fff !important; font-weight: 800; }
    .react-datepicker__day--keyboard-selected { background: ${T.primary}20; color: ${T.primary}; }
    .react-datepicker__day--today { color: ${T.primary}; font-weight: 800; border: 1px solid ${T.primary}30; }
    .react-datepicker__navigation { top: 12px; }
    .react-datepicker__triangle { display: none; }
  `}</style>
);

// ─── Sub-components ────────────────────────────────────────────────────────────

function TabButton({ active, onClick, icon, label }: any) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: 7,
        padding: "8px 18px", borderRadius: T.radiusSm, border: "none",
        background: active ? T.surface : "transparent",
        color: active ? T.primary : T.textMuted,
        fontWeight: active ? 600 : 500, fontSize: "0.84rem",
        boxShadow: active ? T.shadow : "none",
        transition: "all 0.18s ease",
      }}
    >
      {icon}
      {label}
    </button>
  );
}

function DateStrip({ selectedDate, onSelect }: any) {
  const today = new Date();
  
  // Custom DatePicker Input
  const CustomInput = React.forwardRef(({ value, onClick }: any, ref: any) => (
    <button
      onClick={onClick}
      ref={ref}
      style={{
        width: 44, height: 44, borderRadius: 12, border: "none",
        background: T.surfaceSub, color: T.textMuted,
        display: "flex", alignItems: "center", justifyContent: "center",
        transition: "all 0.2s ease", cursor: "pointer",
        marginLeft: 6,
      }}
      title="Select Date"
    >
      <Icon.Calendar />
    </button>
  ));
  CustomInput.displayName = "CustomInput";

  return (
    <div style={{
      display: "flex", gap: 6,
      background: T.surface,
      padding: "10px",
      borderRadius: T.radius,
      boxShadow: T.shadow,
      border: `1px solid ${T.border}`,
      alignItems: "center",
    }}>
      <div style={{ display: "flex", flex: 1, gap: 6 }}>
        {[-2, -1, 0, 1, 2].map((offset) => {
          const d = new Date(today);
          d.setDate(today.getDate() + offset);
          const isSelected = d.toDateString() === selectedDate.toDateString();
          const isToday = d.toDateString() === today.toDateString();
          return (
            <button
              key={offset}
              onClick={() => onSelect(d)}
              style={{
                flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
                gap: 6, padding: "10px 6px", borderRadius: 12, border: "none",
                background: isSelected ? T.primary : "transparent",
                color: isSelected ? "#fff" : isToday ? T.primary : T.textMuted,
                transition: "all 0.2s ease",
                fontFamily: T.font,
              }}
            >
              <span style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", opacity: isSelected ? 0.75 : 1 }}>
                {DAYS[d.getDay()]}
              </span>
              <span style={{ fontSize: "1.2rem", fontWeight: 800, lineHeight: 1 }}>
                {d.getDate()}
              </span>
              {isToday && !isSelected && (
                <span style={{ width: 5, height: 5, borderRadius: "50%", background: T.primary, display: "block" }} />
              )}
            </button>
          );
        })}
      </div>

      <div style={{ width: 1, height: 40, background: T.border, marginLeft: 4 }} />
      
      <DatePicker
        selected={selectedDate}
        onChange={(date: Date | null) => date && onSelect(date)}
        customInput={<CustomInput />}
        popperPlacement="bottom-end"
      />
    </div>
  );
}

function SummaryCard({ label, value, icon, accentColor, subtext }: any) {
  return (
    <div style={{
      background: T.surface, borderRadius: T.radius,
      border: `1px solid ${T.border}`,
      padding: "1.1rem 1.25rem",
      boxShadow: T.shadow,
      display: "flex", alignItems: "center", gap: 14,
    }}>
      <div style={{
        width: 44, height: 44, borderRadius: 12, flexShrink: 0,
        background: `${accentColor}14`,
        display: "flex", alignItems: "center", justifyContent: "center",
        color: accentColor,
      }}>
        {icon}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: "0.68rem", fontWeight: 700, color: T.textFaint, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 3 }}>
          {label}
        </div>
        <div style={{ fontSize: "1.6rem", fontWeight: 800, color: T.text, letterSpacing: "-0.04em", lineHeight: 1 }}>
          {value}
        </div>
        {subtext && <div style={{ fontSize: "0.72rem", color: T.textMuted, marginTop: 3 }}>{subtext}</div>}
      </div>
    </div>
  );
}

function MiniBarChart({ bars }: any) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {bars.map(({ label, pct, color }: any) => (
        <div key={label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: "0.72rem", fontWeight: 600, color: T.textMuted, width: 28, flexShrink: 0 }}>{label}</span>
          <div style={{ flex: 1, height: 7, background: T.surfaceSub, borderRadius: 4, overflow: "hidden", border: `1px solid ${T.border}` }}>
            <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 4, transition: "width 0.6s ease" }} />
          </div>
          <span style={{ fontSize: "0.68rem", color: T.textFaint, width: 28, textAlign: "right" }}>{pct}%</span>
        </div>
      ))}
    </div>
  );
}


// ─── Analytics Tab (lightweight placeholder matching brand) ────────────────────
function AnalyticsTab({ activities }: any) {
  const totalSec = activities.reduce((s: number, a: any) => s + (a.seconds || 0), 0);
  const completed = activities.filter((a: any) => a.status === "completed").length;
  const total = activities.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  const todayDowA = new Date().getDay();
  const weekDayLabelsA = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const weekBars = weekDayLabelsA.map((label, idx) => {
    const dayIdx = idx + 1;
    const isToday = dayIdx === todayDowA;
    return {
      label,
      pct: isToday ? Math.min(100, Math.round(totalSec / 144) || 0) : 0,
      color: isToday ? T.amber : T.primary,
    };
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Metric row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" }}>
        <SummaryCard label="Weekly completion" value={`${pct}%`} icon={<Icon.Chart />} accentColor={T.primary} subtext={`${completed} of ${total} tasks`} />
        <SummaryCard label="Focus time today" value={fmtHours(totalSec)} icon={<Icon.Clock />} accentColor={T.amber} subtext="across all activities" />
        <SummaryCard label="Signal streak" value="4d" icon={<Icon.Star />} accentColor={T.teal} subtext="consecutive days" />
      </div>

      {/* Weekly activity chart */}
      <div style={{ background: T.surface, borderRadius: T.radiusXl, padding: "1.5rem", border: `1px solid ${T.border}`, boxShadow: T.shadow }}>
        <div style={{ fontSize: "0.85rem", fontWeight: 700, color: T.text, marginBottom: "1.25rem" }}>Weekly telemetry</div>
        <MiniBarChart bars={weekBars} />
      </div>

      {/* Activity list */}
      <div style={{ background: T.surface, borderRadius: T.radiusXl, padding: "1.5rem", border: `1px solid ${T.border}`, boxShadow: T.shadow }}>
        <div style={{ fontSize: "0.85rem", fontWeight: 700, color: T.text, marginBottom: "1.25rem" }}>All activities</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {activities.map((a: any) => (
            <div key={a.id} style={{
              display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
              background: T.surfaceSub, borderRadius: T.radiusSm,
              border: `1px solid ${T.border}`,
            }}>
              <div style={{
                width: 8, height: 8, borderRadius: "50%", flexShrink: 0,
                background: a.status === "completed" ? T.success : a.isMain ? T.amber : T.teal,
              }} />
              <span style={{ flex: 1, fontSize: "0.85rem", fontWeight: 600, color: a.title ? T.text : T.textFaint }}>
                {a.title || "(untitled)"}
              </span>
              <span style={{
                fontSize: "0.72rem", fontWeight: 600,
                color: a.status === "completed" ? T.success : T.textMuted,
                background: a.status === "completed" ? `${T.success}14` : T.border,
                padding: "3px 10px", borderRadius: 6,
              }}>
                {a.status}
              </span>
              <span style={{ fontFamily: T.mono, fontSize: "0.78rem", color: T.textMuted }}>
                {fmtTime(a.seconds)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function WorkBoardPage() {
  const { currentUser, userData, isAdmin, loading: authLoading } = useAuth() as any;
  const { notify } = useNotification();
  const [activeTab, setActiveTab] = useState("board");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [activities, setActivities] = useState<any[]>([
    { id: "main-1", title: "", desc: "", seconds: 0, link: "", fileUrl: "", isMain: true, status: "pending" },
    { id: "main-2", title: "", desc: "", seconds: 0, link: "", fileUrl: "", isMain: true, status: "pending" },
    { id: "main-3", title: "", desc: "", seconds: 0, link: "", fileUrl: "", isMain: true, status: "pending" },
  ]);
  const [activeTimerId, setActiveTimerId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const cleanupRef = useRef<(() => void) | null>(null);
  const timerIntervalRef = useRef<any>(null);

  const dateStr = format(selectedDate, "yyyy-MM-dd");

  // REAL-TIME SYNC (debounced to prevent rapid listener churn)
  useEffect(() => {
    if (authLoading || !currentUser?.uid) return;
    
    setIsLoading(true);
    
    // Debounce listener setup to prevent Firestore SDK internal state corruption
    // when rapidly switching dates (the "Unexpected state ca9" assertion error)
    const debounceTimer = setTimeout(() => {
      const docRef = doc(db, "work_activities", `${currentUser.uid}_${dateStr}`);
      
      const unsubscribe = onSnapshot(docRef, (snap) => {
        if (snap.exists()) {
          const data = snap.data().activities || [];
          const mains = data.filter((a: any) => a.isMain);
          const extras = data.filter((a: any) => !a.isMain);
          
          if (mains.length < 3) {
            const fillers = [1, 2, 3].slice(mains.length).map(n => ({
              id: `main-${mains.length + n}`, title: "", desc: "", seconds: 0, 
              link: "", fileUrl: "", isMain: true, status: "pending"
            }));
            setActivities([...mains, ...fillers, ...extras]);
          } else {
            setActivities(data);
          }
        } else {
          setActivities([
            { id: "main-1", title: "", desc: "", seconds: 0, link: "", fileUrl: "", isMain: true, status: "pending" },
            { id: "main-2", title: "", desc: "", seconds: 0, link: "", fileUrl: "", isMain: true, status: "pending" },
            { id: "main-3", title: "", desc: "", seconds: 0, link: "", fileUrl: "", isMain: true, status: "pending" },
          ]);
        }
        setIsLoading(false);
      }, (err) => {
        // Gracefully handle permission or network errors
        if (err.code !== "permission-denied") {
          console.error("[WorkBoard] Sync error:", err);
        }
        setIsLoading(false);
      });

      // Store unsubscribe for cleanup
      cleanupRef.current = unsubscribe;
    }, 150);

    return () => {
      clearTimeout(debounceTimer);
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }
    };
  }, [currentUser?.uid, dateStr, authLoading]);

  // ── Derived state
  const mainActs = activities.filter((a: any) => a.isMain);
  const extraActs = activities.filter((a: any) => !a.isMain);
  const allSignalsDone = mainActs.length === 3 &&
    mainActs.every((a: any) => a.status === "completed" && a.title.trim() !== "");
  const totalSec = activities.reduce((s: number, a: any) => s + (a.seconds || 0), 0);
  const completedMains = mainActs.filter((a: any) => a.status === "completed" && a.title.trim()).length;
  const completedExtras = extraActs.filter((a: any) => a.status === "completed").length;
  const todayDow = new Date().getDay(); // 0=Sun, 1=Mon, ...
  const weekDayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const weekBars = weekDayLabels.map((label, idx) => {
    const dayIdx = idx + 1; // Mon=1, Tue=2, ..., Fri=5
    const isToday = dayIdx === todayDow;
    return {
      label,
      pct: isToday ? Math.min(100, Math.round(totalSec / 144) || 0) : 0,
      color: isToday ? T.amber : T.primary,
    };
  });

  // ── Timer effect (only one active timer at a time)
  useEffect(() => {
    if (activeTimerId) {
      timerIntervalRef.current = setInterval(() => {
        setActivities((prev: any[]) =>
          prev.map((a: any) =>
            a.id === activeTimerId ? { ...a, seconds: (a.seconds || 0) + 1 } : a
          )
        );
      }, 1000);
    }
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [activeTimerId]);

  // ── Handlers (local state only — no auto-save)
  const handleUpdate = (id: string, updates: any) => {
    setActivities((prev: any[]) =>
      prev.map((a: any) => (a.id === id ? { ...a, ...updates } : a))
    );
  };

  const handleToggleTimer = (id: string) => {
    if (activeTimerId === id) {
      setActiveTimerId(null);
    } else if (activeTimerId) {
      notify("warning", "Complete or pause your current active task before starting a new one.");
    } else {
      setActiveTimerId(id);
    }
  };

  const handleAddExtra = () => {
    if (!allSignalsDone) return;
    const newAct = { id: `extra-${Date.now()}`, title: "", desc: "", seconds: 0, link: "", fileUrl: "", isMain: false, status: "pending" };
    setActivities((prev: any[]) => [...prev, newAct]);
  };

  const handleRemove = (id: string) => {
    setActivities((prev: any[]) => prev.filter((a: any) => a.id !== id));
  };

  // ── Manual save to Firestore
  const handleSave = async () => {
    if (!currentUser) return;
    setIsSaving(true);
    try {
      await setDoc(doc(db, "work_activities", `${currentUser.uid}_${dateStr}`), {
        uid: currentUser.uid,
        userName: userData?.name || currentUser.displayName || currentUser.email,
        date: dateStr,
        activities,
        lastUpdated: new Date().toISOString()
      }, { merge: true });
      notify("success", "Board saved successfully.");
    } catch (err) {
      console.error("[WorkBoard] Save error:", err);
      notify("error", "Failed to save. Check your connection and try again.");
    }
    setIsSaving(false);
  };

  return (
    <>
      <GlobalStyles />
      <div style={{ background: T.bg, minHeight: "100vh", padding: "2rem 2.5rem", fontFamily: T.font }}>
        <div style={{ maxWidth: 1260, margin: "0 auto" }}>

          {/* ── Header ── */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2.25rem" }}>
            <div>
              <h1 style={{ fontSize: "2rem", fontWeight: 900, color: T.text, letterSpacing: "-0.05em", margin: 0 }}>
                Work Board
              </h1>
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                background: T.primary, color: "#fff",
                fontSize: "0.68rem", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase",
                padding: "4px 12px", borderRadius: 7, marginTop: 8,
              }}>
                <span className="pulse" style={{ width: 5, height: 5, borderRadius: "50%", background: "#fff", display: "inline-block" }} />
                Mission Control · V2.0 Active
              </div>
            </div>

            <div style={{
              display: "flex", gap: 4, background: T.surface, padding: 4,
              borderRadius: 13, border: `1px solid ${T.border}`, boxShadow: T.shadow,
            }}>
              <TabButton active={activeTab === "board"} onClick={() => setActiveTab("board")} icon={<Icon.Board />} label="Board view" />
              <TabButton active={activeTab === "analytics"} onClick={() => setActiveTab("analytics")} icon={<Icon.Chart />} label="Analytics" />
            </div>
          </div>

          {activeTab === "board" ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: "2rem", alignItems: "start" }}>

              {/* ── LEFT COLUMN ── */}
              <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>

                {/* Date strip */}
                <DateStrip selectedDate={selectedDate} onSelect={setSelectedDate} />

                {/* Mandatory Signals */}
                <section>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "1rem" }}>
                    <div style={{ width: 30, height: 30, borderRadius: 9, background: `${T.amber}18`, color: T.amber, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Icon.Star />
                    </div>
                    <h2 style={{ fontSize: "0.92rem", fontWeight: 800, color: T.text, letterSpacing: "-0.01em" }}>
                      Daily goal signals
                      <span style={{ fontWeight: 500, color: T.textMuted, fontSize: "0.82rem", marginLeft: 8 }}>mandatory</span>
                    </h2>
                    <div style={{ marginLeft: "auto", display: "flex", gap: 5 }}>
                      {[1, 2, 3].map((n) => {
                        const done = mainActs[n - 1]?.status === "completed" && mainActs[n - 1]?.title.trim();
                        return (
                          <div key={n} style={{
                            width: 8, height: 8, borderRadius: "50%",
                            background: done ? T.success : T.border,
                            transition: "background 0.3s",
                          }} />
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {isLoading ? (
                       <div style={{ padding: "3rem", textAlign: "center", color: T.textMuted }}>
                         <div className="spin" style={{ display: "inline-block", marginBottom: 10 }}><Icon.Rotate /></div>
                         <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>Retrieving board…</div>
                       </div>
                    ) : (
                      mainActs.map((act: any, i: number) => (
                        <ActivityRow
                          key={act.id}
                          act={act}
                          idx={i + 1}
                          onUpdate={(u: any) => handleUpdate(act.id, u)}
                          userId={currentUser?.uid || ""}
                          dateStr={dateStr}
                          isRunning={activeTimerId === act.id}
                          onToggleTimer={() => handleToggleTimer(act.id)}
                        />
                      ))
                    )}
                  </div>
                </section>

                {/* Additional Activities */}
                <section style={{ 
                  opacity: allSignalsDone ? 1 : 0.65, 
                  transition: "all 0.4s cubic-bezier(0.16,1,0.3,1)",
                  transform: allSignalsDone ? "translateY(0)" : "translateY(5px)",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "1rem" }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 10,
                      background: allSignalsDone ? `${T.teal}18` : T.surfaceSub,
                      color: allSignalsDone ? T.teal : T.textFaint,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      transition: "all 0.3s ease",
                      boxShadow: allSignalsDone ? `0 4px 12px ${T.teal}20` : "none",
                    }}>
                      {allSignalsDone ? <Icon.Plus /> : <Icon.Lock />}
                    </div>
                    <h2 style={{ fontSize: "0.95rem", fontWeight: 800, color: T.text, letterSpacing: "-0.01em" }}>
                      Additional activities
                      {!allSignalsDone && (
                        <span style={{ 
                          fontSize: "0.72rem", fontWeight: 700, color: T.amber, 
                          background: `${T.amber}14`, padding: "2px 8px", 
                          borderRadius: 6, marginLeft: 10, textTransform: "uppercase" 
                        }}>
                          {completedMains}/3 Required
                        </span>
                      )}
                    </h2>
                    <button
                      onClick={handleAddExtra}
                      disabled={!allSignalsDone}
                      style={{
                        marginLeft: "auto",
                        display: "flex", alignItems: "center", gap: 6,
                        padding: "7px 16px", borderRadius: T.radiusSm, border: "none",
                        background: allSignalsDone ? T.text : T.border,
                        color: allSignalsDone ? "#fff" : T.textFaint,
                        fontSize: "0.8rem", fontWeight: 700,
                        cursor: allSignalsDone ? "pointer" : "not-allowed",
                        transition: "all 0.2s cubic-bezier(0.16,1,0.3,1)",
                        boxShadow: allSignalsDone ? T.shadow : "none",
                      }}
                    >
                      <Icon.Plus /> New activity
                    </button>
                  </div>

                  {!allSignalsDone ? (
                    <div className="fade-up" style={{
                      background: T.surface, 
                      border: `2px dashed ${T.borderMid}`,
                      borderRadius: T.radius, 
                      padding: "3.5rem 2rem", 
                      textAlign: "center",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "0.5rem",
                      boxShadow: "inset 0 2px 4px rgba(0,0,0,0.02)",
                    }}>
                      <div style={{ 
                        width: 48, height: 48, borderRadius: "50%", 
                        background: T.surfaceSub, color: T.textFaint,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        marginBottom: 10, border: `1px solid ${T.border}`,
                      }}>
                        <Icon.Lock />
                      </div>
                      <div style={{ fontWeight: 800, color: T.text, fontSize: "1rem", letterSpacing: "-0.02em" }}>Access Restricted</div>
                      <div style={{ fontSize: "0.82rem", color: T.textMuted, maxWidth: 280, lineHeight: 1.5 }}>
                        Complete all <strong style={{ color: T.amber }}>3 mandatory signals</strong> above to unlock expedition tasks.
                      </div>
                      
                      {/* Mini progress bar */}
                      <div style={{ width: 140, height: 6, background: T.border, borderRadius: 3, marginTop: 15, overflow: "hidden" }}>
                        <div style={{ 
                          width: `${(completedMains / 3) * 100}%`, 
                          height: "100%", background: T.amber, 
                          borderRadius: 3, transition: "width 0.5s ease" 
                        }} />
                      </div>
                    </div>
                  ) : (
                    <div className="fade-up" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {extraActs.length === 0 ? (
                        <div style={{
                          padding: "3rem", textAlign: "center",
                          color: T.textFaint, fontSize: "0.85rem", fontWeight: 600,
                          background: `${T.teal}05`, borderRadius: T.radius,
                          border: `1px dashed ${T.teal}30`,
                        }}>
                          Ready for extra missions — add your first one above.
                        </div>
                      ) : (
                        extraActs.map((act: any, i: number) => (
                          <ActivityRow
                            key={act.id}
                            act={act}
                            idx={i + 1}
                            onUpdate={(u: any) => handleUpdate(act.id, u)}
                            onRemove={() => handleRemove(act.id)}
                            userId={currentUser?.uid || ""}
                            dateStr={dateStr}
                            isRunning={activeTimerId === act.id}
                            onToggleTimer={() => handleToggleTimer(act.id)}
                          />
                        ))
                      )}
                    </div>
                  )}
                </section>
              </div>

              {/* ── RIGHT COLUMN ── */}
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem", position: "sticky", top: "2rem" }}>
                {/* ── Save button ── */}
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                    padding: "14px 20px", borderRadius: T.radius, border: "none",
                    background: isSaving ? T.textMuted : T.text,
                    color: "#fff", fontSize: "0.9rem", fontWeight: 800,
                    cursor: isSaving ? "not-allowed" : "pointer",
                    boxShadow: T.shadowHigh,
                    transition: "all 0.2s ease",
                    letterSpacing: "-0.02em",
                  }}
                >
                  {isSaving ? (
                    <><span className="spin" style={{ display: "inline-block" }}><Icon.Rotate /></span> Saving…</>
                  ) : (
                    <><Icon.Check /> Save to Cloud</>
                  )}
                </button>
                <SummaryCard
                  label="Missions ready"
                  value={`${completedMains}/3`}
                  icon={<Icon.Star />}
                  accentColor={T.amber}
                  subtext={completedMains === 3 ? "All signals complete ✓" : `${3 - completedMains} remaining`}
                />
                <SummaryCard
                  label="Expedition points"
                  value={completedExtras}
                  icon={<Icon.Activity />}
                  accentColor={T.teal}
                  subtext={`${extraActs.length} total activities`}
                />
                <SummaryCard
                  label="Focus time"
                  value={fmtHours(totalSec)}
                  icon={<Icon.Clock />}
                  accentColor={T.primary}
                  subtext="tracked today"
                />

                {/* Weekly mini bar chart */}
                <div style={{
                  background: T.surface, borderRadius: T.radius,
                  border: `1px solid ${T.border}`, padding: "1.1rem 1.25rem",
                  boxShadow: T.shadow,
                }}>
                  <div style={{ fontSize: "0.72rem", fontWeight: 700, color: T.textFaint, letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 14 }}>
                    Weekly rhythm
                  </div>
                  <MiniBarChart bars={weekBars} />
                </div>

                {/* Progress ring card */}
                <div style={{
                  background: T.surface, borderRadius: T.radius,
                  border: `1px solid ${T.border}`, padding: "1.1rem 1.25rem",
                  boxShadow: T.shadow,
                }}>
                  <div style={{ fontSize: "0.72rem", fontWeight: 700, color: T.textFaint, letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 12 }}>
                    Overall progress
                  </div>
                  {(() => {
                    const total = activities.length;
                    const done = activities.filter((a: any) => a.status === "completed").length;
                    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                    return (
                      <>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", fontWeight: 600, color: T.textMuted, marginBottom: 8 }}>
                          <span>Completed</span>
                          <span style={{ color: pct > 0 ? T.success : T.textFaint, fontWeight: 800 }}>{pct}%</span>
                        </div>
                        <div style={{ height: 8, background: T.surfaceSub, borderRadius: 4, overflow: "hidden", border: `1px solid ${T.border}` }}>
                          <div style={{ height: "100%", width: `${pct}%`, background: T.success, borderRadius: 4, transition: "width 0.5s ease" }} />
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: T.textFaint, marginTop: 8, fontWeight: 500 }}>
                          <span>{done} done</span>
                          <span>{total - done} pending</span>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          ) : (
            isAdmin ? 
              <WorkBoardAnalytics uid={currentUser?.uid || ""} activities={activities} isAdmin={true} /> 
            : 
              <AnalyticsTab activities={activities} />
          )}
        </div>
      </div>

    </>
  );
}