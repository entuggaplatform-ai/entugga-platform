import { Suspense } from "react";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div style={{
        height: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: '#fdfaf6',
        color: '#111',
        fontWeight: 600,
        fontFamily: "'DM Sans', 'Inter', sans-serif"
      }}>
        Establishing secure connection...
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}
