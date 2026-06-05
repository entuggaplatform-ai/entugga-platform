"use client";
import React, { useState } from "react";
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth, db } from "@/utils/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

const LoginForm = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push("/");
    } catch (err: any) {
      setError(err.message || "Failed to log in");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    console.log("👉 Google sign-in button clicked");
    setError("");
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      console.log("ℹ️ Instantiated GoogleAuthProvider:", provider);
      console.log("ℹ️ Current Auth instance:", auth);
      console.log("⚡ Calling signInWithPopup...");
      const result = await signInWithPopup(auth, provider);
      console.log("✅ Sign-in successful. Result user:", result.user);
      const user = result.user;

      // Ensure user profile exists in Firestore
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        console.log("ℹ️ Firestore profile not found. Creating new user profile doc...");
        await setDoc(userRef, {
          name: user.displayName || "Google User",
          email: user.email,
          role: "user",
          approvalStatus: "pending",
          createdAt: new Date().toISOString()
        });
      }

      console.log("🚀 Redirecting to dashboard...");
      router.push("/");
    } catch (err: any) {
      console.error("❌ Google Login Error:", err);
      setError(err.message || "Failed to log in with Google");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-split-card">
        
        {/* Left Side: Transparent Panel */}
        <div className="auth-image-panel">
          {/* Truly transparent to show the breathtaking safari background */}
        </div>

        {/* Right Side: Form */}
        <div className="auth-form-panel">
          <div className="form-inner">
            <div className="back-link">
              <Link href="/">&#8592; Back</Link>
            </div>

            <div className="form-header">
              <h3>Login</h3>
              <h1>Entugga Work Platform</h1>
            </div>

            {error && <div className="error-message">{error}</div>}

            <form onSubmit={handleLogin} className="login-form">
              <div className="input-group">
                <input
                  type="email"
                  placeholder="Enter email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="input-group">
                <input
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              
              <div className="forgot-password-link">
                <Link href="/forgot-password">Forgot password?</Link>
              </div>

              <div className="toggle-link">
                Don't have an account? <Link href="/signup">Sign up</Link>
              </div>

              <button type="submit" disabled={loading} className="submit-btn" style={{ marginTop: '1rem' }}>
                {loading ? "Logging in..." : "Login"}
              </button>

              <div className="divider"><span>or</span></div>

              <button type="button" onClick={handleGoogleLogin} disabled={loading} className="google-btn">
                <svg className="google-icon" viewBox="0 0 24 24" width="20" height="20">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.9h6.69c-.29 1.5-.1.14-.1.1.1 1.5-.95 2.77-2.23 3.63v3.02h3.6c2.1-1.93 3.3-4.77 3.3-8.08z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.6-3.02c-1-.67-2.28-1.07-4.33-1.07-3.34 0-6.17-2.25-7.18-5.28H1.15v3.12C3.13 20.01 7.27 24 12 24z"/>
                  <path fill="#FBBC05" d="M4.82 11.73c-.26-.78-.4-1.6-.4-2.45s.14-1.67.4-2.45V3.71H1.15C.42 5.17 0 6.8 0 8.52c0 1.72.42 3.35 1.15 4.81l3.67-3.12c-.26-.78-.4-1.6-.4-2.45z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.27 0 3.13 3.99 1.15 8.52l3.67 3.12C5.83 8.61 8.66 4.75 12 4.75z"/>
                </svg>
                <span>Sign in with Google</span>
              </button>
            </form>

            {/* Footer Logo Area */}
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
        .auth-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          background: url('/safari_auth_bg.png') no-repeat center center/cover;
          padding: 1rem; /* Reduced outer padding */
        }

        .auth-split-card {
          display: flex;
          flex-direction: row;
          width: 100%;
          max-width: 900px; 
          min-height: 400px; /* Reduced minimum height */
          background: transparent; 
          border-radius: 12px; 
          overflow: hidden;
          box-shadow: 0 50px 100px rgba(0,0,0,0.6), 0 10px 30px rgba(0,0,0,0.4);
        }

        /* --- Left Side --- */
        .auth-image-panel {
          flex: 0 0 50%; 
          position: relative;
          background: transparent; /* Fully see-through */
        }

        /* --- Right Side --- */
        .auth-form-panel {
          flex: 1;
          display: flex;
          flex-direction: column;
          background: #fdfaf6; /* Warm off-white from reference */
        }

        /* The inner wrapper that perfectly centers the auth block inside the right panel */
        .form-inner {
          margin: auto;
          width: 100%;
          max-width: 440px; 
          padding: 1rem 2rem; /* Reduced top/bottom padding */
          display: flex;
          flex-direction: column;
          align-items: center; 
        }

        .back-link {
          margin-bottom: 1rem; /* Reduced margin */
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
          margin-bottom: 1.5rem; /* Reduced margin */
          text-align: center; 
        }
        .form-header h3 {
          font-size: 1rem; /* Slightly smaller */
          font-weight: 500;
          color: #111;
          margin: 0 0 0.3rem 0; /* Reduced margin */
          font-family: inherit;
        }
        .form-header h1 {
          font-size: 1.8rem; /* Scaled down further */
          font-weight: 400;
          color: #111;
          margin: 0;
          line-height: 1.1;
          font-family: inherit;
          white-space: nowrap;
          letter-spacing: -0.5px;
        }

        .error-message {
          background: #ffebe6;
          color: #ff4d4f;
          padding: 1rem 1.2rem;
          border-radius: 8px;
          margin-bottom: 1.5rem;
          font-size: 0.9rem;
          text-align: left;
        }

        .login-form {
          width: 100%; /* Spans the full 500px of .form-inner */
          display: flex;
          flex-direction: column;
        }

        .input-group {
          margin-bottom: 0.8rem; /* Reduced from 1.2rem */
        }

        .input-group input {
          width: 100%;
          padding: 0.9rem 1.2rem; /* Reduced from 1.1rem 1.4rem */
          background: #000; 
          border: 1px solid transparent;
          border-radius: 50px; 
          font-size: 0.95rem; /* Reduced slightly */
          color: #fff;
          font-family: inherit;
          outline: none;
          transition: all 0.3s ease;
        }
        
        .input-group input::placeholder {
          color: #aaa;
          font-family: inherit;
        }

        /* Fix for browser autofill overriding background color */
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

        .toggle-link {
          margin-top: 0.5rem; /* Reduced from 1rem */
          font-size: 0.85rem; /* Reduced slightly */
          color: #666;
          text-align: center; 
        }

        .toggle-link a {
          color: #4b3cfb; /* Indigo/Purple text color from reference */
          text-decoration: none;
          font-weight: 500;
        }

        .toggle-link a:hover {
          text-decoration: underline;
        }

        .forgot-password-link {
          text-align: right;
          width: 100%;
          margin-top: -0.4rem;
          margin-bottom: 0.8rem;
          padding-right: 0.5rem; /* Optical alignment with the rounded input */
        }
        .forgot-password-link a {
          font-size: 0.82rem;
          color: #000;
          text-decoration: none;
          font-weight: 700;
          transition: color 0.2s;
        }
        .forgot-password-link a:hover {
          color: #4b3cfb;
          text-decoration: underline;
        }

        .submit-btn {
          width: 100%;
          padding: 0.9rem 1.2rem; /* Reduced from 1.1rem 1.4rem */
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

        /* --- Footer --- */
        .form-footer {
          margin-top: 1.5rem; /* Substantially reduced from 3rem */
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
          width: 140px; /* Slightly reduced so it doesn't take up too much vertical flow area */
          height: auto;
          max-height: 60px; /* Constrained further */
          object-fit: contain;
        }
        .logo-text {
          font-size: 0.85rem; /* Relatively small */
          font-weight: 500;
          letter-spacing: -0.5px;
          color: #333;
        }

        .brand-tagline {
          margin: 0;
          font-size: 0.8rem;
          line-height: 1.3;
          color: #555;
          border-left: 1px solid #ccc;
          padding-left: 1.5rem;
        }

        .divider {
          display: flex;
          align-items: center;
          text-align: center;
          margin: 1rem 0;
          color: #888;
          font-size: 0.85rem;
        }

        .divider::before,
        .divider::after {
          content: '';
          flex: 1;
          border-bottom: 1px solid #eee;
        }

        .divider:not(:empty)::before {
          margin-right: .5em;
        }

        .divider:not(:empty)::after {
          margin-left: .5em;
        }

        .google-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.8rem;
          width: 100%;
          padding: 0.9rem 1.2rem;
          background: #ffffff;
          color: #333333;
          border: 1px solid #dddddd;
          border-radius: 50px;
          font-size: 1rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .google-btn:hover {
          background: #f7f7f7;
          border-color: #cccccc;
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }

        .google-btn:disabled {
          background: #eaeaea;
          border-color: #dddddd;
          color: #999999;
          cursor: not-allowed;
        }

        .google-icon {
          flex-shrink: 0;
        }

        /* Responsive Breakpoint */
        @media (max-width: 1000px) {
          .auth-split-card {
            flex-direction: column;
            border-radius: 0;
            min-height: 100vh;
            max-width: 100%;
          }
          .auth-image-panel {
            display: none; /* Hide background wrapper on mobile to focus on form */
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
          .brand-tagline {
            border-left: none;
            padding-left: 0;
          }
        }
      `}</style>
    </div>
  );
};

export default LoginForm;
