"use client";
import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

const PUBLIC_AUTH_PATHS = ["/login", "/signup", "/forgot-password", "/reset-password"];
const APPROVAL_PENDING_PATH = "/approval-pending";

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { currentUser, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = React.useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auth guard: redirect unauthenticated users to signup
  useEffect(() => {
    if (mounted && !loading && !currentUser) {
      if (!PUBLIC_AUTH_PATHS.includes(pathname)) {
        router.push("/signup");
      }
    }
  }, [currentUser, loading, pathname, router, mounted]);

  if (!mounted || loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <p>Loading app...</p>
      </div>
    );
  }

  // If there's no user and we are NOT on an auth page, render nothing (as the redirect is happening)
  if (!currentUser && !PUBLIC_AUTH_PATHS.includes(pathname)) {
    return null;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
