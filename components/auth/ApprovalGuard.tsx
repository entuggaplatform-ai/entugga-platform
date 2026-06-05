"use client";
import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

const APPROVAL_PENDING_PATH = "/approval-pending";

const ApprovalGuard = ({ children }: { children: React.ReactNode }) => {
  const { currentUser, isAdmin, isApproved, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = React.useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !loading && currentUser) {
      if (!isAdmin && !isApproved && pathname !== APPROVAL_PENDING_PATH) {
        router.push(APPROVAL_PENDING_PATH);
      }
      if (isApproved && pathname === APPROVAL_PENDING_PATH) {
        router.push("/");
      }
    }
  }, [currentUser, isAdmin, isApproved, loading, pathname, router, mounted]);

  if (!mounted || loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <p>Loading app...</p>
      </div>
    );
  }

  return <>{children}</>;
};

export default ApprovalGuard;
