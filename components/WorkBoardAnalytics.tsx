"use client";

import React, { useState, useEffect } from "react";
import {
  Target, CheckCircle2, AlertCircle, Users, TrendingUp, TrendingDown,
  Clock, Calendar, BarChart3, Activity, Radar as RadarIcon
} from "lucide-react";

// Chart components
import FocusGoalGauge from "./charts/FocusGoalGauge";
import WeeklyTimeDistribution from "./charts/WeeklyTimeDistribution";
import ProductivityTrendArea from "./charts/ProductivityTrendArea";
import TopPerformersTable from "./charts/TopPerformersTable";
import SignalAdditionalSplit from "./charts/SignalAdditionalSplit";
import TodayScheduleCard from "./charts/TodayScheduleCard";
import DailyProductivityMini from "./charts/DailyProductivityMini";
import WeeklyGroupedBar from "./charts/WeeklyGroupedBar";

// Data layer
import { aggregateWorkMetrics, type WorkMetrics } from "@/utils/aggregateWorkMetrics";

// ─── Design Tokens (Mission Control) ──────────────────────────────────────────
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

interface AnalyticsProps {
  uid: string;
  activities?: any[];
  isAdmin?: boolean;
  employees?: Array<{ id: string; name?: string; displayLabel?: string; role?: string }>;
}

// --- Delta Badge ---
function DeltaBadge({ value, suffix = "vs last week" }: { value: number; suffix?: string }) {
  const positive = value >= 0;
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: "4px",
      fontSize: "0.65rem", fontWeight: 800, color: positive ? "#16a34a" : "#ef4444",
    }}>
      {positive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
      <span>{positive ? "+" : ""}{value}%</span>
      <span style={{ color: "#94a3b8", fontWeight: 600 }}>{suffix}</span>
    </div>
  );
}

// --- Radar Chart (SVG) ---
function TeamRadar({ thisWeek, lastWeek }: { thisWeek: number[]; lastWeek: number[] }) {
  const labels = ["Focus", "Completion", "Consistency", "Signals", "Quality"];
  const size = 220;
  const center = size / 2;
  const maxR = 75;
  const levels = 4;

  const angleStep = (2 * Math.PI) / 5;
  const startAngle = -Math.PI / 2;

  const getPoint = (index: number, value: number) => {
    const angle = startAngle + index * angleStep;
    const r = (value / 100) * maxR;
    return { x: center + r * Math.cos(angle), y: center + r * Math.sin(angle) };
  };

  const getPolygonPoints = (values: number[]) =>
    values.map((v, i) => {
      const p = getPoint(i, v);
      return `${p.x},${p.y}`;
    }).join(" ");

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px", marginTop: "10px" }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Grid circles */}
        {Array.from({ length: levels }).map((_, i) => {
          const r = ((i + 1) / levels) * maxR;
          const points = Array.from({ length: 5 }).map((_, j) => {
            const angle = startAngle + j * angleStep;
            return `${center + r * Math.cos(angle)},${center + r * Math.sin(angle)}`;
          }).join(" ");
          return <polygon key={i} points={points} fill="none" stroke={T.borderMid} strokeWidth={1} />;
        })}
        {/* Axis lines */}
        {Array.from({ length: 5 }).map((_, i) => {
          const angle = startAngle + i * angleStep;
          return (
            <line key={i}
              x1={center} y1={center}
              x2={center + maxR * Math.cos(angle)}
              y2={center + maxR * Math.sin(angle)}
              stroke={T.borderMid} strokeWidth={1}
            />
          );
        })}
        {/* Last week polygon */}
        <polygon
          points={getPolygonPoints(lastWeek)}
          fill="rgba(148,163,184,0.1)"
          stroke={T.textFaint}
          strokeWidth={1}
          strokeDasharray="4 3"
        />
        {/* This week polygon */}
        <polygon
          points={getPolygonPoints(thisWeek)}
          fill={`${T.primary}20`}
          stroke={T.primary}
          strokeWidth={2}
          style={{ transition: "all 0.4s ease" }}
        />
        {/* Data points */}
        {thisWeek.map((v, i) => {
          const p = getPoint(i, v);
          return <circle key={i} cx={p.x} cy={p.y} r={3.5} fill={T.primary} stroke="#fff" strokeWidth={1.5} />;
        })}
        {/* Labels */}
        {labels.map((label, i) => {
          const angle = startAngle + i * angleStep;
          const labelR = maxR + 22;
          const x = center + labelR * Math.cos(angle);
          const y = center + labelR * Math.sin(angle);
          return (
            <text key={i} x={x} y={y}
              textAnchor="middle" dominantBaseline="middle"
              fill={T.textMuted} fontSize={9} fontWeight={800}
              style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}
            >
              {label}
            </text>
          );
        })}
      </svg>
      {/* Legend */}
      <div style={{ display: "flex", gap: "16px" }}>
        <LegendDot label="V2.0 Current" color={T.primary} />
        <LegendDot label="Previous" color={T.textFaint} />
      </div>
    </div>
  );
}

