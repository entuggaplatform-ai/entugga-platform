"use client";

import Sidebar from './Sidebar';
import Header from './Header';
import { usePathname } from 'next/navigation';

const Layout = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const isAuthPage = pathname === '/login' || pathname === '/signup' || pathname === '/forgot-password' || pathname === '/reset-password' || pathname === '/approval-pending';

  if (isAuthPage) {
    return <main>{children}</main>;
  }

  return (
    <div className="admin-layout">
      <Sidebar />
      <div className="main-wrapper">
        <Header />
        <main className="content">
          {children}
        </main>
      </div>

      <style jsx global>{`
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }
        body {
          font-family: var(--font-inter), 'Inter', sans-serif;
          background: #fdfaf3; /* Match globals.css */
          color: #1a1c1e;
        }
        h1, h2, h3, h4, .serif-title {
          font-family: var(--font-playfair), 'Playfair Display', serif;
        }
        .admin-layout {
          display: flex;
          min-height: 100vh;
          background: #fdfaf3;
        }
        .main-wrapper {
          flex: 1;
          margin-left: 280px; /* Adjusted for wider sidebar panel */
          display: flex;
          flex-direction: column;
          min-height: 100vh;
          padding-right: 2rem;
        }
        .content {
          margin: 0 auto;
          width: 100%;
          max-width: 1300px;
          padding: 2rem 0;
          flex: 1;
        }
        h1, h2, h3 {
          color: #1a1c1e;
          margin-bottom: 1.5rem;
          font-weight: 800;
        }
        .card {
          background: #fff;
          border-radius: 24px;
          padding: 2rem;
          box-shadow: 0 10px 40px rgba(0,0,0,0.08);
          border: 1px solid rgba(0,0,0,0.04);
        }
        table {
          border-collapse: collapse;
          margin-top: 1rem;
        }
        th {
          text-align: left;
          padding: 1rem;
          background: #f1f3f5;
          font-weight: 600;
          font-size: 0.85rem;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #666;
        }
        td {
          padding: 1rem;
          border-bottom: 1px solid #eee;
          font-size: 0.95rem;
        }
        tr:hover td {
          background: #fdfdfd;
        }
        .tag {
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
        }
        .tag-paid { background: #e6fffa; color: #088178; }
        .tag-unpaid { background: #fff5f5; color: #c53030; }
        .tag-pending { background: #fffaf0; color: #9b6e23; }
      `}</style>
    </div>
  );
};

export default Layout;
