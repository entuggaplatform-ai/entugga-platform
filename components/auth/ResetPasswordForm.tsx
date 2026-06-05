"use client";
import React, { useState } from "react";
import { confirmPasswordReset } from "firebase/auth";
import { auth } from "@/utils/firebase";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

const ResetPasswordForm = () => {
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const oobCode = searchParams.get("oobCode");

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!oobCode) {
      setError("This password reset link is invalid or has already been used. Please request a new one from the Login page.");
      return;
    }
    
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setError("");
    setMsg("");
    setLoading(true);
    try {
      await confirmPasswordReset(auth, oobCode, newPassword);
      setMsg("Password has been reset successfully! Redirecting to login...");
      setTimeout(() => {
        router.push("/login");
      }, 2500);
    } catch (err: any) {
      setError(err.message || "Failed to reset password. The link may have expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-split-card">
        
        {/* Left Side: Transparent Panel */}
        <div className="auth-image-panel">
          {/* Transparent block for image bg */}
        </div>

        {/* Right Side: Form */}
        <div className="auth-form-panel">
          <div className="form-inner">
            <div className="back-link">
              <Link href="/login">&#8592; Back to Login</Link>
            </div>

            <div className="form-header">
              <h3>Create New Password</h3>
              <h1>Entugga Work Platform</h1>
              <p className="reset-desc">
                Please enter a secure new password for your account.
              </p>
            </div>

            {error && <div className="error-message">{error}</div>}
            {msg && <div className="success-message">{msg}</div>}

            <form onSubmit={handleReset} className="login-form">
              <div className="input-group">
                <input
                  type="password"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>

              <button type="submit" disabled={loading} className="submit-btn" style={{ marginTop: '1rem' }}>
                {loading ? "Saving..." : "Update Password"}
              </button>
            </form>

            <div className="form-footer">
              <div className="brand-logo">
                <Image src="/images/logo.png" alt="Entugga Logo" width={120} height={120} className="logo-img" />
                <span className="logo-text">Entugga Adventures</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        /* Keeping parity with LoginForm.tsx */
        .auth-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          background: url('/safari_auth_bg.png') no-repeat center center/cover;
          padding: 1rem;
        }

        .auth-split-card {
          display: flex;
          flex-direction: row;
          width: 100%;
          max-width: 900px; 
          min-height: 400px; 
          background: transparent; 
          border-radius: 12px; 
          overflow: hidden;
          box-shadow: 0 50px 100px rgba(0,0,0,0.6), 0 10px 30px rgba(0,0,0,0.4);
        }

        .auth-image-panel {
          flex: 0 0 50%; 
          position: relative;
          background: transparent;
        }

        .auth-form-panel {
          flex: 1;
          display: flex;
          flex-direction: column;
          background: #fdfaf6;
        }

        .form-inner {
          margin: auto;
          width: 100%;
          max-width: 440px; 
          padding: 1rem 2rem; 
          display: flex;
          flex-direction: column;
          align-items: center; 
        }

        .back-link {
          margin-bottom: 1rem; 
          align-self: flex-start; 
        }
        .back-link a {
          text-decoration: none;
          color: #111;
          font-size: 0.95rem;
          font-weight: 500;
          display: inline-flex;
          align-items: center;
          transition: opacity 0.2s;
        }
        .back-link a:hover {
          opacity: 0.6;
        }

        .form-header {
          margin-bottom: 1.5rem; 
          text-align: center; 
        }
        .form-header h3 {
          font-size: 1rem; 
          font-weight: 500;
          color: #111;
          margin: 0 0 0.3rem 0; 
          font-family: inherit;
        }
        .form-header h1 {
          font-size: 1.8rem; 
          font-weight: 400;
          color: #111;
          margin: 0 0 0.5rem 0;
          line-height: 1.1;
          font-family: inherit;
          white-space: nowrap;
          letter-spacing: -0.5px;
        }
        
        .reset-desc {
          font-size: 0.9rem;
          color: #666;
          margin: 0;
          line-height: 1.4;
          max-width: 300px;
          margin: 0 auto;
        }

        .error-message {
          background: #ffebe6;
          color: #ff4d4f;
          padding: 1rem 1.2rem;
          border-radius: 8px;
          margin-bottom: 1.5rem;
          font-size: 0.9rem;
          text-align: left;
          width: 100%;
        }
        
        .success-message {
          background: #e6f7eb;
          color: #2e8f52;
          padding: 1rem 1.2rem;
          border-radius: 8px;
          margin-bottom: 1.5rem;
          font-size: 0.9rem;
          text-align: left;
          width: 100%;
        }

        .login-form {
          width: 100%; 
          display: flex;
          flex-direction: column;
        }

        .input-group {
          margin-bottom: 0.8rem; 
        }

        .input-group input {
          width: 100%;
          padding: 0.9rem 1.2rem; 
          background: #000; 
          border: 1px solid transparent;
          border-radius: 50px; 
          font-size: 0.95rem; 
          color: #fff;
          font-family: inherit;
          outline: none;
          transition: all 0.3s ease;
        }
        
        .input-group input::placeholder {
          color: #aaa;
          font-family: inherit;
        }

        .input-group input:-webkit-autofill,
        .input-group input:-webkit-autofill:hover, 
        .input-group input:-webkit-autofill:focus, 
        .input-group input:-webkit-autofill:active {
          -webkit-box-shadow: 0 0 0 30px #000 inset !important;
          -webkit-text-fill-color: #fff !important;
          transition: background-color 5000s ease-in-out 0s;
        }

        .input-group input:focus {
          background: #111;
          border-color: #555;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }

        .submit-btn {
          width: 100%;
          padding: 0.9rem 1.2rem; 
          background: #000;
          color: #fff;
          border: none;
          border-radius: 50px; 
          font-size: 1rem;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.3s;
        }
        .submit-btn:hover {
          background: #333;
        }
        .submit-btn:disabled {
          background: #888;
          cursor: not-allowed;
        }

        .form-footer {
          margin-top: 1.5rem; 
          display: flex;
          align-items: center;
          gap: 1rem;
          text-align: left;
        }

        .brand-logo {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .logo-img {
          width: 140px; 
          height: auto;
          max-height: 60px; 
          object-fit: contain;
        }
        .logo-text {
          font-size: 0.85rem; 
          font-weight: 500;
          letter-spacing: -0.5px;
          color: #333;
        }

        @media (max-width: 1000px) {
          .auth-split-card {
            flex-direction: column;
            border-radius: 0;
            min-height: 100vh;
            max-width: 100%;
          }
          .auth-image-panel {
            display: none; 
          }
          .auth-form-panel {
            padding: 2rem;
            align-items: center;
          }
          .form-inner {
            padding: 0;
          }
          .form-header h1 {
            font-size: 2rem;
            white-space: normal;
          }
          .form-footer {
            flex-direction: column;
            align-items: flex-start;
            gap: 1rem;
            padding-top: 2rem;
          }
        }
      `}</style>
    </div>
  );
};

export default ResetPasswordForm;
