"use client";
import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { auth } from '@/utils/firebase';
import { signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const Header = () => {
  const { currentUser, userData } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/login');
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const navTabs = [
    { name: 'Itineraries', path: '/itineraries' },
    { name: 'Emails', path: '/emails' },
    { name: 'Reservations', path: '/reservations' },
    { name: 'Work Board', path: '/work-board' },
    { name: 'Costings', path: '/costings' },
  ];

  return (
    <header className="header">
      <nav className="header-nav" style={{ 
        display: 'flex', 
        gap: '1rem', 
        background: '#111', 
        padding: '0.4rem', 
        borderRadius: '20px',
        boxShadow: '0 8px 25px rgba(0,0,0,0.15)',
        border: '1px solid rgba(255,255,255,0.05)',
        margin: '0 auto' /* Centered */
      }}>
        {navTabs.map((tab) => {
          const isActive = pathname === tab.path;
          return (
            <Link 
              key={tab.path} 
              href={tab.path} 
              className={`nav-tab ${isActive ? 'active' : ''}`}
              style={{ 
                color: isActive ? '#111' : '#fff', 
                backgroundColor: isActive ? '#fff' : 'transparent',
                opacity: isActive ? 1 : 0.7,
                padding: '0.5rem 1.1rem',
                borderRadius: '15px',
                transition: 'all 0.2s',
                fontWeight: 700,
                fontSize: '0.8rem',
                textDecoration: 'none',
                whiteSpace: 'nowrap'
              }}
            >
              {tab.name}
            </Link>
          );
        })}
      </nav>

      <style jsx>{`
        .header {
          height: 60px; /* Reduced height */
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0;
          margin-bottom: 2rem;
          background: transparent;
        }
      `}</style>
    </header>
  );
};

export default Header;
