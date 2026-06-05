import type { Metadata } from "next";
import React from "react";
import Layout from "@/components/Layout";
import { AuthProvider } from "@/context/AuthContext";
import { NotificationProvider } from "@/context/NotificationContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import ApprovalGuard from "@/components/auth/ApprovalGuard";
import ToastContainer from "@/components/ToastContainer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Entugga Adventures | Tourism Automation Platform",
  description: "Internal operations platform for Entugga Adventures Safari Company",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <NotificationProvider>
            <ProtectedRoute>
              <ApprovalGuard>
                <Layout>{children}</Layout>
              </ApprovalGuard>
            </ProtectedRoute>
            <ToastContainer />
          </NotificationProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
