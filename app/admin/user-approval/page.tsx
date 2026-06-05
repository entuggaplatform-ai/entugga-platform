"use client";
import React, { useState, useEffect, useCallback } from "react";
import {
  CheckCircle2, XCircle, Clock, Search, RotateCw,
  AlertCircle, Shield, Users, ChevronLeft, UserCheck, UserX
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/utils/firebase";
import { collection, getDocs, doc, setDoc } from "firebase/firestore";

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
  radius: "16px",
  radiusSm: "10px",
  radiusXl: "24px",
  font: "'DM Sans', 'Inter', sans-serif",
};

const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800;1,9..40,400&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: ${T.font}; background: ${T.bg}; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .spin { animation: spin 1s linear infinite; }
  `}</style>
);

export default function UserApprovalPage() {
  const { isAdmin, loading: authLoading } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const usersSnap = await getDocs(collection(db, "users"));
      const list = usersSnap.docs.map(d => ({
        id: d.id,
        ...d.data(),
        displayLabel: d.data().name || d.data().displayName || d.data().email || "Unnamed User"
      }));
      setUsers(list);
    } catch (err: any) {
      console.error("[UserApproval] Failed to fetch users:", err);
      setError(err.message || "Failed to load users.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (authLoading || !isAdmin) return;
    fetchUsers();
  }, [authLoading, isAdmin, fetchUsers]);

  const handleApprovalAction = async (uid: string, newStatus: string) => {
    setUpdatingId(uid);
    try {
      await setDoc(doc(db, "users", uid), { approvalStatus: newStatus }, { merge: true });
      setUsers(prev => prev.map(u => u.id === uid ? { ...u, approvalStatus: newStatus } : u));
    } catch (err: any) {
      console.error("[UserApproval] Update failed:", err);
      setError(err.message || "Failed to update user status.");
    }
    setUpdatingId(null);
  };

  if (!authLoading && !isAdmin) {
    return (
      <div style={{ background: T.bg, minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem", textAlign: "center" }}>
        <Shield size={48} style={{ color: T.danger, marginBottom: "1rem" }} />
        <h1 style={{ color: T.text, fontWeight: 900 }}>Access Denied</h1>
        <p style={{ color: T.textMuted }}>You do not have administrative privileges.</p>
        <a href="/" style={{ marginTop: "1rem", color: T.primary, fontWeight: 700 }}>Return to Dashboard</a>
      </div>
    );
  }

  const filtered = users.filter(u =>
    (u.displayLabel || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.email || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (status: string | undefined | null) => {
    if (!status || status === "approved") {
      return { label: "Approved", color: T.success, bg: "#ecfdf5", icon: <CheckCircle2 size={14} /> };
    }
    if (status === "pending") {
      return { label: "Pending", color: T.amber, bg: "#fffbeb", icon: <Clock size={14} /> };
    }
    if (status === "revoked") {
      return { label: "Revoked", color: T.danger, bg: "#fef2f2", icon: <XCircle size={14} /> };
    }
    return { label: "Approved", color: T.success, bg: "#ecfdf5", icon: <CheckCircle2 size={14} /> };
  };

  const getActionButton = (user: any) => {
    const status = user.approvalStatus;
    const isUpdating = updatingId === user.id;

    if (!status || status === "approved") {
      return (
        <button
          onClick={() => handleApprovalAction(user.id, "revoked")}
          disabled={isUpdating}
          style={{ ...btnBase, background: "#fef2f2", color: T.danger, borderColor: "#fecaca" }}
        >
          {isUpdating ? <RotateCw size={14} className="spin" /> : <UserX size={14} />}
          Revoke
        </button>
      );
    }
    if (status === "pending" || status === "revoked") {
      return (
        <button
          onClick={() => handleApprovalAction(user.id, "approved")}
          disabled={isUpdating}
          style={{ ...btnBase, background: "#ecfdf5", color: T.success, borderColor: "#a7f3d0" }}
        >
          {isUpdating ? <RotateCw size={14} className="spin" /> : <UserCheck size={14} />}
          Approve
        </button>
      );
    }
    return null;
  };

  const btnBase: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", gap: "6px",
    padding: "6px 14px", borderRadius: "10px", border: "1px solid",
    fontWeight: 700, fontSize: "0.78rem", cursor: "pointer",
    transition: "all 0.2s", fontFamily: T.font,
  };

  const pendingCount = users.filter(u => u.approvalStatus === "pending").length;
  const revokedCount = users.filter(u => u.approvalStatus === "revoked").length;

  return (
    <>
      <GlobalStyles />
      <div style={{ background: T.bg, minHeight: "100vh", padding: "2rem 2.5rem", fontFamily: T.font }}>
        <div style={{ maxWidth: "1260px", margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2.25rem" }}>
            <div>
              <h1 style={{ fontSize: "2rem", fontWeight: 900, color: T.text, letterSpacing: "-0.05em", margin: 0 }}>User Approval</h1>
              <p style={{ color: T.textMuted, marginTop: 4, fontSize: "0.95rem" }}>
                Manage user access to the platform.
              </p>
            </div>
            <div style={{ display: "flex", gap: "12px" }}>
              <StatBadge label="Pending" value={pendingCount} color={T.amber} />
              <StatBadge label="Revoked" value={revokedCount} color={T.danger} />
              <StatBadge label="Total" value={users.length} color={T.primary} />
            </div>
          </div>

          {error && (
            <div style={{ padding: "1rem", marginBottom: "1.5rem", borderRadius: "12px", background: "#fef2f2", color: "#b91c1c", fontSize: "0.85rem", border: "1px solid #fee2e2", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <AlertCircle size={16} /> {error}
              </div>
              <button onClick={fetchUsers} style={{ background: "#b91c1c", color: "#fff", border: "none", padding: "6px 12px", borderRadius: "8px", fontWeight: 700, cursor: "pointer", fontSize: "0.8rem" }}>Retry</button>
            </div>
          )}

          <div style={{ background: T.surface, borderRadius: T.radiusXl, boxShadow: T.shadow, border: `1px solid ${T.border}`, overflow: "hidden" }}>
            <div style={{ padding: "1.5rem 1.5rem 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ position: "relative" }}>
                <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: T.textFaint }} />
                <input
                  placeholder="Search users..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ padding: "8px 10px 8px 32px", fontSize: "0.85rem", borderRadius: "10px", border: `1px solid ${T.border}`, width: "260px", background: T.surfaceSub, fontFamily: T.font, outline: "none" }}
                />
              </div>
              <button onClick={fetchUsers} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "10px", border: `1px solid ${T.border}`, background: T.surfaceSub, fontWeight: 600, fontSize: "0.8rem", cursor: "pointer", color: T.textMuted, fontFamily: T.font }}>
                <RotateCw size={14} /> Refresh
              </button>
            </div>

            {loading ? (
              <div style={{ padding: "4rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "12px", color: T.textMuted }}>
                <RotateCw size={24} className="spin" style={{ color: T.primary }} />
                <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>Loading users...</span>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "1rem" }}>
                  <thead>
                    <tr>
                      <Th>User</Th>
                      <Th>Email</Th>
                      <Th>Role</Th>
                      <Th>Status</Th>
                      <Th style={{ textAlign: "center" }}>Action</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ padding: "3rem", textAlign: "center", color: T.textFaint, fontSize: "0.85rem" }}>
                          {searchQuery ? "No users match your search." : "No users found."}
                        </td>
                      </tr>
                    ) : (
                      filtered.map(user => {
                        const badge = getStatusBadge(user.approvalStatus);
                        return (
                          <tr key={user.id} style={{ borderBottom: `1px solid ${T.border}`, transition: "background 0.15s" }}>
                            <td style={{ padding: "0.85rem 1.5rem" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                <div style={{ width: 36, height: 36, borderRadius: "10px", background: T.text, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "0.9rem", flexShrink: 0 }}>
                                  {(user.displayLabel || "?").charAt(0).toUpperCase()}
                                </div>
                                <span style={{ fontWeight: 700, color: T.text, fontSize: "0.9rem" }}>{user.displayLabel}</span>
                              </div>
                            </td>
                            <td style={{ padding: "0.85rem 1.5rem", color: T.textMuted, fontSize: "0.85rem" }}>{user.email || "—"}</td>
                            <td style={{ padding: "0.85rem 1.5rem" }}>
                              <span style={{ padding: "3px 10px", borderRadius: "8px", fontSize: "0.75rem", fontWeight: 700, background: user.role === "admin" ? "#eef2ff" : T.surfaceSub, color: user.role === "admin" ? T.primary : T.textMuted }}>
                                {user.role || "user"}
                              </span>
                            </td>
                            <td style={{ padding: "0.85rem 1.5rem" }}>
                              <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "3px 10px", borderRadius: "8px", fontSize: "0.75rem", fontWeight: 700, background: badge.bg, color: badge.color }}>
                                {badge.icon}
                                {badge.label}
                              </span>
                            </td>
                            <td style={{ padding: "0.85rem 1.5rem", textAlign: "center" }}>
                              {user.role === "admin" ? (
                                <span style={{ fontSize: "0.75rem", color: T.textFaint, fontWeight: 600 }}>—</span>
                              ) : (
                                getActionButton(user)
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function Th({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <th style={{
      padding: "0.85rem 1.5rem", textAlign: "left", fontSize: "0.7rem",
      fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em",
      color: T.textFaint, borderBottom: `1px solid ${T.borderMid}`,
      ...style
    }}>
      {children}
    </th>
  );
}

function StatBadge({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", padding: "0.5rem 1.2rem", borderRadius: "12px", background: T.surface, border: `1px solid ${T.border}` }}>
      <span style={{ fontSize: "1.25rem", fontWeight: 900, color }}>{value}</span>
      <span style={{ fontSize: "0.65rem", fontWeight: 800, color: T.textFaint, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</span>
    </div>
  );
}
