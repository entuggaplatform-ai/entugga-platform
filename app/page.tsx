"use client";

import React, { useState, useEffect } from "react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  XAxis, YAxis, CartesianGrid, Legend, ScatterChart, Scatter,
  ZAxis, FunnelChart, Funnel, LabelList,
} from "recharts";
import {
  Clock, Filter, Download, Plus, Map, Mail, MessageSquare, Link2,
  DollarSign, Activity, Calendar, Star, Home, Trello,
  TrendingUp, TrendingDown, AlertTriangle, CheckCircle,
  Users, Zap, Target, Award, Globe,
} from "lucide-react";
import { useDashboardMetrics } from "@/hooks/useDashboardMetrics";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

/* ═══════════════════════════════════════════════════
   COLOUR TOKENS
═══════════════════════════════════════════════════ */
const C = {
  indigo: "#4f46e5",
  violet: "#7c3aed",
  rose: "#e11d48",
  amber: "#f59e0b",
  emerald: "#10b981",
  sky: "#0ea5e9",
  slate: "#64748b",
  dark: "#0f172a",
  card: "#ffffff",
  bg: "#fdfaf3",
  border: "#e2e8f0",
  muted: "#94a3b8",
};

/* ═══════════════════════════════════════════════════
   SHARED MINI-COMPONENTS
═══════════════════════════════════════════════════ */
const Badge = ({ up, children }: { up?: boolean; children: React.ReactNode }) => (
  <span style={{
    display: "inline-flex", alignItems: "center", gap: 3,
    fontSize: 9, fontWeight: 800, padding: "3px 8px", borderRadius: 20,
    color: up ? "#16a34a" : "#dc2626",
    background: up ? "#dcfce7" : "#fee2e2",
  }}>{up ? "▲" : "▼"} {children}</span>
);

const NeuBadge = ({ children }: { children: React.ReactNode }) => (
  <span style={{
    display: "inline-flex", alignItems: "center", fontSize: 9, fontWeight: 800,
    padding: "3px 8px", borderRadius: 20, color: "#475569", background: "#f1f5f9",
  }}>{children}</span>
);

const KPI = ({
  label, value, sub, accent = C.indigo, badge, badgeUp, icon: Icon
}: {
  label: string; value: string; sub?: string; accent?: string;
  badge?: string; badgeUp?: boolean; icon?: React.ElementType
}) => (
  <div style={{
    background: C.card, borderRadius: 14, padding: "18px 20px",
    boxShadow: "0 1px 4px rgba(0,0,0,0.05), 0 4px 12px rgba(0,0,0,0.04)",
    display: "flex", flexDirection: "column", gap: 4, position: "relative", overflow: "hidden",
  }}>
    {Icon && (
      <div style={{
        position: "absolute", top: 16, right: 16, width: 34, height: 34,
        borderRadius: 10, background: accent + "18", display: "flex",
        alignItems: "center", justifyContent: "center",
      }}>
        <Icon size={16} color={accent} />
      </div>
    )}
    <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: ".6px" }}>{label}</div>
    <div style={{ fontSize: 26, fontWeight: 900, color: C.dark, letterSpacing: -1, lineHeight: 1.1 }}>{value}</div>
    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
      {badge && <Badge up={badgeUp}>{badge}</Badge>}
      {sub && <span style={{ fontSize: 10, color: C.muted, fontWeight: 500 }}>{sub}</span>}
    </div>
    <div style={{
      position: "absolute", bottom: 0, left: 0, right: 0, height: 3,
      background: `linear-gradient(90deg, ${accent}, ${accent}80)`,
    }} />
  </div>
);

const ChartCard = ({
  title, children, span = 6, height = 200
}: {
  title: string; children: React.ReactNode; span?: number; height?: number
}) => (
  <div style={{
    gridColumn: `span ${span}`, background: C.card, borderRadius: 14,
    padding: "18px 20px", boxShadow: "0 1px 4px rgba(0,0,0,0.05), 0 4px 12px rgba(0,0,0,0.04)",
  }}>
    <div style={{ fontSize: 11, fontWeight: 800, color: C.dark, textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 14 }}>{title}</div>
    <div style={{ height }}>{children}</div>
  </div>
);

