"use client";

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { auth } from '@/utils/firebase';
import { signOut } from 'firebase/auth';
import {
  LayoutDashboard,
  Map,
  Mail,
  CreditCard,
  Locate,
  FileCheck,
  Calendar,
  Hotel,
  Settings,
  ClipboardList,
  Users,
  LogOut
} from 'lucide-react';

const Sidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { userData, isAdmin } = useAuth();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const sections = [
    {
      title: 'General',
      items: [
        { name: 'Dashboard', path: '/', icon: LayoutDashboard },
        { name: 'Itineraries', path: '/itineraries', icon: Map },
        { name: 'Emails', path: '/emails', icon: Mail },
        { name: 'Costings', path: '/costings', icon: CreditCard },
        { name: 'Tracking', path: '/tracking', icon: Locate },
        { name: 'Evaluations', path: '/evaluations', icon: FileCheck },
        { name: 'Reservations', path: '/reservations', icon: Calendar },
      ]
    },
    {
      title: 'Tools',
      items: [
        { name: 'Work Board', path: isAdmin ? '/admin/dashboard' : '/work-board', icon: ClipboardList },
        ...(isAdmin ? [{ name: 'User Approval', path: '/admin/user-approval', icon: Users }] : []),
        { name: 'Accommodation', path: '/accommodation', icon: Hotel },
        { name: 'Profile Settings', path: '/profile', icon: Settings },
      ]
    }
  ];

  return (
    <aside className="sidebar-container">
      <div className="sidebar-panel">
        {/* Brand */}
        <div className="header-section">
          <div className="brand">
            <span className="brand-name">Entugga</span>
            <img src="/images/logo.png" alt="Entugga Logo" className="brand-logo" />
          </div>
        </div>

        {/* Navigation */}
        <nav className="nav-content">
          {sections.map((section) => (
            <div key={section.title} className="nav-group">
              <h3 className="group-title">{section.title}</h3>
              <ul className="nav-list">
                {section.items.map((item) => {
                  const isActive = pathname === item.path;
                  const Icon = item.icon;
                  return (
                    <li key={item.path} className="nav-item">
                      <div className={`nav-card${isActive ? ' active' : ''}`}>
                        <Link href={item.path} className="nav-link">
                          <Icon size={13} className="nav-icon" />
                          <span className="nav-text">{item.name}</span>
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Logout */}
        <div className="footer-section">
          <div className="nav-card logout-card">
            <button className="logout-btn" onClick={handleLogout}>
              <LogOut size={13} />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        /* ── Container ── */
        .sidebar-container {
          width: 260px;
          height: 100vh;
          padding: 1rem;
          position: fixed;
          left: 0;
          top: 0;
          z-index: 1000;
          background: #fdfaf3;
        }

        /* ── Black Panel ── */
        .sidebar-panel {
          height: 100%;
          background: #111;
          border-radius: 32px;
          display: flex;
          flex-direction: column;
          padding: 1rem 0.75rem;
          color: white;
          box-shadow: 0 10px 40px rgba(0,0,0,0.25);
          overflow: hidden;
        }

        /* ── Brand ── */
        .header-section {
          margin-bottom: 0.75rem;
          padding: 0 0.5rem;
        }
        .brand {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.5rem;
        }
        .brand-name {
          font-size: 1.75rem;
          font-weight: 950;
          letter-spacing: -1.2px;
          line-height: 1;
          color: #ffffff;
        }
        .brand-logo {
          width: 100px;
          height: 100px;
          object-fit: contain;
          filter: drop-shadow(0 4px 12px rgba(255,255,255,0.1));
        }

        /* ── Nav Content ── */
        .nav-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 1rem;
          overflow-y: auto;
          scrollbar-width: none;
        }
        .nav-content::-webkit-scrollbar {
          display: none;
        }

        /* ── Group ── */
        .nav-group {
          display: flex;
          flex-direction: column;
          width: 100%;
        }
        .group-title {
          font-size: 0.65rem;
          text-transform: uppercase;
          letter-spacing: 2px;
          color: rgba(255,255,255,0.3);
          margin-bottom: 0.4rem;
          text-align: center;
          font-weight: 800;
        }

        /* ── Nav List & Items ── */
        .nav-list {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 0.35rem; 
          width: 100%;
        }
        .nav-item {
          width: 100%;
        }

        /* ── Nav Card ── */
        .nav-card {
          width: 100%;
          background: transparent;
          border-radius: 14px;
          box-shadow: none;
          border: 1.5px solid transparent;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          overflow: hidden;
          display: flex;
        }
        
        .nav-card:hover {
          transform: translateY(-2px);
          box-shadow: none;
          background: rgba(255,255,255,0.08);
        }

        .nav-card.active {
          border-color: #ffffff;
          background: rgba(255,255,255,0.1);
          box-shadow: none;
        }

        /* FORCED GLOBAL STYLES FOR LINKS & TEXT */
        .nav-card :global(.nav-link) {
          display: flex !important;
          flex-direction: row !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 0.75rem !important;
          width: 100% !important;
          padding: 0.5rem 0.5rem !important;
          text-decoration: none !important;
          color: #ffffff !important;
        }

        .nav-card :global(.nav-text) {
          color: #ffffff !important;
          font-size: 0.7rem !important;
          font-weight: 750 !important;
          line-height: 1 !important;
          display: inline-block !important;
        }

        .nav-card :global(svg) {
          color: #ffffff !important;
          stroke-width: 2.5px !important;
          width: 13px !important;
          height: 13px !important;
          min-width: 13px !important;
        }

        /* ── Footer / Logout ── */
        .footer-section {
          margin-top: auto;
          padding-top: 0.75rem;
          display: flex;
          justify-content: center;
          width: 100%;
        }
        .logout-card:hover {
          background: rgba(255,80,80,0.12);
        }
        .logout-btn {
          display: flex;
          flex-direction: row;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          width: 100%;
          padding: 0.5rem 0.5rem;
          background: transparent;
          border: none;
          color: #ffffff;
          cursor: pointer;
          font-size: 0.7rem;
          font-weight: 750;
        }
        .logout-card:hover .logout-btn {
          color: #ff8080;
        }
        .logout-btn :global(svg) {
          color: currentColor !important;
        }
      `}</style>
    </aside>
  );
};

export default Sidebar;
