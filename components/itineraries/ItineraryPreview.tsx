"use client";

import React, { useState, useEffect, useMemo } from 'react';

import {
  Search,
  Calendar,
  Users,
  Eye,
  Copy,
  Filter,
  ArrowRight,
  TrendingUp,
  MapPin,
  Star,
  Map,
  Clock,
  Pencil
} from 'lucide-react';
import { itineraryDB } from '@/utils/db';
import CachedImage from '@/components/common/CachedImage';

interface StoredItinerary {
  id: string;
  name: string;
  code: string;
  client: string;
  date: string;
  guests: number;
  days: number;
  status: 'Published' | 'Draft' | 'Archived';
  category: 'Migration' | 'Coastal' | 'Gorilla';
  image: string;
  price: string;
  rating: number;
  location: string;
}

const mockStoredItineraries: StoredItinerary[] = [
  {
    id: '1',
    name: 'Serengeti Migration Special',
    code: 'MIG-2023-08A',
    client: 'The Johnson Family',
    date: 'Aug 14, 2024',
    guests: 4,
    days: 10,
    status: 'Published',
    category: 'Migration',
    image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800&q=80',
    price: '4,999',
    rating: 4.9,
    location: 'Serengeti, Tanzania'
  },
  {
    id: '2',
    name: 'Uganda Gorilla Trekking',
    code: 'GOR-2024-02B',
    client: 'Alice & Bob',
    date: 'Feb 10, 2024',
    guests: 2,
    days: 5,
    status: 'Published',
    category: 'Gorilla',
    image: 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=800&q=80',
    price: '3,200',
    rating: 4.8,
    location: 'Bwindi, Uganda'
  },
  {
    id: '3',
    name: 'Zanzibar Coastal Escape',
    code: 'COA-2023-12C',
    client: 'Honeymoon Package',
    date: 'Dec 05, 2023',
    guests: 2,
    days: 7,
    status: 'Archived',
    category: 'Coastal',
    image: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&q=80',
    price: '4,250',
    rating: 4.7,
    location: 'Stone Town, Zanzibar'
  },
  {
    id: '4',
    name: 'Masai Mara Safari Adventure',
    code: 'MAR-2024-05D',
    client: 'Adventure Group',
    date: 'May 12, 2024',
    guests: 6,
    days: 8,
    status: 'Published',
    category: 'Migration',
    image: 'https://images.unsplash.com/photo-1534067783941-51c9c23ecefd?w=800&q=80',
    price: '5,500',
    rating: 4.9,
    location: 'Masai Mara, Kenya'
  }
];

interface PreviewProps {
  onExplore?: (id: string) => void;
  onEdit?: (itinerary: any) => void;
}