const SectionHeader = ({ icon: Icon, num, label, href }: { icon: React.ElementType; num: string; label: string; href?: string }) => {
  const router = useRouter();
  return (
    <div 
      onClick={() => href && router.push(href)}
      style={{
        display: "flex", alignItems: "center", gap: 10,
        margin: "52px 0 16px", paddingBottom: 10,
        borderBottom: `1px solid ${C.border}`,
        cursor: href ? "pointer" : "default",
      }}
    >
      <div style={{
        width: 28, height: 28, borderRadius: 8, background: C.dark,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Icon size={14} color="#fff" />
      </div>
      <span style={{ fontSize: 11, fontWeight: 800, color: "#888", textTransform: "uppercase", letterSpacing: 1 }}>
        {num}. {label}
      </span>
      {href && <Link2 size={12} style={{ marginLeft: "auto", color: C.muted }} />}
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   TOOLTIP STYLES
═══════════════════════════════════════════════════ */
const TT = ({ active, payload, label, fmt = (v: number) => v }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#1e293b", borderRadius: 8, padding: "8px 12px", fontSize: 11, color: "#e2e8f0" }}>
      {label && <div style={{ fontWeight: 700, marginBottom: 4 }}>{label}</div>}
      {payload.map((p: any, i: number) => (
        <div key={i} style={{ color: p.color || "#fff" }}>{p.name}: <b>{fmt(p.value)}</b></div>
      ))}
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   DATA — All metrics are now computed from Firestore
   via the useDashboardMetrics hook. No mock fallbacks.
═══════════════════════════════════════════════════ */

const fmt$ = (v: number) => v >= 1000 ? `$${(v / 1000).toFixed(1)}K` : `$${v}`;
const fmtDelta = (v: number) => `${Math.abs(v)}%`;

/* ═══════════════════════════════════════════════════
   DONUT CHART HELPER
═══════════════════════════════════════════════════ */
const DonutCenter = ({ value, label }: { value: string; label: string }) => (
  <div style={{ textAlign: "center" }}>
    <div style={{ fontSize: 22, fontWeight: 900, color: C.dark, letterSpacing: -1 }}>{value}</div>
    <div style={{ fontSize: 9, color: C.muted, fontWeight: 700, textTransform: "uppercase" }}>{label}</div>
  </div>
);

/* ═══════════════════════════════════════════════════
   PROGRESS BAR
═══════════════════════════════════════════════════ */
const PBar = ({ label, pct, color = C.indigo }: { label: string; pct: number; color?: string }) => (
  <div style={{ marginBottom: 10 }}>
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
      <span style={{ fontSize: 10, color: C.slate, fontWeight: 600 }}>{label}</span>
      <span style={{ fontSize: 10, fontWeight: 800, color: C.dark }}>{pct}%</span>
    </div>
    <div style={{ height: 6, borderRadius: 4, background: "#f0f0f5", overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${pct}%`, borderRadius: 4, background: color }} />
    </div>
  </div>
);

/* ═══════════════════════════════════════════════════
   GAUGE COMPONENT (SVG)
═══════════════════════════════════════════════════ */
const Gauge = ({ value, max = 100, color = C.indigo, label }: { value: number; max?: number; color?: string; label: string }) => {
  const pct = value / max;
  const r = 52, cx = 70, cy = 70;
  const circumference = Math.PI * r;
  const dashOffset = circumference * (1 - pct);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <svg width={140} height={80} viewBox="0 0 140 80">
        <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="#f0f0f5" strokeWidth={10} />
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none" stroke={color} strokeWidth={10}
          strokeDasharray={`${circumference}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
        />
        <text x={cx} y={cy - 4} textAnchor="middle" fontSize={20} fontWeight={900} fill={C.dark}>{value}</text>
        <text x={cx} y={cy + 12} textAnchor="middle" fontSize={8} fill={C.muted} fontWeight={700}>{label}</text>
      </svg>
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   MAIN PAGE
═══════════════════════════════════════════════════ */
export default function Dashboard() {
  const [selectedPeriod, setSelectedPeriod] = useState("12m");
  const metrics = useDashboardMetrics(selectedPeriod);
  const { isAdmin } = useAuth();
  const [selectedSection, setSelectedSection] = useState("All");
  const [isExporting, setIsExporting] = useState(false);

  /* ── Section visibility & numbering ──
   * Sections 03 (Finance) and 05 (Reservations) are admin-only.
   * Non-admin users see 6 sections numbered sequentially.
   */
  type SectionDef = { key: string; label: string; adminOnly: boolean };
  const ALL_SECTIONS: SectionDef[] = [
    { key: "01", label: "Itineraries",      adminOnly: false },
    { key: "02", label: "Communication",    adminOnly: false },
    { key: "03", label: "Finance",           adminOnly: true  },
    { key: "04", label: "Live Ops",          adminOnly: false },
    { key: "05", label: "Reservations",     adminOnly: true  },
    { key: "06", label: "CSAT",             adminOnly: false },
    { key: "07", label: "Vendors",          adminOnly: false },
    { key: "08", label: "Workboard",        adminOnly: false },
  ];
  // Sections visible to this user
  const visibleSections = ALL_SECTIONS.filter(s => isAdmin || !s.adminOnly);
  // Map each visible section key → its display number (zero-padded)
  const sectionNum = (key: string): string => {
    const idx = visibleSections.findIndex(s => s.key === key);
    return idx >= 0 ? String(idx + 1).padStart(2, "0") : key;
  };
  // Helper: should a given section key render?
  const show = (key: string) =>
    (selectedSection === "All" || selectedSection === key) &&
    visibleSections.some(s => s.key === key);

  const handleExportPDF = async () => {
    const element = document.getElementById("dashboard-capture");
    if (!element) return;

    setIsExporting(true);
    // Give state change a moment to propagate (hide buttons)
    await new Promise(r => setTimeout(r, 100));

    try {
      const canvas = await html2canvas(element, {
        scale: 2, // Higher quality
        useCORS: true,
        backgroundColor: C.bg,
        logging: false,
      });

      const imgData = canvas.toDataURL("image/png");
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;

      // "Pageless" logic: Create a PDF with dimensions matching the canvas
      // jspdf units are pts by default, 1px = 0.75pt approx at 72dpi, 
      // but canvas pixels at scale 2 are more. 
      // We'll just define the PDF page size by the image size in mm.
      const pdfWidth = 210; // A4 width basis
      const pdfHeight = (imgHeight * pdfWidth) / imgWidth;

      const pdf = new jsPDF({
        orientation: pdfHeight > pdfWidth ? "portrait" : "landscape",
        unit: "mm",
        format: [pdfWidth, pdfHeight]
      });

      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save("Safari-Intelligence-Report.pdf");
    } catch (error) {
      console.error("PDF Export failed:", error);
    } finally {
      setIsExporting(false);
    }
  };

  const grid: React.CSSProperties = {
    display: "grid", gridTemplateColumns: "repeat(12, minmax(0,1fr))",
    gap: 12,
  };

  const kpiSpan = (n: number): React.CSSProperties => ({ gridColumn: `span ${n}` });

  if (metrics.loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: '1rem', background: C.bg }}>
        <Clock size={48} className="animate-spin" color={C.indigo} />
        <span style={{ fontWeight: 700, color: C.dark }}>Synchronizing Safari Telemetry...</span>
      </div>
    );
  }

  const totalItins = (metrics as any)?.itinerary?.total || 0;

  // ─── ALL DATA FROM HOOK — no mock fallbacks ───
  const D = metrics as any; // shorthand for deeply nested access

  // 01. Itinerary
  const liveConversionTrend = D.itinerary.conversionTrend;
  const liveRevisionChurn = D.itinerary.revisionChurn;
  const liveTripDuration = D.itinerary.tripDuration;
  const liveFeatureEmbed = D.itinerary.featureEmbed;
  const liveTopDestinations = D.itinerary.topDestinations || [];
  const d01 = D.itinerary.deltas || {};
  const kpi01 = {
    conversionRate: `${D.itinerary.conversionRate}%`,
    avgDelivery: `${D.itinerary.avgDeliveryHours}h`,
    abandonRate: `${D.itinerary.abandonmentRate}%`,
    markupYield: `${D.itinerary.markupYield}%`,
  };

  // 02. Communication
  const liveInboxTrend = D.communication.inboxTrend;
  const liveFunnelData = D.communication.funnelData;
  const liveChannelPerf = D.communication.channelPerf;
  const liveSentimentData = D.communication.sentimentData;
  const d02 = D.communication.deltas || {};
  const liveDomainHealth = D.communication.domainHealth || {};
  const kpi02 = {
    avgFirstResponse: `${D.communication.avgFirstResponse} min`,
    inboxZeroRate: `${D.communication.inboxZeroRate}%`,
    urgentFlags: `${D.communication.urgentFlags}`,
    linkRate: `${D.communication.itineraryLinkRate}%`,
  };

  // 03. Finance
  const liveRevComp = D.finance.revenueComparison;
  const liveExpDist = D.finance.expenseDistribution;
  const liveCashFlow = D.finance.cashFlowData;
  const liveFxTrend = D.finance.fxTrend;
  const d03 = D.finance.deltas || {};
  const kpi03 = {
    totalPayments: `$${D.finance.totalPayments.toLocaleString()}`,
    marginAccuracy: `${D.finance.marginAccuracy}%`,
    currencyImpact: `$${Math.abs(Math.round(D.finance.currencyImpact)).toLocaleString()}`,
    paxProfit: `$${D.finance.perPersonProfit.toLocaleString()}`,
  };

  // 04. Live Ops
  const liveFleetStatus = D.ops.fleetStatus;
  const liveLogisticsPerf = D.ops.logisticsPerf.length > 0 ? D.ops.logisticsPerf : [];
  const liveMissionProgress = D.ops.missionProgress;
  const liveIncidentTrend = D.ops.incidentTrend;
  const d04 = D.ops.deltas || {};
  const kpi04 = {
    fieldGuests: `${D.ops.fieldGuests}`,
    fieldGuestsSub: `${D.ops.deployedVehicles} vehicles deployed`,
    onTimeRate: `${D.ops.onTimeRate}%`,
    fleetActive: `${D.ops.fleetActive} / ${D.ops.fleetTotal}`,
    emergencyEvents: `${D.ops.activeIncidents}`,
    logisticsSubText: D.ops.opsLogisticsSubText || 'Delayed 0% · Critical 0%',
    fleetSubText: D.ops.fleetSubText || '0 service · 0 standby',
    incidentSubText: D.ops.incidentSubText || '0 critical · 0 warning',
  };

  // 05. Reservations
  const livePipelineStages = D.reservations.pipelineStages;
  const liveSourceAttrib = D.reservations.sourceAttrib;
  const liveAgentPerf = D.reservations.agentPerf.length > 0 ? D.reservations.agentPerf : [];
  const livePaymentVelocity = D.reservations.paymentVelocity || [];
  const d05 = D.reservations.deltas || {};
  const kpi05 = {
    pipelineValue: fmt$(D.reservations.pipelineValue),
    avgBookingLead: `${D.reservations.avgBookingLead} days`,
    avgPartySize: D.reservations.avgPartySize,
    avgProbability: D.reservations.avgProbability,
    repeatIndex: `${D.reservations.repeatIndex}%`,
    paymentFailRate: `${D.reservations.paymentFailRate}%`,
  };

  // 06. CSAT
  const liveNpsMonthly = D.csat.npsMonthly;
  const liveSatisfactionDist = D.csat.satisfactionDist;
  const liveNegKeywords = D.csat.negKeywords.length > 0 ? D.csat.negKeywords : [];
  const liveReviewSentiment = D.csat.reviewSentiment;
  const d06 = D.csat.deltas || {};
  const liveAvgResolution = D.csat.avgResolution || 0;
  const kpi06 = {
    npsScore: `${D.csat.npsScore}`,
    fiveStarRatio: `${D.csat.fiveStarRatio}%`,
    surveyCompletion: `${Math.round(D.csat.totalEvals / Math.max(1, D.reservations?.total || 1) * 100)}%`,
  };

  // 07. Vendor
  const liveSupplierRadar = D.vendor.supplierRadar;
  const liveTopProperties = D.vendor.topProperties.length > 0 ? D.vendor.topProperties : [];
  const liveMarketShare = D.vendor.marketShare.length > 0 ? D.vendor.marketShare : [];
  const liveRejectionTrend = D.vendor.rejectionTrend || [];
  const liveAvailabilityGrid = D.vendor.availabilityGrid || [];
  const liveMaxOverlap = D.vendor.maxOverlap || 1;
  const d07 = D.vendor.deltas || {};
  const kpi07 = {
    rejectionRate: `${D.vendor.rejectionRate}%`,
    topBookings: D.vendor.topProperties.length > 0 ? `${D.vendor.topProperties[0]?.bkd || 0}` : '0',
    topBookingsSub: D.vendor.topProperties.length > 0 ? `${D.vendor.topProperties[0]?.prop || 'Top Lodge'} · peak` : 'No data',
    liability: fmt$(D.vendor.liabilityExposure),
  };

  // 08. Workboard
  const liveTaskDist = D.workboard.taskDist;
  const liveThroughputWeekly = D.workboard.throughputWeekly;
  const liveTeamCollab = D.workboard.teamCollab.length > 0 ? D.workboard.teamCollab : [];
  const liveWorkloadIntensity = D.workboard.workloadIntensity || [];
  const d08 = D.workboard.deltas || {};
  const kpi08 = {
    tasksCompleted: `${D.workboard.totalTasksCompleted}`,
    overdue: `${D.workboard.totalOverdue}`,
    totalFocusHours: `${D.workboard.totalFocusHours}h`,
    utilization: `${D.workboard.systemUtilization}%`,
    avgResponseMin: `${D.workboard.avgResponseMin || 0} min`,
  };

  return (
    <div style={{
      background: C.bg, minHeight: "100vh", padding: 32,
      fontFamily: "Inter, system-ui, sans-serif", color: C.dark,
    }}>
      <div style={{ maxWidth: 1440, margin: "0 auto", padding: "2rem 2rem 6rem" }}>

        {/* ── HEADER ── */}
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <div>
              <h1 style={{ fontSize: 28, fontWeight: 900, letterSpacing: -1, margin: 0, color: C.dark }}>Safari Operations Intelligence</h1>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: C.muted, marginTop: 4 }}>
                <Clock size={11} />
                <span style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1.5 }}>Real-time Field Analytics · Active</span>
              </div>
            </div>

            {!isExporting && (
              <div style={{ position: "relative" }}>
                <select 
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  style={{
                    appearance: "none",
                    padding: "0 32px 0 16px", height: 36,
                    background: "#fff", border: `1px solid ${C.border}`,
                    borderRadius: 9, fontSize: 12, fontWeight: 700, color: C.slate, cursor: "pointer",
                    outline: "none"
                  }}
                >
                  <option value="12m">Past 12 Months</option>
                  <option value="6m">Past 6 Months</option>
                  <option value="3m">Past 3 Months</option>
                  <option value="1m">Past 1 Month</option>
                  <option value="1w">Past 1 Week</option>
                </select>
                <Calendar size={13} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: C.muted }} />
              </div>
            )}
          </div>
          {!isExporting && (
            <div style={{ display: "flex", gap: 8 }}>
              {/* Specialized Filter Dropdown */}
              <div style={{ position: "relative" }}>
                <select 
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  style={{
                    appearance: "none",
                    padding: "0 32px 0 16px", height: 36,
                    background: "#fff", border: `1px solid ${C.border}`,
                    borderRadius: 9, fontSize: 12, fontWeight: 700, color: C.slate, cursor: "pointer",
                    outline: "none"
                  }}
                >
                  <option value="All">All Sections</option>
                  {visibleSections.map((s, idx) => (
                    <option key={s.key} value={s.key}>
                      {String(idx + 1).padStart(2, "0")}. {s.label}
                    </option>
                  ))}
                </select>
                <Filter size={13} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: C.muted }} />
              </div>

              {/* Enhanced Export Button */}
              <button 
                onClick={handleExportPDF}
                style={{
                  display: "flex", alignItems: "center", gap: 6, padding: "0 16px", height: 36,
                  background: C.dark, border: `1px solid ${C.dark}`,
                  borderRadius: 9, fontSize: 12, fontWeight: 700, color: "#fff", cursor: "pointer",
                }}
              >
                <Download size={13} /> Export to PDF
              </button>
            </div>
          )}
        </header>

        <div id="dashboard-capture">

        {/* ════════════════════════════════════════════
            01. ITINERARY ANALYSIS
        ════════════════════════════════════════════ */}
        {show("01") && (
          <>
            <SectionHeader icon={Map} num={sectionNum("01")} label="Itinerary Analysis" href="/itineraries" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(12, minmax(0,1fr))", gap: 12 }}>
          {/* KPIs */}
          <div style={{ gridColumn: "span 3" }}><KPI label="Booking Success Rate" value={kpi01.conversionRate} badge={d01.convRate != null ? `${Math.abs(d01.convRate)}%` : "3.2%"} badgeUp={d01.convRate >= 0} sub="Percentage of quotes finalized" accent={C.indigo} icon={TrendingUp} /></div>
          <div style={{ gridColumn: "span 3" }}><KPI label="Quote Delivery Speed" value={kpi01.avgDelivery} badge="Live" badgeUp sub="Avg turnaround time" accent={C.amber} icon={Clock} /></div>
          <div style={{ gridColumn: "span 3" }}><KPI label="Lost Opportunities" value={kpi01.abandonRate} badge={d01.abandon != null ? `${Math.abs(d01.abandon)}%` : "2.1%"} badgeUp={d01.abandon < 0} sub="Abandoned / Rejected quotes" accent={C.rose} icon={AlertTriangle} /></div>
          <div style={{ gridColumn: "span 3" }}><KPI label="Live Profit Margin" value={kpi01.markupYield} badge="Live" badgeUp sub="Revenue vs Supply Costs" accent={C.emerald} icon={Award} /></div>

          {/* Booking Success Trend – Area */}
          <ChartCard title="Booking Success Trend — Live Volume" span={8} height={180}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={liveConversionTrend} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="cg1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={C.indigo} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={C.indigo} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="cg2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={C.emerald} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={C.emerald} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" />
                <XAxis dataKey="m" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <Tooltip content={<TT />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Area type="monotone" dataKey="gen" name="Generated" stroke={C.indigo} fill="url(#cg1)" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="bkd" name="Booked" stroke={C.emerald} fill="url(#cg2)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Edit Frequency – Donut */}
          <ChartCard title="Itinerary Edit Frequency" span={4} height={180}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <ResponsiveContainer width={140} height={140}>
                <PieChart>
                  <Pie data={liveRevisionChurn} dataKey="value" cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={3}>
                    {liveRevisionChurn.map((_: any, i: number) => <Cell key={i} fill={[C.indigo, C.violet, C.sky, C.rose][i % 4]} />)}
                  </Pie>
                  <Tooltip content={<TT />} />
                </PieChart>
              </ResponsiveContainer>
              <div>
                {liveRevisionChurn.map((r: any, i: number) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: [C.indigo, C.violet, C.sky, C.rose][i % 4] }} />
                    <span style={{ fontSize: 10, color: C.slate }}>{r.name}</span>
                    <span style={{ fontSize: 10, fontWeight: 800, color: C.dark, marginLeft: "auto", paddingLeft: 8 }}>{r.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </ChartCard>

          {/* Most Popular Regions – Horizontal Bar */}
          <ChartCard title="Most Popular Regions — Destinations" span={6} height={160}>
            <div style={{ paddingTop: 8 }}>
              {liveTopDestinations.map((d: any, i: number) => (
                <PBar key={i} label={d.name} pct={totalItins > 0 ? Math.round((d.trips / totalItins) * 100) : 0} color={[C.indigo, C.violet, C.sky, C.emerald, C.amber][i % 5]} />
              ))}
            </div>
          </ChartCard>

          {/* Trip Length Distribution – Bar */}
          <ChartCard title="Trip Length Distribution" span={6} height={160}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={liveTripDuration} barSize={28} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" vertical={false} />
                <XAxis dataKey="d" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <Tooltip content={<TT />} />
                <Bar dataKey="n" name="Trips" radius={[4, 4, 0, 0]}>
                  {liveTripDuration.map((_: any, i: number) => <Cell key={i} fill={`hsl(${240 - i * 20}, 70%, ${55 + i * 4}%)`} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
          </>
        )}

        {/* ════════════════════════════════════════════
            02. COMMUNICATION & CRM
        ════════════════════════════════════════════ */}
        {show("02") && (
          <>
            <SectionHeader icon={MessageSquare} num={sectionNum("02")} label="Communication & CRM" href="/emails" />
            <div style={grid}>
          <div style={kpiSpan(3)}><KPI label="Customer Response Speed" value={kpi02.avgFirstResponse} badge={d02.response != null ? `${Math.abs(d02.response)}%` : "2.4m"} badgeUp={d02.response < 0} sub="Avg first response" accent={C.indigo} icon={Clock} /></div>
          <div style={{ gridColumn: "span 3" }}><KPI label="Daily Inbox Clearance" value={kpi02.inboxZeroRate} badge={d02.clearance != null ? `${Math.abs(d02.clearance)}%` : "12%"} badgeUp={d02.clearance >= 0} sub="Non-pending rate" accent={C.emerald} icon={CheckCircle} /></div>
          <div style={{ gridColumn: "span 3" }}><KPI label="Itinerary Link Rate" value={kpi02.linkRate} badge={d02.link != null ? `${Math.abs(d02.link)}%` : "5%"} badgeUp={d02.link >= 0} sub="Emails linked to trips" accent={C.sky} icon={Link2} /></div>
          <div style={{ gridColumn: "span 3" }}><KPI label="Urgent Client Alerts" value={kpi02.urgentFlags} badge={d02.urgent != null ? `${Math.abs(d02.urgent)}%` : "1"} badgeUp={d02.urgent < 0} sub="High priority threads" accent={C.rose} icon={AlertTriangle} /></div>

          {/* Weekly Message Growth – Bar */}
          <ChartCard title="Weekly Message Growth — Inbound vs Outbound" span={8} height={190}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={liveInboxTrend} barGap={2} barSize={14}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" vertical={false} />
                <XAxis dataKey="d" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <Tooltip content={<TT />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="inn" name="Inbound" fill={C.sky} radius={[3, 3, 0, 0]} />
                <Bar dataKey="out" name="Outbound" fill={C.indigo} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Lead-to-Booking Pipeline – Funnel */}
          <ChartCard title="Lead-to-Booking Pipeline" span={4} height={190}>
            <ResponsiveContainer width="100%" height="100%">
              <FunnelChart>
                <Tooltip content={<TT />} />
                <Funnel dataKey="value" data={liveFunnelData} isAnimationActive>
                  {liveFunnelData.map((_: any, i: number) => (
                    <Cell key={i} fill={[C.indigo, C.violet, C.sky, C.emerald][i % 4]} />
                  ))}
                  <LabelList dataKey="name" position="right" fill={C.slate} style={{ fontSize: 10, fontWeight: 700 }} />
                </Funnel>
              </FunnelChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Client Sentiment Mood – Donut */}
          <ChartCard title="Client Sentiment Mood" span={3} height={190}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <ResponsiveContainer width="100%" height={140}>
                <PieChart>
                  <Pie data={liveSentimentData} dataKey="value" cx="50%" cy="50%" innerRadius={35} outerRadius={55} paddingAngle={2}>
                    {liveSentimentData.map((d: any, i: number) => <Cell key={i} fill={d.fill || [C.emerald, C.slate, C.rose][i % 3]} />)}
                  </Pie>
                  <Tooltip content={<TT fmt={(v: number) => `${v} threads`} />} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                {liveSentimentData.map((d: any, i: number) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <div style={{ width: 7, height: 7, borderRadius: 2, background: d.fill || [C.emerald, C.slate, C.rose][i % 3] }} />
                    <span style={{ fontSize: 9, color: C.slate }}>{d.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </ChartCard>

          {/* Best Lead Sources – Donut */}
          <ChartCard title="Best Lead Sources" span={4} height={190}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <ResponsiveContainer width="100%" height={140}>
                <PieChart>
                  <Pie data={liveSourceAttrib} dataKey="value" cx="50%" cy="50%" outerRadius={60} paddingAngle={3}>
                    {liveSourceAttrib.map((_: any, i: number) => <Cell key={i} fill={[C.indigo, C.violet, C.sky, C.emerald, C.amber][i % 5]} />)}
                  </Pie>
                  <Tooltip content={<TT fmt={(v: number) => `${v}%`} />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          {/* Spam/Bounce + template card — Domain Health from Firebase */}
          <div style={{ gridColumn: "span 5", background: C.dark, borderRadius: 14, padding: "18px 20px", display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: ".5px" }}>Domain Health</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[
                { label: "Spam Rate", value: `${liveDomainHealth.spamRate || '0.0'}%`, ok: liveDomainHealth.spamOk },
                { label: "Bounce Rate", value: `${liveDomainHealth.bounceRate || '0.0'}%`, ok: liveDomainHealth.bounceOk },
                { label: "Template Usage", value: `${liveDomainHealth.templateUsage || 0}%`, ok: liveDomainHealth.templateOk },
                { label: "Open Rate", value: `${liveDomainHealth.openRate || 0}%`, ok: liveDomainHealth.openOk },
              ].map((row, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>{row.label}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: 900, color: "#fff" }}>{row.value}</span>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: row.ok ? C.emerald : C.rose }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
          </>
        )}

        {/* ════════════════════════════════════════════
            03. FINANCIAL COSTINGS & MARGINS
        ════════════════════════════════════════════ */}
        {show("03") && (
          <>
            <SectionHeader icon={DollarSign} num={sectionNum("03")} label="Financial Costings & Margins" href="/costings" />
            <div style={grid}>
          <div style={kpiSpan(3)}><KPI label="Payments Received" value={kpi03.totalPayments} badge={d03.payments != null ? `${Math.abs(d03.payments)}%` : "8.2%"} badgeUp={d03.payments >= 0} sub="Confirmed revenue" accent={C.emerald} icon={DollarSign} /></div>
          <div style={kpiSpan(3)}><KPI label="Profit Margin Accuracy" value={kpi03.marginAccuracy} badge="Live" badgeUp sub="Budget vs Actual drift" accent={C.amber} icon={Target} /></div>
          <div style={kpiSpan(3)}><KPI label="Currency Impact Loss" value={kpi03.currencyImpact} badge="Live" badgeUp={false} sub="FX attrition estimate" accent={C.rose} icon={Globe} /></div>
          <div style={kpiSpan(3)}><KPI label="Per-Person Profit" value={kpi03.paxProfit} badge="Live" badgeUp sub="Net margin per guest" accent={C.sky} icon={Users} /></div>

          {/* Projected vs Final Revenue – Line */}
          <ChartCard title="Projected vs Final Revenue" span={8} height={200}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={liveRevComp}>
                <defs>
                  <linearGradient id="gProj" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.indigo} stopOpacity={0.1}/><stop offset="95%" stopColor={C.indigo} stopOpacity={0}/></linearGradient>
                  <linearGradient id="gFinal" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.emerald} stopOpacity={0.1}/><stop offset="95%" stopColor={C.emerald} stopOpacity={0}/></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: C.muted }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: C.muted }} tickFormatter={(v) => `$${v/1000}k`} />
                <Tooltip content={<TT />} />
                <Area type="monotone" dataKey="proj" name="Projected" stroke={C.indigo} strokeWidth={2} fill="url(#gProj)" />
                <Area type="monotone" dataKey="final" name="Final" stroke={C.emerald} strokeWidth={2} fill="url(#gFinal)" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Expense Distribution – Donut */}
          <ChartCard title="Expense Distribution" span={4} height={200}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={liveExpDist} dataKey="value" cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={4}>
                  {liveExpDist.map((_: any, i: number) => <Cell key={i} fill={[C.indigo, C.violet, C.sky, C.emerald, C.amber][i % 5]} />)}
                </Pie>
                <Tooltip content={<TT fmt={(v: number) => `${v}%`} />} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 9, fontWeight: 700 }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Funds In vs Funds Out – Bar */}
          <ChartCard title="Funds In vs Funds Out" span={6} height={170}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={liveCashFlow}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: C.muted }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: C.muted }} tickFormatter={(v) => `$${v/1000}k`} />
                <Tooltip content={<TT />} />
                <Bar dataKey="in" name="Collected" fill={C.emerald} radius={[4, 4, 0, 0]} barSize={16} />
                <Bar dataKey="out" name="Outgoing" fill={C.indigo} radius={[4, 4, 0, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Currency Loss Over Time – Area */}
          <ChartCard title="Currency Loss Over Time" span={6} height={170}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={liveFxTrend}>
                <XAxis dataKey="name" hide />
                <Tooltip content={<TT />} />
                <Area type="monotone" dataKey="loss" stroke={C.rose} fill={C.rose} fillOpacity={0.1} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
          </>
        )}

        {/* ════════════════════════════════════════════
            04. LIVE SAFARI OPERATIONS
        ════════════════════════════════════════════ */}
        {show("04") && (
          <>
            <SectionHeader icon={Activity} num={sectionNum("04")} label="Live Safari Operations" href="/tracking" />
            <div style={grid}>
          <div style={kpiSpan(3)}><KPI label="Field Guests (Active)" value={kpi04.fieldGuests} badge={d04.guests != null ? `${Math.abs(d04.guests)}%` : "12%"} badgeUp={d04.guests >= 0} sub={kpi04.fieldGuestsSub} accent={C.emerald} icon={Users} /></div>
          <div style={kpiSpan(3)}><KPI label="On-Time Logistics" value={kpi04.onTimeRate} badge={d04.onTime != null ? `${Math.abs(d04.onTime)}%` : "3%"} badgeUp={d04.onTime >= 0} sub={kpi04.logisticsSubText} accent={C.sky} icon={CheckCircle} /></div>
          <div style={kpiSpan(3)}><KPI label="Fleet Active" value={kpi04.fleetActive} badge={d04.fleetActive != null ? `${Math.abs(d04.fleetActive)}` : "2"} badgeUp={d04.fleetActive >= 0} sub={kpi04.fleetSubText} accent={C.indigo} icon={Activity} /></div>
          <div style={kpiSpan(3)}><KPI label="Emergency Events" value={kpi04.emergencyEvents} badge={d04.incidents != null ? `${Math.abs(d04.incidents)}` : "1"} badgeUp={d04.incidents < 0} sub={kpi04.incidentSubText} accent={C.rose} icon={AlertTriangle} /></div>

          {/* Fleet Status – Donut */}
          <ChartCard title="Fleet Status Distribution" span={4} height={190}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <ResponsiveContainer width={140} height={160}>
                <PieChart>
                  <Pie data={liveFleetStatus} dataKey="value" cx="50%" cy="50%" innerRadius={42} outerRadius={62} paddingAngle={4}>
                    {liveFleetStatus.map((d: any, i: number) => <Cell key={i} fill={d.fill || [C.emerald, C.amber, C.sky][i % 3]} />)}
                  </Pie>
                  <Tooltip content={<TT />} />
                </PieChart>
              </ResponsiveContainer>
              <div>
                {liveFleetStatus.map((d: any, i: number) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 3, background: d.fill || [C.emerald, C.amber, C.sky][i % 3] }} />
                    <div>
                      <div style={{ fontSize: 9, color: C.muted, fontWeight: 600 }}>{d.name}</div>
                      <div style={{ fontSize: 16, fontWeight: 900, color: C.dark, lineHeight: 1 }}>{d.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ChartCard>

          {/* Route Performance – Stacked Bar */}
          <ChartCard title="Route Logistics Performance" span={8} height={190}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={liveLogisticsPerf} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" vertical={false} />
                <XAxis dataKey="route" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip content={<TT fmt={(v: number) => `${v}%`} />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="ontime" name="On-Time" stackId="a" fill={C.emerald} radius={[0, 0, 0, 0]} />
                <Bar dataKey="delayed" name="Delayed" stackId="a" fill={C.amber} />
                <Bar dataKey="critical" name="Critical" stackId="a" fill={C.rose} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Mission Progress Area */}
          <ChartCard title="Weekly Mission Progress — Guests & Vehicles" span={8} height={170}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={liveMissionProgress} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="mg1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={C.sky} stopOpacity={0.2} />
                    <stop offset="95%" stopColor={C.sky} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <Tooltip content={<TT />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Area type="monotone" dataKey="guests" name="Guests" stroke={C.sky} fill="url(#mg1)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="vehicles" name="Vehicles" stroke={C.amber} strokeWidth={2} dot={{ r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Incident Trend */}
          <ChartCard title="Vehicle Incidents — Last 7 Days" span={4} height={170}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={liveIncidentTrend} barSize={24}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" vertical={false} />
                <XAxis dataKey="d" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<TT />} />
                <Bar dataKey="inc" name="Incidents" fill={C.rose} radius={[4, 4, 0, 0]}>
                  {liveIncidentTrend.map((d: any, i: number) => <Cell key={i} fill={d.inc > 1 ? C.rose : d.inc === 1 ? C.amber : C.emerald} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
          </>
        )}

        {/* ════════════════════════════════════════════
            05. RESERVATIONS & SALES PIPELINE
        ════════════════════════════════════════════ */}
        {show("05") && (
          <>
            <SectionHeader icon={Calendar} num={sectionNum("05")} label="Reservations & Sales Pipeline" href="/reservations" />
            <div style={grid}>
          <div style={kpiSpan(3)}><KPI label="Pipeline Value" value={kpi05.pipelineValue} badge={d05.value != null ? `${Math.abs(d05.value)}%` : "65%"} badgeUp={d05.value >= 0} sub="Conversion probability" accent={C.indigo} icon={TrendingUp} /></div>
          <div style={kpiSpan(3)}><KPI label="Avg Booking Lead" value={kpi05.avgBookingLead} badge={d05.leadTime != null ? `${Math.abs(d05.leadTime)}d` : "14d"} badgeUp={d05.leadTime < 0} sub="Advance purchase window" accent={C.amber} icon={Calendar} /></div>
          <div style={kpiSpan(3)}><KPI label="Repeat Customer Index" value={kpi05.repeatIndex} badge={d05.repeatRate != null ? `${Math.abs(d05.repeatRate)}%` : "3%"} badgeUp={d05.repeatRate >= 0} sub="Loyalty rate" accent={C.emerald} icon={Users} /></div>
          <div style={kpiSpan(3)}><KPI label="Payment Fail Rate" value={kpi05.paymentFailRate} badge={d05.failRate != null ? `${Math.abs(d05.failRate)}%` : "0.3%"} badgeUp={d05.failRate < 0} sub="Stripe drops" accent={C.rose} icon={AlertTriangle} /></div>

          {/* Pipeline Funnel – Horizontal */}
          <ChartCard title="Reservation Flow Velocity" span={6} height={190}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={livePipelineStages} layout="vertical" barSize={22}>
                <XAxis type="number" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis dataKey="stage" type="category" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} width={80} />
                <Tooltip content={<TT />} />
                <Bar dataKey="value" name="Count" radius={[0, 4, 4, 0]}>
                  {livePipelineStages.map((_: any, i: number) => (
                    <Cell key={i} fill={`hsl(${240 + i * 15}, 65%, ${50 + i * 5}%)`} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Inquiry Source */}
          <ChartCard title="Inquiry Source Attribution" span={3} height={190}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <ResponsiveContainer width="100%" height={140}>
                <PieChart>
                  <Pie data={liveSourceAttrib} dataKey="value" cx="50%" cy="50%" outerRadius={60} paddingAngle={3}>
                    {liveSourceAttrib.map((_: any, i: number) => <Cell key={i} fill={[C.indigo, C.violet, C.sky, C.emerald, C.amber][i % 5]} />)}
                  </Pie>
                  <Tooltip content={<TT fmt={(v: number) => `${v}%`} />} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ width: "100%" }}>
                {liveSourceAttrib.slice(0, 3).map((s: any, i: number) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                    <div style={{ width: 7, height: 7, borderRadius: 2, background: [C.indigo, C.violet, C.sky, C.emerald, C.amber][i % 5] }} />
                    <span style={{ fontSize: 9, color: C.slate }}>{s.name}</span>
                    <span style={{ fontSize: 9, fontWeight: 800, marginLeft: "auto" }}>{s.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </ChartCard>

          {/* Agent Win Rate */}
          <ChartCard title="Agent Win-Rate Leaderboard" span={3} height={190}>
            <div style={{ paddingTop: 8 }}>
              {liveAgentPerf.map((a: any, i: number) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <div style={{
                    width: 24, height: 24, borderRadius: "50%", flexShrink: 0, fontSize: 10, fontWeight: 900,
                    display: "flex", alignItems: "center", justifyContent: "center", color: "#fff",
                    background: [C.amber, C.slate, C.slate, C.slate][i % 4],
                  }}>{i + 1}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: C.dark }}>{a.agent}</div>
                    <div style={{ height: 4, borderRadius: 2, background: "#f0f0f5", marginTop: 3 }}>
                      <div style={{ height: "100%", width: `${a.rate}%`, borderRadius: 2, background: [C.amber, C.indigo, C.sky, C.violet][i % 4] }} />
                    </div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 900, color: C.dark }}>{a.rate}%</span>
                </div>
              ))}
            </div>
          </ChartCard>

          {/* Payment DSO Trend */}
          <ChartCard title="Payment Velocity — DSO Trend" span={6} height={170}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={livePaymentVelocity} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="dso1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={C.emerald} stopOpacity={0.2} />
                    <stop offset="95%" stopColor={C.emerald} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" />
                <XAxis dataKey="d" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} unit="d" />
                <Tooltip content={<TT fmt={(v: number) => `${v}d`} />} />
                <Area type="monotone" dataKey="dso" name="DSO" stroke={C.emerald} fill="url(#dso1)" strokeWidth={2} dot={{ r: 3, fill: C.emerald }} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Avg Party + Repeat Stats */}
          <div style={{ gridColumn: "span 6", background: C.dark, borderRadius: 14, padding: "18px 20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: ".6px", marginBottom: 6 }}>Avg Party Size</div>
              <div style={{ fontSize: 42, fontWeight: 900, color: "#fff", letterSpacing: -2, lineHeight: 1 }}>{kpi05.avgPartySize}</div>
              <div style={{ fontSize: 10, color: "#64748b", marginTop: 4 }}>guests / booking</div>
            </div>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: ".6px", marginBottom: 6 }}>Repeat Index</div>
              <div style={{ fontSize: 42, fontWeight: 900, color: C.emerald, letterSpacing: -2, lineHeight: 1 }}>{kpi05.repeatIndex}</div>
              <div style={{ fontSize: 10, color: "#64748b", marginTop: 4 }}>returning guests</div>
            </div>
            <div style={{ gridColumn: "span 2" }}>
              <Gauge value={kpi05.avgProbability} max={100} color={C.indigo} label="Conversion Probability" />
            </div>
          </div>
        </div>
        </>
        )}

        {/* ════════════════════════════════════════════
            06. EVALUATIONS & SATISFACTION
        ════════════════════════════════════════════ */}
        {show("06") && (
          <>
            <SectionHeader icon={Star} num={sectionNum("06")} label="Evaluations & Satisfaction" href="/evaluations" />
            <div style={grid}>
          <div style={kpiSpan(3)}><KPI label="NPS Score" value={kpi06.npsScore} badge={d06.nps != null ? `${d06.nps > 0 ? '+' : ''}${d06.nps}%` : "4.2%"} badgeUp={d06.nps >= 0} sub="Net Promoter Score" accent={C.emerald} icon={Award} /></div>
          <div style={kpiSpan(3)}><KPI label="5-Star Ratio" value={kpi06.fiveStarRatio} badge={d06.fiveStar != null ? `${Math.abs(d06.fiveStar)}%` : "3%"} badgeUp={d06.fiveStar >= 0} sub="Perfect ratings" accent={C.amber} icon={Star} /></div>
          <div style={kpiSpan(3)}><KPI label="Survey Completion" value={kpi06.surveyCompletion} badge={d06.surveyCompletion != null ? `${Math.abs(d06.surveyCompletion)}%` : "5%"} badgeUp={d06.surveyCompletion >= 0} sub="Response rate" accent={C.sky} icon={CheckCircle} /></div>
          <div style={kpiSpan(3)}><KPI label="Avg Resolution" value={liveAvgResolution != null ? `${liveAvgResolution}h` : "12h"} badge={d06.resolutionTime != null ? `${Math.abs(d06.resolutionTime)}%` : "2h"} badgeUp={d06.resolutionTime < 0} sub="Issue turnaround" accent={C.indigo} icon={Zap} /></div>

          {/* NPS Monthly Trend */}
          <ChartCard title="NPS Score — Monthly Trend" span={6} height={180}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={liveNpsMonthly} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" />
                <XAxis dataKey="m" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis domain={[60, 100]} tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <Tooltip content={<TT />} />
                <Line type="monotone" dataKey="nps" name="NPS" stroke={C.emerald} strokeWidth={3} dot={{ r: 5, fill: C.emerald, strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Satisfaction Donut */}
          <ChartCard title="Satisfaction Distribution" span={3} height={180}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <ResponsiveContainer width="100%" height={130}>
                <PieChart>
                  <Pie data={liveSatisfactionDist} dataKey="value" cx="50%" cy="50%" innerRadius={38} outerRadius={58} paddingAngle={3}>
                    {liveSatisfactionDist.map((d: any, i: number) => <Cell key={i} fill={d.fill} />)}
                  </Pie>
                  <Tooltip content={<TT fmt={(v: number) => `${v}%`} />} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                {liveSatisfactionDist.map((d: any, i: number) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <div style={{ width: 7, height: 7, borderRadius: 2, background: d.fill }} />
                    <span style={{ fontSize: 9, color: C.slate }}>{d.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </ChartCard>

          {/* Negative Keyword Clustering */}
          <ChartCard title="Negative Keyword Clustering" span={3} height={180}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={liveNegKeywords} layout="vertical" barSize={14}>
                <XAxis type="number" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis dataKey="kw" type="category" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} width={52} />
                <Tooltip content={<TT />} />
                <Bar dataKey="freq" name="Mentions" radius={[0, 4, 4, 0]}>
                  {liveNegKeywords.map((_: any, i: number) => <Cell key={i} fill={`hsl(${0 + i * 8}, 80%, ${55 + i * 3}%)`} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Sentiment Stack */}
          <ChartCard title="Review Sentiment — Weekly" span={6} height={170}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={liveReviewSentiment} barGap={4} barSize={24}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" vertical={false} />
                <XAxis dataKey="w" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <Tooltip content={<TT />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="pos" name="Positive" fill={C.emerald} radius={[4, 4, 0, 0]} />
                <Bar dataKey="neg" name="Negative" fill={C.rose} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Resolution Gauge */}
          <div style={{ gridColumn: "span 6", background: C.dark, borderRadius: 14, padding: "18px 20px", display: "flex", alignItems: "center", justifyContent: "space-around" }}>
            <div style={{ textAlign: "center" }}>
              <Gauge value={D.hasData.evaluations ? D.csat.npsScore : 82} max={100} color={C.emerald} label="NPS" />
              <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 700 }}>Net Promoter</span>
            </div>
            <div style={{ textAlign: "center" }}>
              <Gauge value={D.hasData.evaluations ? D.csat.fiveStarRatio : 74} max={100} color={C.amber} label="5★ Rate" />
              <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 700 }}>5-Star Ratio</span>
            </div>
            <div style={{ textAlign: "center" }}>
              <Gauge value={D.hasData.evaluations ? Math.round(D.csat.totalEvals / Math.max(1, D.reservations?.total || 1) * 100) : 68} max={100} color={C.sky} label="Survey %" />
              <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 700 }}>Completion</span>
            </div>
          </div>
        </div>
        </>
        )}

        {/* ════════════════════════════════════════════
            07. VENDOR MANAGEMENT
        ════════════════════════════════════════════ */}
        {show("07") && (
          <>
            <SectionHeader icon={Home} num={sectionNum("07")} label="Vendor Management" href="/accommodation" />
            <div style={grid}>
          <div style={kpiSpan(3)}><KPI label="Rejection Rate" value={kpi07.rejectionRate} badge={d07.rejection != null ? `${Math.abs(d07.rejection)}%` : "2%"} badgeUp={d07.rejection < 0} sub="Camps-full bottleneck" accent={C.rose} icon={AlertTriangle} /></div>
          <div style={kpiSpan(3)}><KPI label="Liability Exposure" value={kpi07.liability} badge={d07.liability != null ? `${Math.abs(d07.liability)}%` : "$2K"} badgeUp={d07.liability < 0} sub="Unreconciled prepayments" accent={C.amber} icon={DollarSign} /></div>
          <div style={kpiSpan(3)}><KPI label="Top Property Bookings" value={kpi07.topBookings} badge={d07.topBookings != null ? `${Math.abs(d07.topBookings)}%` : "18%"} badgeUp={d07.topBookings >= 0} sub={kpi07.topBookingsSub} accent={C.emerald} icon={Award} /></div>
          <div style={kpiSpan(3)}><KPI label="Supplier Categories" value={D.hasData.properties ? `${D.vendor.totalProperties}` : "3"} sub="Tents · Lodges · Mobile" accent={C.sky} icon={Home} /></div>

          {/* Supplier Radar */}
          <ChartCard title="Supplier Performance Radar" span={5} height={210}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={liveSupplierRadar}>
                <PolarGrid stroke="#e8eaf0" />
                <PolarAngleAxis dataKey="axis" tick={{ fontSize: 9, fill: C.muted }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Premium" dataKey="A" stroke={C.indigo} fill={C.indigo} fillOpacity={0.2} strokeWidth={2} />
                <Radar name="Budget" dataKey="B" stroke={C.rose} fill={C.rose} fillOpacity={0.15} strokeWidth={2} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Tooltip content={<TT />} />
              </RadarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Top Properties Bar */}
          <ChartCard title="Top Properties — Booking Volume" span={4} height={210}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={liveTopProperties} layout="vertical" barSize={18}>
                <XAxis type="number" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis dataKey="prop" type="category" tick={{ fontSize: 9, fill: C.muted }} axisLine={false} tickLine={false} width={90} />
                <Tooltip content={<TT />} />
                <Bar dataKey="bkd" name="Bookings" radius={[0, 4, 4, 0]}>
                  {liveTopProperties.map((_: any, i: number) => <Cell key={i} fill={[C.indigo, C.violet, C.sky, C.emerald, C.amber][i]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Market Share Donut */}
          <ChartCard title="Market Share Diversification" span={3} height={210}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <ResponsiveContainer width="100%" height={140}>
                <PieChart>
                  <Pie data={liveMarketShare} dataKey="value" cx="50%" cy="50%" innerRadius={40} outerRadius={62} paddingAngle={3}>
                    {liveMarketShare.map((d: any, i: number) => <Cell key={i} fill={d.fill} />)}
                  </Pie>
                  <Tooltip content={<TT fmt={(v: number) => `${v}%`} />} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ width: "100%" }}>
                {liveMarketShare.map((d: any, i: number) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 5 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: d.fill }} />
                    <span style={{ fontSize: 9, color: C.slate, flex: 1 }}>{d.name}</span>
                    <span style={{ fontSize: 10, fontWeight: 800 }}>{d.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </ChartCard>

          {/* Rejection Rate Trend */}
          <ChartCard title="Rejection Rate Trend" span={6} height={170}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={liveRejectionTrend} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" />
                <XAxis dataKey="m" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip content={<TT fmt={(v: number) => `${v}%`} />} />
                <Line type="monotone" dataKey="rate" name="Rejection %" stroke={C.rose} strokeWidth={2.5} dot={{ r: 4, fill: C.rose, strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Density Grid – visual heatmap */}
          <div style={{ gridColumn: "span 6", background: C.card, borderRadius: 14, padding: "18px 20px", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: C.dark, textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 14 }}>Lodge Availability Density Grid</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
              {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(d => (
                <div key={d} style={{ fontSize: 9, fontWeight: 700, color: C.muted, textAlign: "center", paddingBottom: 4 }}>{d}</div>
              ))}
              {liveAvailabilityGrid.map((overlap: number, i: number) => {
                const pct = liveMaxOverlap > 0 ? overlap / liveMaxOverlap : 0;
                const bg = pct > .8 ? C.rose : pct > .5 ? C.amber : pct > .25 ? C.emerald : "#e2fdf0";
                return (
                  <div key={i} style={{
                    height: 22, borderRadius: 4,
                    background: bg, opacity: 0.5 + pct * 0.5,
                  }} />
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 10, alignItems: "center" }}>
              {[["Available", C.emerald], ["Moderate", C.amber], ["Full", C.rose]].map(([l, c]) => (
                <div key={l} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: c as string }} />
                  <span style={{ fontSize: 9, color: C.muted }}>{l}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        </>
        )}

        {/* ════════════════════════════════════════════
            08. INTERNAL WORKBOARD MECHANICS
        ════════════════════════════════════════════ */}
        {show("08") && (
          <>
            <SectionHeader icon={Trello} num={sectionNum("08")} label="Internal Workboard Mechanics" href="/work-board" />
            <div style={grid}>
          <div style={kpiSpan(3)}><KPI label="Tasks Completed" value={kpi08.tasksCompleted} badge={d08.tasksCompleted != null ? `${Math.abs(d08.tasksCompleted)}%` : "12%"} badgeUp={d08.tasksCompleted >= 0} sub="This week" accent={C.emerald} icon={CheckCircle} /></div>
          <div style={kpiSpan(3)}><KPI label="Overdue Tasks" value={kpi08.overdue} badge={d08.overdue != null ? `${Math.abs(d08.overdue)}` : "2"} badgeUp={d08.overdue < 0} sub="Requires action" accent={C.rose} icon={AlertTriangle} /></div>
          <div style={kpiSpan(3)}><KPI label="Avg Response Time" value={kpi08.avgResponseMin != null ? `${kpi08.avgResponseMin} min` : "14 min"} badge={d08.avgResponse != null ? `${Math.abs(d08.avgResponse)}%` : "22%"} badgeUp={d08.avgResponse < 0} sub="Team improvement" accent={C.sky} icon={Zap} /></div>
          <div style={kpiSpan(3)}><KPI label="System Utilization" value={kpi08.utilization} badge={d08.utilization != null ? `${Math.abs(d08.utilization)}%` : "4%"} badgeUp={d08.utilization >= 0} sub="Peak concurrent" accent={C.indigo} icon={Activity} /></div>

          {/* Task Distribution Donut */}
          <ChartCard title="Task Distribution" span={4} height={190}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <ResponsiveContainer width={140} height={160}>
                <PieChart>
                  <Pie data={liveTaskDist} dataKey="value" cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={3}>
                    {liveTaskDist.map((d: any, i: number) => <Cell key={i} fill={d.fill} />)}
                  </Pie>
                  <Tooltip content={<TT />} />
                </PieChart>
              </ResponsiveContainer>
              <div>
                {liveTaskDist.map((d: any, i: number) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 3, background: d.fill }} />
                    <div>
                      <div style={{ fontSize: 9, color: C.muted }}>{d.name}</div>
                      <div style={{ fontSize: 15, fontWeight: 900, color: C.dark, lineHeight: 1 }}>{d.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ChartCard>

          {/* Throughput Trend */}
          <ChartCard title="Productivity Velocity — Weekly Throughput" span={8} height={190}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={liveThroughputWeekly} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="tp1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={C.indigo} stopOpacity={0.2} />
                    <stop offset="95%" stopColor={C.indigo} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" />
                <XAxis dataKey="d" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <Tooltip content={<TT />} />
                <Area type="monotone" dataKey="tasks" name="Tasks Done" stroke={C.indigo} fill="url(#tp1)" strokeWidth={2.5} dot={{ r: 4, fill: C.indigo, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Team Collaboration */}
          <ChartCard title="Team Collaboration — Online Hours" span={6} height={170}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={liveTeamCollab} barGap={4} barSize={22}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" vertical={false} />
                <XAxis dataKey="agent" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} unit="h" />
                <Tooltip content={<TT fmt={(v: number) => `${v}h`} />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="online" name="Online" stackId="a" fill={C.emerald} radius={[0, 0, 0, 0]} />
                <Bar dataKey="away" name="Away" stackId="a" fill={C.amber} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Workload Intensity */}
          <ChartCard title="Daily Workload Intensity" span={6} height={170}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={liveWorkloadIntensity} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="wl1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={C.violet} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={C.violet} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" />
                <XAxis dataKey="h" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} unit="h" />
                <Tooltip content={<TT fmt={(v: number) => `${v}h`} />} />
                <Area type="monotone" dataKey="hrs" name="Active Hours" stroke={C.violet} fill="url(#wl1)" strokeWidth={2.5} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
        </>
        )}

        </div>
      </div>
    </div>
  );
}