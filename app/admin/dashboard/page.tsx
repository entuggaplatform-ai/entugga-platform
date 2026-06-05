"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { 
  Users, BarChart3, ChevronLeft, ChevronRight,
  CheckCircle2, Timer, Star, RotateCw,
  ExternalLink, FileText, Link as LinkIcon,
  Calendar as CalendarIcon, Clock, Search, AlertCircle,
  User, LayoutDashboard, Briefcase, Lock, Plus, Upload, Trash2, PlayCircle, PauseCircle
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { db, storage } from "@/utils/firebase";
import { collection, getDocs, doc, onSnapshot, setDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { format, isSameDay, subDays, addDays } from "date-fns";
import ActivityRow from "@/components/ActivityRow";
import WorkBoardAnalytics from "@/components/WorkBoardAnalytics";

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

// ─── Global Styles ─────────────────────────────────────────────────────────────
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800;1,9..40,400&family=DM+Mono:wght@400;500&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: ${T.font}; background: ${T.bg}; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .spin { animation: spin 1s linear infinite; }
  `}</style>
);

export default function AdminDashboard() {
  const { currentUser, userData, isAdmin, loading: authLoading } = useAuth();
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [activities, setActivities] = useState<any[]>([
    { id: "main-1", title: "", desc: "", seconds: 0, link: "", fileUrl: "", isMain: true, status: "pending" },
    { id: "main-2", title: "", desc: "", seconds: 0, link: "", fileUrl: "", isMain: true, status: "pending" },
    { id: "main-3", title: "", desc: "", seconds: 0, link: "", fileUrl: "", isMain: true, status: "pending" },
  ]);
  const [activeTab, setActiveTab] = useState<"board" | "analytics">("board");
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isLoadingBoard, setIsLoadingBoard] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date());

  const dateStr = format(selectedDate, "yyyy-MM-dd");

  // Fetch Team logic remains same...
  const fetchTeam = useCallback(async () => {
    if (!isAdmin) return;
    setIsLoadingUsers(true);
    setError(null);
    try {
      const usersSnap = await getDocs(collection(db, "users"));
      const userIds = usersSnap.docs.map(d => d.id);

      let completionCounts: Record<string, number> = {};
      try {
        // Firestore 'in' queries are limited to 10 values; chunk the UIDs
        const chunkSize = 10;
        const chunks: string[][] = [];
        for (let i = 0; i < userIds.length; i += chunkSize) {
          chunks.push(userIds.slice(i, i + chunkSize));
        }

        await Promise.all(chunks.map(async (chunk) => {
          const { query: fsQuery, where } = await import('firebase/firestore');
          const activitiesSnap = await getDocs(
            fsQuery(collection(db, "work_activities"), where("uid", "in", chunk))
          );
          activitiesSnap.docs.forEach(d => {
            const acts = d.data().activities || [];
            const uid = d.data().uid;
            if (uid) {
              const count = acts.filter((a: any) => a.status === 'completed' && a.isMain).length;
              completionCounts[uid] = (completionCounts[uid] || 0) + count;
            }
          });
        }));
      } catch (actErr) {
        console.warn("[AdminDashboard] Non-fatal error fetching completion counts:", actErr);
      }

      const list = usersSnap.docs.map(doc => {
        const data = doc.data();
        const displayLabel = data.name || data.displayName || data.email || "Unnamed User";
        return {
          id: doc.id,
          ...data,
          displayLabel,
          completedTasks: completionCounts[doc.id] || 0
        };
      });
      setEmployees(list);
    } catch (err: any) {
      console.error("[AdminDashboard] Failed to fetch team:", err);
      setError(err.message || "Missing or insufficient permissions.");
    }
    setIsLoadingUsers(false);
  }, [isAdmin]);

  useEffect(() => {
    if (authLoading || !currentUser || !isAdmin) return;
    fetchTeam();
  }, [authLoading, currentUser, isAdmin, fetchTeam]);

  // Sync Activities - FIXING LOADING HANG
  useEffect(() => {
    if (authLoading || !currentUser) return;
    const targetUid = selectedUser ? selectedUser.id : currentUser?.uid;
    if (!targetUid) {
      setIsLoadingBoard(false);
      return;
    }

    setIsLoadingBoard(true);
    const unsubscribe = onSnapshot(doc(db, "work_activities", `${targetUid}_${dateStr}`), 
      (snap) => {
        if (snap.exists()) {
          const data = snap.data().activities || [];
          const mains = data.filter((a: any) => a.isMain);
          const additionals = data.filter((a: any) => !a.isMain);
          if (mains.length !== 3) {
             const initialMains = [
               { id: "main-1", title: "", desc: "", seconds: 0, link: "", fileUrl: "", isMain: true, status: "pending" },
               { id: "main-2", title: "", desc: "", seconds: 0, link: "", fileUrl: "", isMain: true, status: "pending" },
               { id: "main-3", title: "", desc: "", seconds: 0, link: "", fileUrl: "", isMain: true, status: "pending" },
             ];
             mains.forEach((m:any, i:number) => { if(i<3) initialMains[i] = {...initialMains[i], ...m}; });
             setActivities([...initialMains, ...additionals]);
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
        setIsLoadingBoard(false);
      },
      (err: any) => {
        console.error("[AdminDashboard] Snapshot error:", err);
        setIsLoadingBoard(false);
        setError("Synchronization failed. Check permissions.");
      }
    );
    return () => unsubscribe();
  }, [selectedUser, dateStr, currentUser, authLoading]);

  const handleUpdate = async (id: string, updates: any) => {
    if (selectedUser) return; // Monitoring is read-only
    const updated = activities.map(a => a.id === id ? { ...a, ...updates } : a);
    setActivities(updated);
    if (!currentUser) return;
    await setDoc(doc(db, "work_activities", `${currentUser.uid}_${dateStr}`), {
      uid: currentUser.uid,
      userName: userData?.name || currentUser.email,
      date: dateStr,
      activities: updated,
      lastUpdated: new Date().toISOString()
    }, { merge: true });
  };

  const handleAddAdditional = async () => {
    if (selectedUser) return;
    const newAct = { id: `add-${Date.now()}`, title: "", desc: "", seconds: 0, link: "", fileUrl: "", isMain: false, status: "pending" };
    const updated = [...activities, newAct];
    setActivities(updated);
    if (!currentUser) return;
    await setDoc(doc(db, "work_activities", `${currentUser.uid}_${dateStr}`), { activities: updated }, { merge: true });
  };

  const handleRemove = async (id: string) => {
    if (selectedUser) return;
    const updated = activities.filter(a => a.id !== id);
    setActivities(updated);
    if (!currentUser) return;
    await setDoc(doc(db, "work_activities", `${currentUser.uid}_${dateStr}`), { activities: updated }, { merge: true });
  };

  // Access denied check AFTER all hooks
  if (!authLoading && !isAdmin) {
    return (
      <div style={{ background: T.bg, minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem", textAlign: "center" }}>
        <h1 style={{ color: T.text, fontWeight: 900 }}>Access Denied</h1>
        <p style={{ color: T.textMuted }}>You do not have administrative privileges.</p>
        <a href="/work-board" style={{ marginTop: "1rem", color: T.primary, fontWeight: 700 }}>Return to Board</a>
      </div>
    );
  }

  const filtered = employees.filter(e =>
    (e.displayLabel || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
    (e.email || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
    <GlobalStyles />
    <div style={{ background: T.bg, minHeight: "100vh", padding: "2rem 2.5rem", fontFamily: T.font }}>
      <div style={{ maxWidth: "1260px", margin: "0 auto" }}>
        
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2.25rem" }}>
          <div>
            <h1 style={{ fontSize: "2rem", fontWeight: 900, color: T.text, letterSpacing: "-0.05em", margin: 0 }}>Admin Oversight</h1>
            <p style={{ color: T.textMuted, marginTop: 4, fontSize: "0.95rem" }}>{selectedUser ? `Auditing: ${selectedUser.name}` : "Team-wide results & signal enforcement."}</p>
          </div>
          <div style={{ display: "flex", gap: "4px", background: T.surface, padding: "4px", borderRadius: "13px", boxShadow: T.shadow, border: `1px solid ${T.border}` }}>
            <TabBtn active={activeTab === "board"} onClick={() => setActiveTab("board")} label="The Board" icon={<Briefcase size={16}/>} />
            <TabBtn active={activeTab === "analytics"} onClick={() => setActiveTab("analytics")} label="Analytics" icon={<BarChart3 size={16}/>} />
          </div>
        </div>

        {activeTab === "board" ? (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: "2rem" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
               {/* --- MONITORING / EDITING AREA --- */}
               <div style={{ background: T.surface, padding: "2rem", borderRadius: T.radiusXl, boxShadow: T.shadowHigh, border: `1px solid ${T.border}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
                     <h2 style={{ fontSize: "1.1rem", fontWeight: 900, color: T.text }}>{selectedUser ? `${selectedUser.name}'s Log` : "My Admin Activity Log"}</h2>
                     <div style={{ display: "flex", alignItems: "center", gap: "10px", background: T.surfaceSub, padding: "6px 12px", borderRadius: "10px", border: `1px solid ${T.border}` }}>
                        <button onClick={() => setSelectedDate(subDays(selectedDate, 1))} style={{ border: "none", background: "none", cursor: "pointer", color: T.textMuted }}><ChevronLeft size={18}/></button>
                        <span style={{ fontWeight: 800, color: T.primary, fontSize: "0.85rem" }}>{format(selectedDate, "MMM d, yyyy")}</span>
                        <button onClick={() => setSelectedDate(addDays(selectedDate, 1))} disabled={isSameDay(selectedDate, new Date())} style={{ border: "none", background: "none", cursor: "pointer", opacity: isSameDay(selectedDate, new Date()) ? 0.3 : 1, color: T.textMuted }}><ChevronRight size={18}/></button>
                     </div>
                  </div>

                  {isLoadingBoard ? <div style={{ textAlign: 'center', padding: '3rem' }}><RotateCw className="spin" style={{ color: T.primary }} /></div> : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
                       {/* Signals */}
                       <section>
                          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "1rem" }}>
                             <div style={{ width: 30, height: 30, borderRadius: 9, background: `${T.amber}18`, color: T.amber, display: "flex", alignItems: "center", justifyContent: "center" }}><Star size={14} fill={T.amber} /></div>
                             <h3 style={{ fontSize: "0.92rem", fontWeight: 800, color: T.text }}>Mandatory Result Signals</h3>
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                             {activities.filter(a => a.isMain).map((act, i) => (
                               <ActivityRow key={act.id} act={act} idx={i+1} onUpdate={(u: any) => handleUpdate(act.id, u)} readOnly={!!selectedUser} userId={currentUser?.uid || ""} dateStr={dateStr} />
                             ))}
                          </div>
                       </section>
                       {/* Additional */}
                       <section>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                             <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                <div style={{ width: 30, height: 30, borderRadius: 9, background: `${T.teal}18`, color: T.teal, display: "flex", alignItems: "center", justifyContent: "center" }}><Briefcase size={14} /></div>
                                <h3 style={{ fontSize: "0.92rem", fontWeight: 800, color: T.text }}>Additional Contributions</h3>
                             </div>
                             {!selectedUser && <button onClick={handleAddAdditional} style={{ padding: "6px 14px", borderRadius: T.radiusSm, background: T.text, color: "#fff", border: "none", fontWeight: 700, fontSize: "0.75rem", cursor: "pointer" }}>+ Add Task</button>}
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                             {activities.filter(a => !a.isMain).map((act, i) => (
                               <ActivityRow key={act.id} act={act} idx={i+1} onUpdate={(u: any) => handleUpdate(act.id, u)} onRemove={() => handleRemove(act.id)} readOnly={!!selectedUser} userId={currentUser?.uid || ""} dateStr={dateStr} />
                             ))}
                             {activities.filter(a => !a.isMain).length === 0 && <div style={{ padding: "2.5rem", textAlign: "center", color: T.textFaint, fontSize: "0.85rem", background: T.surfaceSub, borderRadius: T.radius, border: `1px solid ${T.border}` }}>No additional tasks recorded.</div>}
                          </div>
                       </section>
                    </div>
                  )}
               </div>

               {/* --- TEAM GRID --- */}
               <section style={{ background: T.surface, padding: "2rem", borderRadius: T.radiusXl, boxShadow: T.shadow, border: `1px solid ${T.border}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                     <div>
                        <h2 style={{ fontSize: "1.1rem", fontWeight: 900, color: T.text }}>Team Oversight Directory</h2>
                        <p style={{ fontSize: "0.8rem", color: T.textMuted, marginTop: 2 }}>Select a team member to monitor their live work board.</p>
                     </div>
                     <div style={{ position: "relative" }}>
                        <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: T.textFaint }} />
                        <input placeholder="Search team..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ padding: "8px 10px 8px 32px", fontSize: "0.85rem", borderRadius: "10px", border: `1px solid ${T.border}`, width: "220px", background: T.surfaceSub, fontFamily: T.font }} />
                     </div>
                  </div>
                  {error && (
                    <div style={{ padding: "1rem", marginBottom: "1.5rem", borderRadius: "12px", background: "#fef2f2", color: "#b91c1c", fontSize: "0.85rem", border: "1px solid #fee2e2", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                       <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                         <AlertCircle size={16} /> {error}
                       </div>
                       <button onClick={fetchTeam} style={{ background: "#b91c1c", color: "#fff", border: "none", padding: "6px 12px", borderRadius: "8px", fontWeight: 700, cursor: "pointer", fontSize: "0.8rem" }}>Retry</button>
                    </div>
                  )}
                  {isLoadingUsers ? (
                    <div style={{ padding: "3rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "12px", color: T.textMuted }}>
                      <RotateCw size={24} className="spin" style={{ color: T.primary }} />
                      <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>Syncing project directory…</span>
                    </div>
                  ) : filtered.length === 0 ? (
                    <div style={{ padding: "3rem", textAlign: "center", color: T.textFaint, fontSize: "0.85rem", background: T.surfaceSub, borderRadius: T.radius, border: `1px solid ${T.border}` }}>No team members found.</div>
                  ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "15px" }}>
                     {filtered.map(emp => (
                       <button key={emp.id} onClick={() => setSelectedUser(emp)} style={{ padding: "14px", borderRadius: "16px", background: selectedUser?.id === emp.id ? `${T.primary}10` : T.surfaceSub, border: `1px solid ${selectedUser?.id === emp.id ? T.primary : T.border}`, display: "flex", alignItems: "center", gap: "14px", cursor: "pointer", transition: "all 0.2s cubic-bezier(0.16,1,0.3,1)", textAlign: "left", boxShadow: selectedUser?.id === emp.id ? T.shadow : "none", transform: selectedUser?.id === emp.id ? "scale(1.02)" : "none" }}>
                          <div style={{ width: 44, height: 44, borderRadius: "12px", background: selectedUser?.id === emp.id ? T.primary : T.text, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, flexShrink: 0, fontSize: "1.1rem" }}>{(emp.displayLabel || "?").charAt(0).toUpperCase()}</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: "0.95rem", fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: selectedUser?.id === emp.id ? T.primary : T.text }}>{emp.displayLabel}</div>
                            <div style={{ fontSize: "0.75rem", color: T.textMuted, fontWeight: 600 }}>{emp.role || 'Member'} • <span style={{ color: T.primary, fontWeight: 700 }}>{emp.completedTasks} tasks</span></div>
                          </div>
                       </button>
                     ))}
                  </div>
                  )}
                  {selectedUser && (
                    <button onClick={() => setSelectedUser(null)} style={{ marginTop: "1.5rem", width: "100%", padding: "12px", borderRadius: "12px", background: T.text, color: "#fff", border: "none", fontWeight: 800, cursor: "pointer", fontSize: "0.9rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                      <ChevronLeft size={18} /> Clear Audit · Return to My Board
                    </button>
                  )}
               </section>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
               <StatCard label="Signals Ready" value={`${activities.filter(a => a.isMain && a.status === 'completed').length}/3`} icon={<Star size={18} fill={T.amber}/>} color={T.amber} />
               <StatCard label="Task Volume" value={activities.length} icon={<Users size={18}/>} color={T.teal} />
               <StatCard label="Audit Time" value={`${(activities.reduce((s, a) => s + (a.seconds || 0), 0) / 3600).toFixed(1)}h`} icon={<Timer size={18}/>} color={T.primary} />
            </div>
          </div>
        ) : <WorkBoardAnalytics uid={selectedUser ? selectedUser.id : currentUser?.uid || ""} activities={activities} isAdmin={!selectedUser} employees={employees} />}
      </div>
    </div>
    </>
  );
}

function TabBtn({ active, onClick, label, icon }: any) {
  return (
    <button onClick={onClick} style={{ 
      display: "flex", alignItems: "center", gap: 7, 
      padding: "8px 18px", borderRadius: "10px", border: "none", 
      background: active ? T.surface : "transparent", 
      color: active ? T.primary : T.textMuted, 
      fontWeight: 600, fontSize: "0.84rem", 
      cursor: "pointer", 
      boxShadow: active ? T.shadow : "none",
      transition: "all 0.2s"
    }}>{icon}{label}</button>
  );
}

function StatCard({ label, value, icon, color }: any) {
  return (
    <div style={{ 
      background: T.surface, padding: "1.1rem 1.25rem", borderRadius: T.radius, 
      border: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: "0.85rem", 
      boxShadow: T.shadow 
    }}>
       <div style={{ 
         width: 40, height: 40, borderRadius: "12px", 
         background: `${color || T.primary}15`, 
         display: "flex", alignItems: "center", justifyContent: "center", 
         color: color || T.primary 
       }}>{icon}</div>
       <div>
         <div style={{ fontSize: "0.65rem", fontWeight: 800, textTransform: "uppercase", color: T.textFaint, letterSpacing: "0.05em", marginBottom: 2 }}>{label}</div>
         <div style={{ fontSize: "1.5rem", fontWeight: 900, color: T.text, lineHeight: 1 }}>{value}</div>
       </div>
    </div>
  );
}