export default function WorkBoardAnalytics({ uid, activities = [], isAdmin = false, employees = [] }: AnalyticsProps) {
  const [metrics, setMetrics] = useState<WorkMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const employeesRef = React.useRef(employees);
  employeesRef.current = employees;

  useEffect(() => {
    if (!uid) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadMetrics = async () => {
      setLoading(true);
      try {
        const data = await Promise.race([
          aggregateWorkMetrics(isAdmin ? null : uid, employeesRef.current),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 8000))
        ]);
        if (!cancelled) setMetrics(data);
      } catch (err) {
        console.warn("[WorkBoardAnalytics] Load failed or timed out:", err);
        if (!cancelled) setMetrics(null);
      }
      if (!cancelled) setLoading(false);
    };

    loadMetrics();
    return () => { cancelled = true; };
  }, [uid, isAdmin]);

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "400px", color: T.textFaint }}>
        <div className="spin" style={{ width: 32, height: 32, border: "3px solid rgba(0,0,0,0.05)", borderTopColor: T.primary, borderRadius: "50%" }} />
      </div>
    );
  }

  const m: WorkMetrics = metrics || {
    totalFocusHours: 0, weeklyTarget: 40, focusPercent: 0,
    totalTasksCompleted: 0, tasksDelta: 0, pendingSignals: 0,
    pendingSignalsList: [], activeEmployees: 0, activeEmployeesDelta: 0, totalEmployees: 0,
    completionRate: 0, signalCount: 0, additionalCount: 0,
    signalPercent: 50, additionalPercent: 50, todayActivities: [],
    todayFocusFormatted: "0hr 0m", todayFocusMinutes: 0,
    dailyDistribution: [], topPerformers: [], weeklyGrouped: [],
    radarThisWeek: [0, 0, 0, 0, 0], radarLastWeek: [0, 0, 0, 0, 0],
  };

  const barData = m.dailyDistribution.map((d: any) => ({
    name: d.name,
    value: d.focusHours,
    color: T.primary,
  }));

  return (
    <div style={{ fontFamily: T.font }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "20px" }}>
        
        {/* ROW 1: KPIs */}
        <div style={cardStyle}>
          <div style={cardHeaderStyle}>
            <span style={cardLabelStyle}>Focus Goal</span>
            <Target size={14} style={{ color: T.primary }} />
          </div>
          <div style={{ fontSize: "2.2rem", fontWeight: 900, color: T.text, letterSpacing: "-1.5px", lineHeight: 1 }}>
            {m.totalFocusHours}h
          </div>
          <div style={{ marginTop: "1rem" }}>
            <FocusGoalGauge value={m.totalFocusHours} target={m.weeklyTarget} />
          </div>
        </div>

        <div style={cardStyle}>
          <div style={cardHeaderStyle}>
            <span style={cardLabelStyle}>Tasks Completed</span>
            <DeltaBadge value={m.tasksDelta} />
          </div>
          <div style={{ fontSize: "2.2rem", fontWeight: 900, color: T.text, letterSpacing: "-1.5px", lineHeight: 1 }}>
            {m.totalTasksCompleted}
          </div>
          <div style={{ marginTop: "1rem", height: 120 }}>
            <WeeklyTimeDistribution data={barData} />
          </div>
        </div>

        <div style={cardStyle}>
          <div style={cardHeaderStyle}>
            <span style={cardLabelStyle}>Pending Signals</span>
            <div style={{
              display: "flex", alignItems: "center", gap: "4px",
              fontSize: "0.65rem", fontWeight: 800,
              color: m.pendingSignals === 0 ? T.success : T.danger,
            }}>
              {m.pendingSignals === 0 ? "0%" : ""}
              <span style={{ color: T.textFaint, fontWeight: 600 }}>vs last week</span>
            </div>
          </div>
          <div style={{ fontSize: "2.2rem", fontWeight: 900, color: T.text, letterSpacing: "-1.5px", lineHeight: 1 }}>
            {m.pendingSignals}
          </div>
          <div style={{ marginTop: "1rem", display: "flex", flexDirection: "column", gap: "6px" }}>
            {m.pendingSignalsList.length === 0 ? (
              <div style={{ fontSize: "0.75rem", fontWeight: 600, color: T.textFaint, padding: "8px 0" }}>All signals completed ✓</div>
            ) : (
              m.pendingSignalsList.map((s: any, i: number) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "8px", fontSize: "0.72rem", fontWeight: 700, padding: "6px 8px", background: T.surfaceSub, borderRadius: "6px", border: `1px solid ${T.border}` }}>
                  <span style={{ color: T.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.title}</span>
                  <span style={{ color: T.textMuted, fontSize: "0.65rem" }}>{s.employee}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div style={cardStyle}>
          <div style={cardHeaderStyle}>
            <span style={cardLabelStyle}>{isAdmin ? "Active Team" : "Activity Score"}</span>
            <DeltaBadge value={m.activeEmployeesDelta} />
          </div>
          <div style={{ fontSize: "2.2rem", fontWeight: 900, color: T.text, letterSpacing: "-1.5px", lineHeight: 1 }}>
             {isAdmin ? m.activeEmployees : m.completionRate}
             {!isAdmin && <span style={{ fontSize: "1.2rem", fontWeight: 700 }}>%</span>}
          </div>
          <div style={{ marginTop: "1rem" }}>
             <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
               {isAdmin ? (
                 <>
                   <MiniTag label="Active" count={m.activeEmployees} color={T.success} />
                   <MiniTag label="Total" count={m.totalEmployees} color={T.primary} />
                 </>
               ) : (
                 <>
                   <MiniTag label="Signals" count={m.signalCount} color={T.amber} />
                   <MiniTag label="Addtl" count={m.additionalCount} color={T.teal} />
                 </>
               )}
             </div>
          </div>
        </div>

        {/* ROW 2: Secondary Visuals */}
        <div style={cardStyle}>
          <div style={cardHeaderStyle}>
            <span style={cardLabelStyle}>Completion Rate</span>
            <CheckCircle2 size={14} style={{ color: T.success }} />
          </div>
          <div style={{ fontSize: "2.2rem", fontWeight: 900, color: T.text, letterSpacing: "-1.5px", lineHeight: 1 }}>
            {m.completionRate}<span style={{ fontSize: "1.2rem", fontWeight: 700 }}>%</span>
          </div>
          <div style={{ marginTop: "1.25rem" }}>
            <div style={{ height: 6, borderRadius: 4, background: T.surfaceSub, border: `1px solid ${T.border}`, overflow: "hidden" }}>
              <div style={{ height: "100%", borderRadius: 4, background: `linear-gradient(90deg, ${T.success}, ${T.teal})`, width: `${m.completionRate}%`, transition: "all 0.8s ease" }} />
            </div>
            <div style={{ fontSize: "0.68rem", fontWeight: 700, color: T.textFaint, marginTop: "8px", textTransform: "uppercase", letterSpacing: "0.02em" }}>
              {m.totalTasksCompleted} of {m.totalTasksCompleted + m.pendingSignals} tasks synced
            </div>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={cardHeaderStyle}>
            <span style={cardLabelStyle}>Task Breakdown</span>
            <BarChart3 size={14} style={{ color: T.amber }} />
          </div>
          <div style={{ fontSize: "2.2rem", fontWeight: 900, color: T.text, letterSpacing: "-1.5px", lineHeight: 1 }}>
            {m.signalCount + m.additionalCount}
          </div>
          <div style={{ marginTop: "1rem" }}>
            <SignalAdditionalSplit signalPercent={m.signalPercent} additionalPercent={m.additionalPercent} signalCount={m.signalCount} additionalCount={m.additionalCount} />
          </div>
        </div>

        <div style={cardStyle}>
           <div style={cardHeaderStyle}>
             <span style={cardLabelStyle}>Today's Schedule</span>
             <Calendar size={14} style={{ color: T.textMuted }} />
           </div>
           <TodayScheduleCard activities={m.todayActivities} />
        </div>

        <div style={cardStyle}>
          <div style={cardHeaderStyle}>
            <span style={cardLabelStyle}>Productivity Trend</span>
            <DeltaBadge value={0} />
          </div>
          <div style={{ fontSize: "2.2rem", fontWeight: 900, color: T.text, letterSpacing: "-1.5px", lineHeight: 1 }}>
            {m.todayFocusFormatted}
          </div>
          <div style={{ marginTop: "1rem", height: 80 }}>
            <DailyProductivityMini data={m.dailyDistribution} />
          </div>
          <div style={{ display: "flex", gap: "12px", marginTop: "12px", justifyContent: "center" }}>
            <LegendDot label="Signals" color={T.primary} />
            <LegendDot label="Extra" color={T.success} />
          </div>
        </div>

        {/* ROW 3: Deep Insights */}
        <div style={{ ...cardStyle, gridColumn: "span 1" }}>
          <div style={cardHeaderStyle}>
            <span style={cardLabelStyle}>Mission Radar</span>
            <RadarIcon size={14} style={{ color: T.primary }} />
          </div>
          <TeamRadar thisWeek={m.radarThisWeek} lastWeek={m.radarLastWeek} />
        </div>

        <div style={{ ...cardStyle, gridColumn: "span 1" }}>
          <div style={cardHeaderStyle}>
             <span style={cardLabelStyle}>{isAdmin ? "Top Performers" : "Sync Stats"}</span>
             <Users size={14} style={{ color: T.textMuted }} />
          </div>
          <TopPerformersTable performers={m.topPerformers} />
        </div>

        <div style={{ ...cardStyle, gridColumn: "span 2" }}>
           <div style={cardHeaderStyle}>
             <span style={cardLabelStyle}>Weekly Activity Distribution</span>
             <div style={{ display: "flex", gap: "10px" }}>
               <LegendDot label="Signals" color={T.primary} />
               <LegendDot label="Addtl" color={T.success} />
             </div>
           </div>
           <div style={{ height: 220, marginTop: "1rem" }}>
             <WeeklyGroupedBar data={m.weeklyGrouped} />
           </div>
        </div>

      </div>

      <style jsx>{` .spin { animation: spin 1s linear infinite; } @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } `}</style>
    </div>
  );
}

function MiniTag({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "6px", padding: "4px 10px", borderRadius: "10px", background: T.surfaceSub, border: `1px solid ${T.border}`, fontSize: "0.72rem" }}>
      <div style={{ width: 6, height: 6, borderRadius: "50%", background: color }} />
      <span style={{ fontWeight: 700, color: T.textMuted }}>{label}</span>
      <span style={{ fontWeight: 900, color: T.text }}>{count}</span>
    </div>
  );
}

function LegendDot({ label, color }: { label: string; color: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
      <div style={{ width: 6, height: 6, borderRadius: "50%", background: color }} />
      <span style={{ fontSize: "0.68rem", fontWeight: 700, color: T.textFaint, textTransform: "uppercase" }}>{label}</span>
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  background: T.surface,
  borderRadius: T.radiusXl,
  padding: "1.75rem",
  border: `1px solid ${T.border}`,
  boxShadow: T.shadow,
  display: "flex",
  flexDirection: "column",
  transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
};

const cardHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "12px",
};

const cardLabelStyle: React.CSSProperties = {
  fontSize: "0.75rem",
  fontWeight: 800,
  color: T.textFaint,
  textTransform: "uppercase",
  letterSpacing: "0.05em",
};
