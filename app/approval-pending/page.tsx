"use client";
import React from "react";
import { useAuth } from "@/context/AuthContext";
import { auth } from "@/utils/firebase";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";

export default function ApprovalPendingPage() {
  const { userData, isApproved } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (isApproved) {
      router.push("/");
    }
  }, [isApproved, router]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <div className="approval-wrapper">
      <div className="approval-card">
        <div className="icon-container">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>

        <h1>Approval Pending</h1>

        <p className="message">
          Your account is pending approval from an administrator.
        </p>

        <p className="sub-message">
          You will be able to access the platform once your account has been approved.
          If you believe this is an error, please contact your administrator.
        </p>

        <div className="user-info">
          {userData?.email && <span className="user-email">{userData.email}</span>}
        </div>

        <button onClick={handleLogout} className="logout-btn">
          Sign Out
        </button>
      </div>

      <style jsx>{`
        .approval-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          background: url('/safari_auth_bg.png') no-repeat center center/cover;
          padding: 1rem;
        }

        .approval-card {
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border-radius: 24px;
          padding: 3rem 2.5rem;
          max-width: 480px;
          width: 100%;
          text-align: center;
          box-shadow: 0 50px 100px rgba(0,0,0,0.6), 0 10px 30px rgba(0,0,0,0.4);
          border: 1px solid rgba(255,255,255,0.2);
        }

        .icon-container {
          width: 80px;
          height: 80px;
          background: #fef3c7;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 1.5rem;
          color: #d97706;
        }

        h1 {
          font-size: 1.75rem;
          font-weight: 900;
          color: #111;
          margin: 0 0 1rem;
          letter-spacing: -0.5px;
        }

        .message {
          font-size: 1.05rem;
          color: #333;
          margin: 0 0 0.75rem;
          line-height: 1.5;
          font-weight: 600;
        }

        .sub-message {
          font-size: 0.9rem;
          color: #666;
          margin: 0 0 1.5rem;
          line-height: 1.5;
        }

        .user-info {
          margin-bottom: 1.5rem;
          padding: 0.75rem 1rem;
          background: #f5f5f5;
          border-radius: 12px;
        }

        .user-email {
          font-size: 0.85rem;
          color: #555;
          font-weight: 600;
        }

        .logout-btn {
          width: 100%;
          padding: 0.9rem 1.2rem;
          background: #111;
          color: #fff;
          border: none;
          border-radius: 50px;
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.3s;
        }

        .logout-btn:hover {
          background: #333;
        }
      `}</style>
    </div>
  );
}
