"use client";

import { useState } from 'react';
import {
  Plus,
  History,
} from 'lucide-react';
import ItineraryBuilder from '@/components/itineraries/ItineraryBuilder';
import ItineraryPreview from '@/components/itineraries/ItineraryPreview';
import ItineraryDetail from '@/components/itineraries/ItineraryDetail';
import { useEffect } from 'react';

export default function ItinerariesPage() {
  const [activeTab, setActiveTab] = useState<'builder' | 'preview'>('builder');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editingData, setEditingData] = useState<any>(null);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    if (id) {
      setDetailId(id);
    }
  }, []);

  // When exploring a stored itinerary, show the detail view
  function handleExplore(id: string) {
    setDetailId(id);
  }

  function handleBackFromDetail() {
    setDetailId(null);
    setActiveTab('preview');
  }

  // Handle Edit from Preview
  function handleEdit(itinerary: any) {
    setEditingData(itinerary);
    setActiveTab('builder');
  }

  function handleTabChange(tab: 'builder' | 'preview') {
    if (tab === 'builder' && activeTab !== 'builder') {
      // If clicking builder while in preview, start fresh unless we just came from an edit
    }
    if (tab === 'preview') {
      setEditingData(null); // Reset when going back to list
    }
    setActiveTab(tab);
  }

  // If detailId is set, show the detail screen instead of the normal tabs
  if (detailId) {
    return <ItineraryDetail itineraryId={detailId} onBack={handleBackFromDetail} />;
  }

  return (
    <div className="itineraries-container">
      <div className="itinerary-page-header">
        <div className="header-title">
          <h1>Safari Itineraries</h1>
          <p>Create and manage day-to-day safari operations</p>
        </div>

        <div className="tab-switcher">
          <button
            className={`tab-btn ${activeTab === 'builder' ? 'active' : ''}`}
            onClick={() => handleTabChange('builder')}
          >
            <Plus size={18} />
            {editingData ? 'Edit Itinerary' : 'Itinerary Builder'}
          </button>
          <button
            className={`tab-btn ${activeTab === 'preview' ? 'active' : ''}`}
            onClick={() => handleTabChange('preview')}
          >
            <History size={18} />
            Stored Itineraries
          </button>
        </div>
      </div>

      <div className="content-area">
        {activeTab === 'builder'
          ? <ItineraryBuilder initialData={editingData} />
          : <ItineraryPreview onExplore={handleExplore} onEdit={handleEdit} />
        }
      </div>

      <style jsx>{`
        .itineraries-container {
          display: flex;
          flex-direction: column;
          gap: 2rem;
          min-height: calc(100vh - 150px);
        }

        .itinerary-page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding-bottom: 1rem;
          border-bottom: 1px solid #eee;
        }

        .header-title h1 {
          font-size: 1.75rem;
          margin: 0;
          color: #1a1c1e;
        }

        .header-title p {
          font-size: 0.9rem;
          color: #666;
          margin: 0.25rem 0 0 0;
        }

        .tab-switcher {
          display: flex;
          background: #f1f3f5;
          padding: 4px;
          border-radius: 12px;
          gap: 4px;
        }

        .tab-btn {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.6rem 1.25rem;
          border-radius: 8px;
          border: none;
          background: transparent;
          color: #666;
          font-weight: 600;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .tab-btn:hover {
          color: #1a1c1e;
        }

        .tab-btn.active {
          background: #fff;
          color: #1a1c1e;
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }

        .content-area {
          flex: 1;
        }

        @media (max-width: 1024px) {
          .itinerary-page-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 1.5rem;
          }
          .tab-switcher {
            width: 100%;
          }
          .tab-btn {
            flex: 1;
            justify-content: center;
          }
        }
      `}</style>
    </div>
  );
}