export default function ItineraryPreview({ onExplore, onEdit }: PreviewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [storedItineraries, setStoredItineraries] = useState<StoredItinerary[]>([]);
  
  // Advanced Filter States
  const [filterRecency, setFilterRecency] = useState('All');
  const [filterPayment, setFilterPayment] = useState('All');
  const [filterDuration, setFilterDuration] = useState('All');
  const [filterPrice, setFilterPrice] = useState('All');
  const [showAdvanced, setShowAdvanced] = useState(false);

  React.useEffect(() => {
    const loadData = async () => {
      try {
        const all = await itineraryDB.getAll();
        if (all.length > 0) {
          setStoredItineraries(all);
        } else {
          setStoredItineraries(mockStoredItineraries);
        }
      } catch (e) {
        console.error('Failed to load itineraries from DB:', e);
        setStoredItineraries(mockStoredItineraries);
      }
    };
    loadData();
  }, []);

  const filtered = useMemo(() => {
    let result = [...storedItineraries];

    // Search term
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(it =>
        (it.name?.toLowerCase() || '').includes(q) ||
        (it.code?.toLowerCase() || '').includes(q) ||
        (it.client?.toLowerCase() || '').includes(q)
      );
    }

    // Recency Filter
    const now = new Date();
    if (filterRecency !== 'All') {
      result = result.filter(it => {
        const d = new Date(it.date);
        if (isNaN(d.getTime())) return true; // Fallback for invalid dates
        const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 3600 * 24));
        if (filterRecency === 'Today') return diffDays <= 1;
        if (filterRecency === 'Week') return diffDays <= 7;
        if (filterRecency === 'Month') return diffDays <= 30;
        if (filterRecency === 'Year') return diffDays <= 365;
        return true;
      });
    }

    // Payment Filter (Status)
    if (filterPayment !== 'All') {
      result = result.filter(it => it.status === filterPayment);
    }

    // Duration Filter
    if (filterDuration !== 'All') {
      result = result.filter(it => {
        const d = it.days;
        if (filterDuration === 'Short') return d <= 3;
        if (filterDuration === 'Medium') return d >= 4 && d <= 7;
        if (filterDuration === 'Long') return d >= 8 && d <= 14;
        if (filterDuration === 'Extended') return d >= 15;
        return true;
      });
    }

    // Price Filter
    if (filterPrice !== 'All') {
      result = result.filter(it => {
        const p = parseFloat(it.price.replace(/,/g, ''));
        if (filterPrice === 'Budget') return p < 2000;
        if (filterPrice === 'Mid') return p >= 2000 && p <= 5000;
        if (filterPrice === 'Luxury') return p > 5000;
        return true;
      });
    }

    // Default Sorting: Most Recent First
    return result.sort((a, b) => {
      const dateA = new Date(a.date).getTime() || 0;
      const dateB = new Date(b.date).getTime() || 0;
      return dateB - dateA;
    });
  }, [storedItineraries, searchTerm, filterRecency, filterPayment, filterDuration, filterPrice]);

  const handleEdit = async (itinerary: StoredItinerary) => {
    if (!onEdit) return;
    try {
      const fullData = await itineraryDB.get(itinerary.id);
      if (fullData) {
        onEdit(fullData);
      } else {
        onEdit(itinerary); 
      }
    } catch (err) {
      console.error('Error fetching itinerary for edit:', err);
    }
  };

  return (
    <div className="preview-container">
      <div className="preview-toolbar-refined glass-panel">
        <div className="search-box-refined">
          <Search size={18} className="srch-icon" />
          <input
            type="text"
            placeholder="Search trip, code, or client..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="filters-row">
          <div className="filter-item">
            <span className="filter-label">Recency</span>
            <select className="filter-select" value={filterRecency} onChange={e => setFilterRecency(e.target.value)}>
              <option value="All">All Time</option>
              <option value="Today">Last 24h</option>
              <option value="Week">This Week</option>
              <option value="Month">This Month</option>
              <option value="Year">This Year</option>
            </select>
          </div>

          <button 
            className={`btn-advanced-toggle ${showAdvanced ? 'active' : ''}`}
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            <Filter size={16} /> More Filters
          </button>
        </div>

        {showAdvanced && (
          <div className="advanced-filters-panel">
            <div className="filter-item">
              <span className="filter-label">Payment</span>
              <select className="filter-select" value={filterPayment} onChange={e => setFilterPayment(e.target.value)}>
                <option value="All">All Status</option>
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
            <div className="filter-item">
              <span className="filter-label">Duration</span>
              <select className="filter-select" value={filterDuration} onChange={e => setFilterDuration(e.target.value)}>
                <option value="All">Any Duration</option>
                <option value="Short">1-3 Days</option>
                <option value="Medium">4-7 Days</option>
                <option value="Long">8-14 Days</option>
                <option value="Extended">15+ Days</option>
              </select>
            </div>
            <div className="filter-item">
              <span className="filter-label">Budget</span>
              <select className="filter-select" value={filterPrice} onChange={e => setFilterPrice(e.target.value)}>
                <option value="All">Any Price</option>
                <option value="Budget">{'<'} $2,000</option>
                <option value="Mid">$2k - $5k</option>
                <option value="Luxury">{'>'} $5,000</option>
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="itinerary-grid">
        {filtered.map((itinerary: StoredItinerary, idx: number) => (
          <div key={`${itinerary.id}-${idx}`} className="itinerary-card">
            {/* Background Image */}
            <div className="card-bg">
              <CachedImage 
                src={itinerary.image || 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800&fit=crop&q=80'} 
                alt={itinerary.name || 'Itinerary'} 
                onLoadError={(src) => { console.warn('Preview image load error:', src); }} 
              />
              <div className="card-overlay" />
            </div>

            {/* Price Badge */}
            <div className="price-badge">
              starts at ${itinerary.price}
            </div>

            {/* Premium Info Bar (Inspired by reference) */}
            <div className="card-info-bar">
              <div className="bar-left">
                <h3 className="bar-title">{itinerary.name || 'Untitled Itinerary'}</h3>
                <p className="bar-meta">{itinerary.code || 'NO-CODE'} · {itinerary.date || 'TBD'} · {itinerary.days || 0} days</p>
              </div>
              <div className="bar-right">
                <button className="btn-explore" onClick={() => onExplore?.(itinerary.id)}>
                  <Search size={14} /> Explore
                </button>
              </div>
            </div>

            {/* Secondary Hover Actions (Floating above bar) */}
            <div className="floating-actions">
              <button className="btn-circle-alt" title="View Detail" onClick={() => onExplore?.(itinerary.id)}>
                <Eye size={16} />
              </button>
              <button className="btn-circle-alt btn-edit-float" title="Edit Itinerary" onClick={() => handleEdit(itinerary)}>
                <Pencil size={16} />
              </button>
              <span className={`status-tag tag-${(itinerary.status || 'Draft').toLowerCase()}`}>{itinerary.status || 'Draft'}</span>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="empty-state">
            <Map size={48} className="empty-icon" />
            <p>No itineraries found matching your search.</p>
          </div>
        )}
      </div>

      <style jsx global>{`
        .preview-container {
          display: flex;
          flex-direction: column;
          gap: 2rem;
        }

        .glass-panel {
          background: rgba(255, 255, 255, 0.82);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.4);
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
        }

        .preview-toolbar-refined {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
          padding: 1.5rem;
          border-radius: 20px;
          background: #fff;
          border: 1px solid #f0f0f0;
          box-shadow: 0 4px 20px rgba(0,0,0,0.03);
        }

        .search-box-refined {
          display: flex;
          align-items: center;
          gap: 1rem;
          background: #f8f9fa;
          padding: 0.8rem 1.25rem;
          border-radius: 14px;
          border: 1px solid #eee;
          transition: all 0.2s;
        }
        .search-box-refined:focus-within {
          background: #fff;
          border-color: #000;
          box-shadow: 0 4px 12px rgba(0,0,0,0.05);
        }
        .search-box-refined input {
          border: none;
          background: transparent;
          outline: none;
          font-size: 0.95rem;
          width: 100%;
          color: #1a1c1e;
          font-weight: 500;
        }
        .srch-icon { color: #999; }

        .filters-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 1rem;
        }

        .filter-item {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .filter-label {
          font-size: 0.65rem;
          font-weight: 700;
          color: #999;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .filter-select {
          padding: 0.5rem 0.75rem;
          border-radius: 10px;
          border: 1px solid #eee;
          background: #fff;
          font-size: 0.85rem;
          font-weight: 600;
          color: #1a1c1e;
          outline: none;
          cursor: pointer;
        }
        .filter-select:hover { border-color: #ddd; }

        .btn-advanced-toggle {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 0.6rem 1.25rem;
          border-radius: 12px;
          background: #f8f9fa;
          border: 1px solid #eee;
          font-size: 0.85rem;
          font-weight: 700;
          color: #1a1c1e;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-advanced-toggle:hover { background: #fff; border-color: #000; }
        .btn-advanced-toggle.active { background: #000; color: #fff; border-color: #000; }

        .advanced-filters-panel {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1.5rem;
          padding-top: 1.25rem;
          border-top: 1px solid #f0f0f0;
          animation: slideDown 0.3s ease-out;
        }

        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .itinerary-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 1.5rem;
        }

        /* ── Travel Card Design ── */
        .itinerary-card {
          position: relative;
          height: 380px;
          border-radius: 24px;
          overflow: hidden;
          background: #222;
          box-shadow: 0 8px 30px rgba(0,0,0,0.15);
          transition: transform 0.3s ease, box-shadow 0.3s ease;
          cursor: pointer;
          border: 1px solid rgba(255,255,255,0.1);
        }

        .itinerary-card:hover {
          transform: translateY(-8px);
          box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        }

        .card-bg {
          position: absolute;
          inset: 0;
          z-index: 0;
        }

        .card-bg img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s ease;
        }

        .itinerary-card:hover .card-bg img {
          transform: scale(1.1);
        }

        .card-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            to bottom,
            rgba(0, 0, 0, 0) 0%,
            rgba(0, 0, 0, 0) 55%, /* Start gradient higher */
            rgba(0, 0, 0, 0.4) 65%,
            rgba(0, 0, 0, 0.95) 100%
          );
        }

        /* Price Badge */
        .price-badge {
          position: absolute;
          top: 1.25rem;
          right: 1.25rem;
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          padding: 0.4rem 0.8rem;
          border-radius: 20px;
          font-size: 0.72rem;
          font-weight: 700;
          color: #1a1c1e;
          z-index: 10;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
          border: 1px solid rgba(255,255,255,0.5);
        }

        /* Info Bar Design (Floating Bar at Bottom) */
        .card-info-bar {
          position: absolute;
          bottom: 1rem;
          left: 1rem;
          right: 1rem;
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border-radius: 16px;
          padding: 0.75rem 1rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          z-index: 10;
          box-shadow: 0 4px 20px rgba(0,0,0,0.15);
          border: 1px solid rgba(255,255,255,0.8);
          animation: slideUp 0.3s ease-out;
        }

        @keyframes slideUp {
          from { transform: translateY(10px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }

        .bar-left { flex: 1; overflow: hidden; margin-right: 0.75rem; }
        .bar-title { 
          font-size: 0.95rem; 
          font-weight: 700; 
          color: #1a1c1e; 
          margin: 0; 
          white-space: nowrap; 
          overflow: hidden; 
          text-overflow: ellipsis; 
        }
        .bar-meta { font-size: 0.7rem; color: #666; margin: 2px 0 0; }

        .btn-explore {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #1a1c1e;
          color: #fff;
          border: none;
          padding: 0.5rem 1rem;
          border-radius: 10px;
          font-size: 0.78rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-explore:hover { background: #333; transform: scale(1.04); }

        /* Floating Secondary Actions */
        .floating-actions {
          position: absolute;
          bottom: 4.8rem;
          left: 1rem;
          right: 1rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          opacity: 0;
          visibility: hidden;
          transition: all 0.3s ease;
          z-index: 5;
        }
        .itinerary-card:hover .floating-actions {
          opacity: 1;
          visibility: visible;
          transform: translateY(-5px);
        }

        .btn-circle-alt {
          width: 28px; /* Slightly smaller */
          height: 28px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.9); /* Solid white glass */
          backdrop-filter: blur(8px);
          border: 1px solid rgba(255, 255, 255, 0.5);
          color: #1a1c1e; /* Dark icon */
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 4px 10px rgba(0,0,0,0.1);
        }
        .btn-circle-alt:hover { 
          background: #ffffff;
          transform: scale(1.1);
        }
        
        .btn-edit-float {
          background: #0018FF !important; /* Premium blue for edit */
          color: white !important;
          border-color: rgba(255, 255, 255, 0.3) !important;
        }

        .btn-edit-float:hover {
          background: #000c7a !important;
          transform: scale(1.15) rotate(5deg) !important;
        }

        .status-tag {
          font-size: 0.62rem;
          font-weight: 700;
          padding: 3px 10px;
          border-radius: 20px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-left: auto;
          background: rgba(255, 255, 255, 0.9); /* Glass badge style */
          color: #1a1c1e;
          backdrop-filter: blur(8px);
          border: 1px solid rgba(255, 255, 255, 0.5);
          box-shadow: 0 4px 10px rgba(0,0,0,0.1);
          display: flex;
          align-items: center;
          gap: 6px;
        }

        /* Status colors via dots */
        .status-tag::before {
          content: '';
          width: 6px;
          height: 6px;
          border-radius: 50%;
        }
        .tag-published::before { background: #000; }
        .tag-draft::before { background: #4b5563; }
        .tag-archived::before { background: #9ca3af; }

        .action-btns {
          display: flex;
          gap: 0.5rem;
        }

        .btn-circle {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: rgba(255,255,255,0.2);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          border: 1px solid rgba(255,255,255,0.3);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-circle:hover {
          background: rgba(255,255,255,0.4);
          transform: scale(1.05);
        }

        .btn-open-trip {
          display: flex;
          align-items: center;
          gap: 4px;
          background: #000;
          color: white;
          border: none;
          padding: 0.4rem 0.8rem;
          border-radius: 16px;
          font-size: 0.7rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        }

        .btn-open-trip:hover {
          filter: brightness(1.1);
          transform: scale(1.05);
        }

        .empty-state {
          grid-column: 1 / -1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 4rem;
          color: #999;
          gap: 1rem;
          text-align: center;
        }

        .empty-icon { color: #eee; }

        @media (max-width: 600px) {
          .preview-toolbar {
            flex-direction: column;
            align-items: stretch;
          }
          .itinerary-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
