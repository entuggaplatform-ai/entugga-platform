"use client";

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { format, parse, isValid } from 'date-fns';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';
import CachedImage from '@/components/common/CachedImage';

import {
  GripVertical,
  Plus,
  Save,
  Search,
  X,
  Trash2,
  Send,
  Undo2,
  Redo2,
  ListFilter,
  Tag,
  User,
  Calendar,
  Pencil,
  ImageIcon,
  ChevronDown,
  Check,
  Users,
  CreditCard,
  Upload,
  History,
  Loader2,
  MapPin,
} from 'lucide-react';
import { TravelIconPicker, DestinationTagInput } from './TravelIconLibrary';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  DragStartEvent,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { itineraryDB, userDB, propertyDB } from '@/utils/db';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '@/utils/firebase';

// ─── Types ────────────────────────────────────────────────────────────────────

interface StoredItinerary {
  id: string;
  name: string;
  code: string;
  client: string;
  date: string;
  guests: number;
  days: number;
  status: 'Draft' | 'Sent to Client' | 'Accepted (Booked)' | 'Rejected' | 'Abandoned';
  category: string;
  image: string;
  price: string;
  rating: number;
  location: string;
  revisionCount?: number;
  deliveredAt?: string;
  fullData?: any;
}

interface ItineraryDay {
  id: string;
  dayNumber: number;
  date: string;
  destination: string;
  lat?: number;
  lon?: number;
  destinationTags: string[];
  destinationIcons: string[];
  activities: Array<{ id: string; time: string; title: string; notes: string; tags: string[] }>;
  activityImage: string;
  accommodationId: number | null;
  accommodationName: string;
  mealPlan: 'FB' | 'HB' | 'BB';
  status: 'Paid' | 'Deposit' | 'Unpaid';
  description: string;
}

interface CostItem {
  id: string;
  label: string;
  value: number;
}

const safeDate = (dateStr: string | undefined | null) => {
  if (!dateStr) return null;
  // Try parsing with format first
  const parsed = parse(dateStr, 'MMM dd, yyyy', new Date());
  if (isValid(parsed)) return parsed;
  // Fallback to native
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? null : d;
};

const LIBRARY_CATEGORIES = [
  'Lodges', 'Drives', 'Transfers', 'Walking', 'Boat', 'Birding', 'Photography',
  'Honeymoon', 'Gorilla', 'Chimp', 'HotAir', 'Sundowner', 'Village', 'Conservation',
  'Luxury', 'Camping', 'Beach', 'Wellness', 'Interaction', 'Fishing', 'Hiking',
  'Travel', 'Adventure', 'Family', 'Cultural'
] as const;

type Category = typeof LIBRARY_CATEGORIES[number];

interface LibraryItem {
  id: string;
  title: string;
  desc: string;
  image: string;
  destination: string;
  mealPlan: 'FB' | 'HB' | 'BB';
  category: Category;
  tags: string[];
}

// ─── Mock library (previous itineraries) ─────────────────────────────────────

const INITIAL_LIBRARY: LibraryItem[] = [
  { id: 'lib-1', category: 'Cultural', title: 'Maasai Village Visit', desc: 'Cultural interaction with local Maasai community.', image: 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=200&h=200&fit=crop', destination: 'Masai Mara', mealPlan: 'HB', tags: ['cultural', 'village', 'experience'] },
  { id: 'lib-2', category: 'Sundowner', title: 'Sundowner Cocktails', desc: 'Evening drinks with a view of the savanna.', image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=200&h=200&fit=crop', destination: 'Serengeti', mealPlan: 'FB', tags: ['sunset', 'leisure', 'drinks'] },
  { id: 'lib-3', category: 'Adventure', title: 'Ngorongoro Crater', desc: 'Full day game drive in the crater floor.', image: 'https://images.unsplash.com/photo-1534067783941-51c9c23ecefd?w=200&h=200&fit=crop', destination: 'Ngorongoro', mealPlan: 'FB', tags: ['wildlife', 'crater', 'safari'] },
  { id: 'lib-4', category: 'Boat', title: 'Murchison Falls Boat Trip', desc: 'Breathtaking boat cruise to the base of the falls.', image: 'https://images.unsplash.com/photo-1493246507139-91e8bef99c02?w=200&h=200&fit=crop', destination: 'Murchison Falls', mealPlan: 'FB', tags: ['boat', 'nature', 'adventure'] },
  { id: 'lib-5', category: 'Lodges', title: 'Hemingways Check-in', desc: 'Luxury check-in at Hemingways Nairobi.', image: 'https://images.unsplash.com/photo-1530521954074-e64f6810b32d?w=200&h=200&fit=crop', destination: 'Nairobi', mealPlan: 'BB', tags: ['luxury', 'check-in'] },
  { id: 'lib-6', category: 'Birding', title: 'Lake Nakuru Birding', desc: 'Spot flamingos and rare bird species.', image: 'https://images.unsplash.com/photo-1447069387593-a5de0862481e?w=200&h=200&fit=crop', destination: 'Lake Nakuru', mealPlan: 'FB', tags: ['birding', 'flamingos', 'nature'] },
  { id: 'lib-7', category: 'Gorilla', title: 'Bwindi Gorilla Trek', desc: 'Encounter mountain gorillas in their natural habitat.', image: 'https://images.unsplash.com/photo-1502476545100-36a5cd4c8e7e?w=200&h=200&fit=crop', destination: 'Bwindi', mealPlan: 'FB', tags: ['gorilla', 'trekking', 'bucket-list'] },
  { id: 'lib-8', category: 'HotAir', title: 'Hot Air Balloon Safari', desc: 'Soar above the Mara at sunrise.', image: 'https://images.unsplash.com/photo-1534067783941-51c9c23ecefd?w=200&h=200&fit=crop', destination: 'Masai Mara', mealPlan: 'FB', tags: ['balloon', 'scenic', 'luxury'] },
  { id: 'lib-9', category: 'Interaction', title: 'Elephant Orphanage', desc: 'Visit the David Sheldrick Wildlife Trust.', image: 'https://images.unsplash.com/photo-1502481851512-e9e2529bbbf9?w=200&h=200&fit=crop', destination: 'Nairobi', mealPlan: 'BB', tags: ['elephants', 'conservation'] },
  { id: 'lib-10', category: 'Fishing', title: 'Nile Perch Fishing', desc: 'Big game fishing in the Victoria Nile.', image: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=200&h=200&fit=crop', destination: 'Murchison Falls', mealPlan: 'FB', tags: ['fishing', 'nile', 'sport'] },
  { id: 'lib-11', category: 'Walking', title: 'Guided Nature Walk', desc: 'Explore the bush on foot with a professional ranger.', image: 'https://images.unsplash.com/photo-1493246507139-91e8bef99c02?w=200&h=200&fit=crop', destination: 'Amboseli', mealPlan: 'FB', tags: ['walking', 'nature', 'tracks'] },
  { id: 'lib-12', category: 'Photography', title: 'Photo Workshop', desc: 'Master wildlife photography in the field.', image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=200&h=200&fit=crop', destination: 'Mara Naboisho', mealPlan: 'FB', tags: ['photography', 'wildlife', 'workshop'] },
  { id: 'lib-13', category: 'Honeymoon', title: 'Private Bush Dinner', desc: 'Romantic candlelight dinner under the stars.', image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=200&h=200&fit=crop', destination: 'Laikipia', mealPlan: 'FB', tags: ['honeymoon', 'romantic', 'dinner'] },
  { id: 'lib-14', category: 'Hiking', title: 'Mt. Kilimanjaro Trek', desc: 'The climb to the roof of Africa.', image: 'https://images.unsplash.com/photo-1534067783941-51c9c23ecefd?w=200&h=200&fit=crop', destination: 'Kilimanjaro', mealPlan: 'FB', tags: ['hiking', 'mountain', 'challenge'] },
  { id: 'lib-15', category: 'Conservation', title: 'Rhino Tracking', desc: 'Join rangers in tracking endangered rhinos.', image: 'https://images.unsplash.com/photo-1534067783941-51c9c23ecefd?w=200&h=200&fit=crop', destination: 'Ol Pejeta', mealPlan: 'FB', tags: ['conservation', 'rhino', 'tracking'] },
];

function generateTripId() {
  const num = Math.floor(100000 + Math.random() * 900000);
  const suffix = String.fromCharCode(65 + Math.floor(Math.random() * 26)) + Math.floor(1 + Math.random() * 9);
  return `ESU-${num}-${suffix}`;
}

// ─── Reference Itinerary Modal ─────────────────────────────────────────────
function ReferenceItineraryModal({ onSelect, onClose }: { onSelect: (itinerary: any) => void, onClose: () => void }) {
  const [itineraries, setItineraries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const all = await itineraryDB.getAll();
        setItineraries(all);
      } catch (e) {
        console.error('Failed to load for referencing:', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = itineraries.filter(i =>
    i.name.toLowerCase().includes(search.toLowerCase()) ||
    i.client.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '600px' }}>
        <div className="modal-hdr">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div className="hdr-icon-wrap"><History size={18} /></div>
            <div>
              <h2 className="modal-title">Reference Existing Itinerary</h2>
              <p className="modal-sub">Import days from a previously saved itinerary.</p>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="modal-body">
          <div className="lib-search" style={{ marginBottom: '1rem' }}>
            <Search size={14} className="lib-srch-icon" />
            <input
              type="text"
              placeholder="Search stored itineraries..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="ref-list" style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {loading ? (
              <p style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>Loading itineraries...</p>
            ) : filtered.length === 0 ? (
              <p style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>No stored itineraries found.</p>
            ) : (
              filtered.map(it => {
                const FALLBACK_IMG = 'https://images.unsplash.com/photo-1523805081730-61444927f075?w=100&h=100&fit=crop';
                const firstDayImage =
                  it.fullData?.days?.[0]?.image ||
                  it.fullData?.days?.[0]?.activityImage ||
                  it.image ||
                  FALLBACK_IMG;
                return (
                  <div key={it.id} className="ref-item" onClick={() => onSelect(it)}>
                    <div className="ref-img-wrap">
                      <img
                        src={firstDayImage}
                        alt={it.name || ''}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = FALLBACK_IMG;
                        }}
                      />
                    </div>
                    <div className="ref-info">
                      <h4 className="ref-name">{it.name}</h4>
                      <p className="ref-meta">{it.client} · {it.days} Days · {it.date}</p>
                    </div>
                    <Plus size={16} className="ref-plus" />
                  </div>
                );
              })
            )}
          </div>
        </div>
        <style jsx>{`
          .modal-content {
            background: #fff !important;
          }
          .ref-item {
            display: flex;
            align-items: center;
            gap: 1rem;
            padding: 0.75rem;
            border-radius: 12px;
            cursor: pointer;
            transition: all 0.2s;
            border: 1px solid #000; /* Distinct black border */
            margin-bottom: 0.75rem;
            background: #fff;
          }
          .ref-item:hover {
            background: #f8f9fa;
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0,0,0,0.05);
          }
          .ref-img-wrap {
            width: 48px;
            height: 48px;
            border-radius: 8px;
            overflow: hidden;
            flex-shrink: 0;
          }
          .ref-img-wrap img { width: 100%; height: 100%; object-fit: cover; }
          .ref-info { flex: 1; }
          .ref-name { font-size: 0.9rem; font-weight: 700; color: #1a1c1e; margin: 0; }
          .ref-meta { font-size: 0.75rem; color: #666; margin: 2px 0 0 0; }
          .ref-plus { color: #C8A165; opacity: 0.4; }
          .ref-item:hover .ref-plus { opacity: 1; transform: scale(1.1); }
        `}</style>
      </div>
    </div>
  );
}

// ─── Tag Selector Component ────────────────────────────────────────────────
function TagSelector({ selected, onChange }: { selected: string[], onChange: (tags: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggle = (tag: string) => {
    if (selected.includes(tag)) {
      onChange(selected.filter(t => t !== tag));
    } else {
      onChange([...selected, tag]);
    }
  };

  return (
    <div className="tag-sel-root" ref={containerRef}>
      <button type="button" className="tag-sel-trigger" onClick={() => setOpen(!open)}>
        {selected.length === 0 ? 'Select Tags' : `${selected.length} Tag${selected.length > 1 ? 's' : ''}`}
        <ChevronDown size={12} className={`tag-sel-arrow ${open ? 'open' : ''}`} />
      </button>
      {open && (
        <div className="tag-sel-dropdown">
          <div className="tag-sel-list">
            {LIBRARY_CATEGORIES.map(cat => (
              <div
                key={cat}
                className={`tag-sel-item ${selected.includes(cat) ? 'selected' : ''}`}
                onClick={() => toggle(cat)}
              >
                <div className="tag-sel-check">
                  {selected.includes(cat) && <Check size={10} />}
                </div>
                {cat}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Day Edit Modal ───────────────────────────────────────────────────────────

interface EditModalProps {
  day: ItineraryDay;
  onSave: (updated: ItineraryDay) => void;
  onClose: () => void;
  availableLodges: any[];
}

function EditDayModal({ day, onSave, onClose, availableLodges }: EditModalProps) {
  const { notify } = useNotification();
  const { currentUser } = useAuth();
  const [form, setForm] = useState<ItineraryDay>({ ...day });
  const [isUploading, setIsUploading] = useState(false);

  function set(key: keyof ItineraryDay, value: any) {
    setForm(prev => ({ ...prev, [key]: value }));
  }


  function handleSave() {
    onSave(form);
    onClose();
  }

  const addActivity = () => {
    const newAct = { id: Math.random().toString(36).slice(2), time: '08:00 AM', title: '', notes: '', tags: [] };
    set('activities', [...form.activities, newAct]);
  };

  const removeActivity = (id: string) => {
    set('activities', form.activities.filter(a => a.id !== id));
  };

  const updateActivity = (id: string, field: 'time' | 'title' | 'notes' | 'tags', value: any) => {
    set('activities', form.activities.map(a => a.id === id ? { ...a, [field]: value } : a));
  };

  const mealOptions: ItineraryDay['mealPlan'][] = ['BB', 'HB', 'FB'];
  const statusOptions: ItineraryDay['status'][] = ['Paid', 'Deposit', 'Unpaid'];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>

        {/* Modal header */}
        <div className="modal-hdr">
          <div className="modal-hdr-content">
            <h2 className="modal-title">Edit Day {form.dayNumber}</h2>
            <p className="modal-sub">Update all details for this itinerary day</p>
          </div>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>

        {/* Body */}
        <div className="modal-body">

          {/* Activity image preview + Upload */}
          <div className="img-preview-row">
            <div className="img-thumb-wrap">
              {form.activityImage
                ? <CachedImage src={form.activityImage} alt="preview" className="modal-img-preview" />
                : <div className="img-placeholder"><ImageIcon size={24} /></div>
              }
            </div>
            <div className="field-group" style={{ flex: 1 }}>
              <label className="field-label">Activity Image</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  className="field-input"
                  type="text"
                  value={form.activityImage}
                  placeholder="URL or upload from local..."
                  onChange={e => set('activityImage', e.target.value)}
                  style={{ flex: 1 }}
                />
                <label className={`btn-upload ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <Upload size={14} />
                  {isUploading ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    style={{ display: 'none' }}
                    disabled={isUploading}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        try {
                          if (!currentUser) {
                            notify("error", "You must be logged in to upload images.");
                            return;
                          }
                          setIsUploading(true);
                          const tripId = form.id || 'temp';
                          const dayNum = form.dayNumber || '1';
                          const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
                          const path = `itineraries/${tripId}/${dayNum}/${safeName}`;
                          const storageRef = ref(storage, path);
                          await uploadBytes(storageRef, file, { contentType: file.type || 'image/jpeg' });
                          const url = await getDownloadURL(storageRef);
                          set('activityImage', url);
                        } catch (err: any) {
                          console.error("Upload failed", err);
                          if (err.code === 'storage/unauthorized') {
                            notify("error", "Permission denied. Please ensure you are logged in and file is under 30MB.");
                          } else {
                            notify("error", "Failed to upload image. Please check your connection.");
                          }
                        } finally {
                          setIsUploading(false);
                        }
                      }
                    }}
                  />
                </label>
                {form.activityImage && (
                  <button
                    type="button"
                    className="btn-remove-img"
                    onClick={() => set('activityImage', '')}
                    style={{ padding: '0 8px', borderRadius: '8px', border: '1px solid #E5E7EB', color: '#EF4444' }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <span className="field-hint">Select a local image or paste a URL for the day's feature image</span>
            </div>
          </div>

          <div className="modal-grid">
            {/* Day number (read-only) */}
            <div className="field-group">
              <label className="field-label">Day Number</label>
              <input className="field-input field-readonly" type="number" value={form.dayNumber} readOnly />
            </div>

            {/* Date */}
            <div className="field-group">
              <label className="field-label">Date</label>
              <DatePicker
                selected={safeDate(form.date)}
                onChange={(date: Date | null) => set('date', date ? format(date, 'MMM dd, yyyy') : '')}
                dateFormat="MMM dd, yyyy"
                className="field-input w-full"
                placeholderText="Select Date"
                autoComplete="off"
                showMonthDropdown
                showYearDropdown
                dropdownMode="select"
              />
            </div>

            {/* Destination */}
            <div className="field-group">
              <label className="field-label">Destination</label>
              <input
                className="field-input"
                type="text"
                value={form.destination}
                placeholder="e.g. Masai Mara, Serengeti..."
                onChange={e => set('destination', e.target.value)}
                autoComplete="off"
              />
            </div>


            {/* Destination Tags */}
            <div className="field-group" style={{ gridColumn: '1 / -1' }}>
              <label className="field-label">Destination Highlights / Tags</label>
              <DestinationTagInput
                tags={form.destinationTags || []}
                onChange={tags => set('destinationTags', tags)}
                placeholder="e.g. Great Migration, Big 5..."
              />
              <span className="field-hint">Press Enter to add. Tags describe the best features of this destination.</span>
            </div>

            {/* Destination Wildlife & Attractions Icons */}
            <div className="field-group" style={{ gridColumn: '1 / -1' }}>
              <label className="field-label">Wildlife & Attractions</label>
              <TravelIconPicker
                selected={form.destinationIcons || []}
                onChange={icons => set('destinationIcons', icons)}
                maxSelections={12}
              />
              <span className="field-hint">Select the wildlife and attractions visible at this destination.</span>
            </div>

            {/* Description */}
            <div className="field-group" style={{ gridColumn: '1 / -1' }}>
              <label className="field-label">Daily Description (Max 900 characters)</label>
              <textarea
                className="field-input field-textarea"
                value={form.description || ''}
                placeholder="Enter a captivating description for this day..."
                maxLength={900}
                onChange={e => set('description', e.target.value)}
              />
              <span className="field-hint" style={{ textAlign: 'right' }}>
                {(form.description || '').length} / 900
              </span>
            </div>

            {/* Accommodation Selection */}
            <div className="field-group">
              <label className="field-label">Accommodation</label>
              <select
                className="field-input"
                value={form.accommodationId || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) {
                    setForm(prev => ({ ...prev, accommodationId: null, accommodationName: 'Select Accommodation' }));
                  } else {
                    const lodge = availableLodges.find(l => l.id.toString() === val);
                    setForm(prev => ({ ...prev, accommodationId: parseInt(val), accommodationName: lodge?.name || '' }));
                  }
                }}
              >
                <option value="">-- Choose Lodge/Camp --</option>
                {availableLodges.map(lodge => (
                  <option key={lodge.id} value={lodge.id}>{lodge.name}</option>
                ))}
              </select>
            </div>

            {/* Meal plan */}
            <div className="field-group">
              <label className="field-label">Meal Plan</label>
              <div className="toggle-group">
                {mealOptions.map(m => (
                  <button
                    key={m}
                    className={`toggle-btn ${form.mealPlan === m ? 'toggle-active' : ''}`}
                    onClick={() => set('mealPlan', m)}
                    type="button"
                  >{m}</button>
                ))}
              </div>
            </div>

            {/* Status */}
            <div className="field-group">
              <label className="field-label">Payment Status</label>
              <div className="toggle-group">
                {statusOptions.map(s => (
                  <button
                    key={s}
                    className={`toggle-btn toggle-status-${s.toLowerCase()} ${form.status === s ? 'toggle-active' : ''}`}
                    onClick={() => set('status', s)}
                    type="button"
                  >{s}</button>
                ))}
              </div>
            </div>
          </div>

          {/* Activities Multi-Column Section */}
          <div className="activities-section-refined">
            <div className="section-hdr-refined">
              <div className="section-title-group">
                <label className="field-label">Daily Activities</label>
                <p className="section-desc">Manage the hour-by-hour schedule for this day</p>
              </div>
              <button type="button" className="btn-add-act-refined" onClick={addActivity}>
                <Plus size={14} /> Add Time Entry
              </button>
            </div>

            <div className="activities-container">
              {form.activities.length > 0 ? (
                <table className="acts-table-refined">
                  <thead>
                    <tr>
                      <th className="col-time-hdr">TIME</th>
                      <th className="col-act-hdr">ACTIVITY</th>
                      <th className="col-notes-hdr">NOTES / DETAILS</th>
                      <th className="col-tags-hdr">TAGS</th>
                      <th className="col-action-hdr"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.activities.map((act) => (
                      <tr key={act.id} className="act-row-refined">
                        <td className="col-time">
                          <input
                            className="act-input time-fld"
                            placeholder="08:00 AM"
                            value={act.time}
                            onChange={e => updateActivity(act.id, 'time', e.target.value)}
                          />
                        </td>
                        <td className="col-act">
                          <input
                            className="act-input activity-fld"
                            placeholder="Activity title..."
                            value={act.title}
                            onChange={e => updateActivity(act.id, 'title', e.target.value)}
                          />
                        </td>
                        <td className="col-notes">
                          <textarea
                            className="act-input notes-fld"
                            placeholder="Additional info..."
                            value={act.notes}
                            onChange={e => updateActivity(act.id, 'notes', e.target.value)}
                            rows={1}
                          />
                        </td>
                        <td className="col-tags">
                          <TagSelector
                            selected={act.tags}
                            onChange={newTags => updateActivity(act.id, 'tags', newTags)}
                          />
                        </td>
                        <td className="col-remove">
                          <button type="button" className="btn-del-act" onClick={() => removeActivity(act.id)}>
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty-activities-refined">
                  <div className="empty-icon"><Plus size={24} /></div>
                  <p>No activities scheduled yet. Start by adding your first time entry.</p>
                  <button type="button" className="btn-add-initial" onClick={addActivity}>Add First Activity</button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="modal-footer">
          <button className="modal-btn-cancel" onClick={onClose}>Cancel</button>
          <button className="modal-btn-save" onClick={handleSave}>
            <Save size={15} /> Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Cost Edit Modal ────────────────────────────────────────────────────────
function CostEditModal({ costs, onSave, onClose }: {
  costs: CostItem[];
  onSave: (updated: CostItem[]) => void;
  onClose: () => void;
}) {
  const [items, setItems] = useState<CostItem[]>(costs);

  const addItem = () => {
    setItems([...items, { id: Math.random().toString(36).slice(2), label: '', value: 0 }]);
  };

  const removeItem = (id: string) => {
    setItems(items.filter(i => i.id !== id));
  };

  const updateItem = (id: string, field: 'label' | 'value', val: any) => {
    setItems(items.map(i => i.id === id ? { ...i, [field]: val } : i));
  };

  const total = items.reduce((sum, i) => sum + (parseFloat(i.value as any) || 0), 0);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: '400px' }} onClick={e => e.stopPropagation()}>
        <div className="modal-hdr">
          <div>
            <h2 className="modal-title">Edit Cost Estimate</h2>
            <p className="modal-sub">Breakdown of per-person sharing costs</p>
          </div>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="modal-body">
          <div className="cost-edit-list" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
            {items.map(item => (
              <div key={item.id} className="cost-edit-row" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  className="field-input"
                  placeholder="Label (e.g. Park Fees)"
                  value={item.label}
                  onChange={e => updateItem(item.id, 'label', e.target.value)}
                  style={{ flex: 2 }}
                />
                <div className="cost-input-wrap" style={{ position: 'relative' }}>
                  <span className="currency-pfx" style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.8rem', color: '#9CA3AF', fontWeight: 600 }}>$</span>
                  <input
                    type="number"
                    className="field-input"
                    value={item.value}
                    onChange={e => updateItem(item.id, 'value', parseFloat(e.target.value) || 0)}
                    style={{ width: '80px', paddingLeft: '1.2rem' }}
                  />
                </div>
                <button className="btn-remove-act" onClick={() => removeItem(item.id)}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
          <button className="btn-add-act" onClick={addItem} style={{ width: '100%', justifyContent: 'center' }}>
            <Plus size={14} /> Add Cost Item
          </button>

          <div className="cost-summary-bar" style={{ marginTop: '1.5rem', padding: '1rem', background: '#F9FAFB', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem' }}>
            <span>Total Estimated PPS:</span>
            <strong style={{ fontSize: '1.25rem', color: '#000' }}>${total.toLocaleString()}</strong>
          </div>
        </div>
        <div className="modal-footer">
          <button className="modal-btn-cancel" onClick={onClose}>Cancel</button>
          <button className="modal-btn-save" onClick={() => { onSave(items); onClose(); }}>
            Save Costs
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Sortable Row ─────────────────────────────────────────────────────────────

function SortableRow({
  day,
  onEdit,
  onRemove,
}: {
  day: ItineraryDay;
  onEdit: (day: ItineraryDay) => void;
  onRemove: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: day.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    position: 'relative' as const,
    zIndex: isDragging ? 1 : 0,
  };

  const mealClass: Record<string, string> = { BB: 'meal-bb', HB: 'meal-hb', FB: 'meal-fb' };
  const statusClass: Record<string, string> = { Paid: 'status-paid', Deposit: 'status-deposit', Unpaid: 'status-unpaid' };
  const dotClass: Record<string, string> = { Paid: 'dot-green', Deposit: 'dot-yellow', Unpaid: 'dot-gray' };

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className="tbl-row clickable-row"
      onClick={() => onEdit(day)}
    >
      <td
        className="td-handle"
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical size={16} />
      </td>
      <td className="td-date">
        <span className="day-label">Day {day.dayNumber}</span>
        <span className="day-sub">{day.date}</span>
      </td>
      <td className="td-dest">
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <MapPin size={13} style={{ color: '#D97706', flexShrink: 0 }} />
          <span className="dest-text" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#374151' }}>
            {day.destination || 'Select Destination'}
          </span>
        </div>
      </td>
      <td className="td-desc">
        <span className="desc-text" style={{ fontSize: '0.75rem', color: '#6B7280', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {day.description || 'No description'}
        </span>
      </td>
      <td className="td-acco">
        <span className="acco-text">{day.accommodationName}</span>
      </td>
      <td className="td-act">
        <div className="act-cell">
          <CachedImage src={day.activityImage} alt={day.activities[0]?.title || 'Activity'} className="act-img" />
          <div>
            <div className="act-title-row">
              {day.activities[0]?.time && <span className="time-badge">{day.activities[0].time}</span>}
              <p className="act-title">{day.activities[0]?.title || 'No activity'}</p>
            </div>
            <p className="act-sub">{day.activities[0]?.notes || 'No description'}</p>
            {day.activities.length > 1 && (
              <span className="more-acts">+{day.activities.length - 1} more activities</span>
            )}
          </div>
        </div>
      </td>
      <td className="td-meal">
        <span className={`meal-badge ${mealClass[day.mealPlan]}`}>{day.mealPlan}</span>
      </td>
      <td className="td-status">
        <span className={`status-badge ${statusClass[day.status]}`}>
          <span className={`status-dot ${dotClass[day.status]}`}></span>
          {day.status}
        </span>
      </td>
      <td className="td-actions">
        <button
          className="row-btn edit-btn"
          title="Edit day"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(day);
          }}
        >
          <Pencil size={14} />
        </button>
        <button
          className="row-btn del-btn"
          title="Delete day"
          onClick={(e) => {
            e.stopPropagation();
            onRemove(day.id);
          }}
        >
          <Trash2 size={14} />
        </button>
      </td>
    </tr>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ItineraryBuilder({ initialData }: { initialData?: any }) {
  const { notify } = useNotification();
  const { currentUser } = useAuth();
  const [hasMounted, setHasMounted] = React.useState(false);
  const [lodges, setLodges] = useState<any[]>([]);

  // When initialData changes (e.g. user clicks Edit on a different itinerary)
  React.useEffect(() => {
    if (initialData) {
      setDays(initialData.fullData?.days?.map((d: any, i: number) => ({
        id: Math.random().toString(36).slice(2), // New internal IDs for DND
        dayNumber: i + 1,
        date: d.date || d.arrival || '', // Fallback for different data structures
        destination: d.destination,
        destinationTags: d.destinationTags || [],
        destinationIcons: d.destinationIcons || [],
        activities: d.items?.map((item: any) => ({
          id: Math.random().toString(36).slice(2),
          time: item.time,
          title: item.activity,
          notes: item.notes,
          tags: []
        })) || [],
        activityImage: d.image,
        accommodationId: null, // We'll assume these need re-selection or handle if present
        accommodationName: d.accommodationName || 'Select Accommodation',
        mealPlan: d.mealPlan || 'FB',
        status: 'Unpaid',
        description: d.description || ''
      })) || []);

      setTripName(initialData.name || '');
      setClientName(initialData.client || '');
      setGuests(initialData.guests || 2);
      setStartDate(initialData.date || '');
      setTripId(initialData.id || generateTripId());

      // If there are costs, we'd load them here too
      if (initialData.costs) {
        setCosts(initialData.costs);
      }
      if (initialData.fullData?.headerLogo) {
        setHeaderLogo(initialData.fullData.headerLogo);
      }
    }
  }, [initialData]);

  const [days, setDays] = useState<ItineraryDay[]>([
    {
      id: '1',
      dayNumber: 1,
      date: 'Aug 14, 2024',
      destination: 'Nairobi Arrival',
      destinationTags: ['Safari Capital', 'City Tour', 'VIP Transfer'],
      destinationIcons: ['elephant', 'giraffe', 'eagle'],
      activities: [{ id: 'act-1', time: '08:00 AM', title: 'JKIA Arrival & Transfer', notes: 'Private transfer to Hemingways Nairobi', tags: ['arrival', 'transfer'] }],
      activityImage: 'https://images.unsplash.com/photo-1530521954074-e64f6810b32d?w=80&h=80&fit=crop',
      accommodationId: 5,
      accommodationName: 'Hemingways Nairobi',
      mealPlan: 'BB',
      status: 'Paid',
      description: 'Your adventure begins as you touch down in Nairobi, East Africa\'s vibrant safari capital. Enjoy a seamless VIP airport transfer to your luxury boutique hotel.'
    },
    {
      id: '2',
      dayNumber: 2,
      date: 'Aug 15, 2024',
      destination: 'Masai Mara',
      destinationTags: ['Great Migration', 'Big 5', 'Sunrise Drives'],
      destinationIcons: ['lion', 'zebra', 'wildebeest', 'cheetah', 'eagle'],
      activities: [{ id: 'act-2', time: '09:00 AM', title: 'Morning Flight to Mara', notes: 'Safarilink flight 09:00 AM departure', tags: ['flight', 'safari'] }],
      activityImage: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=80&h=80&fit=crop',
      accommodationId: 1,
      accommodationName: 'Chobe Game Lodge',
      mealPlan: 'FB',
      status: 'Deposit',
      description: 'Board a light aircraft for a scenic flight over the Great Rift Valley, touching down in the legendary Masai Mara. The afternoon brings your first thrilling game drive.'
    },
    {
      id: '3',
      dayNumber: 3,
      date: 'Aug 16, 2024',
      destination: 'Masai Mara',
      destinationTags: ['Hot Air Balloon', 'Bush Breakfast', 'Predator Viewing'],
      destinationIcons: ['lion', 'leopard', 'balloon', 'sunrise'],
      activities: [{ id: 'act-3', time: '06:30 AM', title: 'Hot Air Balloon Safari', notes: 'Sunrise flight with champagne breakfast', tags: ['adventure', 'balloon'] }],
      activityImage: 'https://images.unsplash.com/photo-1534067783941-51c9c23ecefd?w=80&h=80&fit=crop',
      accommodationId: 1,
      accommodationName: 'Chobe Game Lodge',
      mealPlan: 'FB',
      status: 'Unpaid',
      description: 'Rise before dawn to float silently above the awakening savanna in a hot air balloon, followed by a champagne bush breakfast.'
    },
    {
      id: '4',
      dayNumber: 4,
      date: 'Aug 17, 2024',
      destination: 'Serengeti',
      destinationTags: ['Endless Plains', 'Migration Route', 'Kopjes'],
      destinationIcons: ['wildebeest', 'lion', 'giraffe', 'savanna', 'safari-jeep'],
      activities: [{ id: 'act-4', time: '07:00 AM', title: 'Cross-Border Transfer', notes: 'Isebania border crossing to Tanzania', tags: ['transfer', 'border'] }],
      activityImage: 'https://images.unsplash.com/photo-1493246507139-91e8bef99c02?w=80&h=80&fit=crop',
      accommodationId: null,
      accommodationName: 'Serengeti Migration Camp',
      mealPlan: 'FB',
      status: 'Unpaid',
      description: 'Journey southward across the border into Tanzania, trading the sweeping plains of the Mara for the boundless horizons of the Serengeti.'
    },
  ]);

  const [library, setLibrary] = useState<LibraryItem[]>(INITIAL_LIBRARY);

  // Initial Load from Firestore
  React.useEffect(() => {
    setHasMounted(true);
    if (!currentUser) return;

    const loadAppData = async () => {
      try {
        const data = await userDB.getAppData(currentUser.uid);
        if (data && data.library) {
          setLibrary(data.library);
        }
        
        // Load properties from the global propertyDB/Firestore instead of user specific appData
        const propsList = await propertyDB.getAll();
        if (propsList.length > 0) {
            setLodges(propsList);
        }
      } catch (e) {
        console.error("Failed to load app data from Firestore", e);
      }
    };
    loadAppData();
  }, [currentUser]);

  // Save changes to Firestore
  React.useEffect(() => {
    if (hasMounted && currentUser) {
      userDB.saveAppData(currentUser.uid, { library });
    }
  }, [library, hasMounted, currentUser]);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [editingDay, setEditingDay] = useState<ItineraryDay | null>(null);
  const [search, setSearch] = useState('');
  const [libSearch, setLibSearch] = useState('');
  const [libCat, setLibCat] = useState<LibraryItem['category'] | 'All'>('All');

  const [costs, setCosts] = useState<CostItem[]>([
    { id: '1', label: 'Accommodation', value: 4200 },
    { id: '2', label: 'Flights & Transport', value: 1850 },
    { id: '3', label: 'Activities', value: 950 },
    { id: '4', label: 'Park Fees', value: 600 },
  ]);
  const [editingCosts, setEditingCosts] = useState(false);
  const [isReferencing, setIsReferencing] = useState(false);

  // Trip Metadata
  const [tripName, setTripName] = useState('August Family Safari');
  const [clientName, setClientName] = useState('The Johnson Family');
  const [guests, setGuests] = useState(2);
  const [startDate, setStartDate] = useState('');
  const [tripId, setTripId] = useState(generateTripId());

  // Analytics State
  const [status, setStatus] = useState<StoredItinerary['status']>('Draft');
  const [revisionCount, setRevisionCount] = useState(0);
  const [deliveredAt, setDeliveredAt] = useState<string | null>(null);

  // Sync state if editing existing
  useEffect(() => {
    if (initialData) {
      setStatus(initialData.status || 'Draft');
      setRevisionCount(initialData.revisionCount || 0);
      setDeliveredAt(initialData.deliveredAt || null);
    }
  }, [initialData]);

  const [headerLogo, setHeaderLogo] = useState('');
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const [recentItineraries, setRecentItineraries] = useState<any[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);

  // Fetch recent itineraries
  const loadRecent = useCallback(async () => {
    try {
      setRecentLoading(true);
      const all = await itineraryDB.getAll();
      const sorted = all.sort((a, b) => {
        const dateA = a.fullData?.departure ? new Date(a.fullData.departure).getTime() : 0;
        const dateB = b.fullData?.departure ? new Date(b.fullData.departure).getTime() : 0;
        return dateB - dateA;
      });
      setRecentItineraries(sorted);
    } catch (err) {
      console.error("Failed to load recent itineraries:", err);
    } finally {
      setRecentLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadRecent();
  }, [loadRecent]);

  // Load a recent itinerary into the builder
  function loadRecentItinerary(itinerary: any) {
    if (!itinerary.fullData) return;

    // Map fullData to builder state
    setTripName(itinerary.name || itinerary.fullData.name || '');
    setClientName(itinerary.client || itinerary.fullData.client || '');
    setGuests(itinerary.guests || itinerary.fullData.guests || 1);
    setStartDate(itinerary.date || itinerary.fullData.departure || '');
    setTripId(itinerary.id || itinerary.fullData.id || generateTripId());

    if (itinerary.fullData.costs) {
      setCosts(itinerary.fullData.costs);
    }

    setHeaderLogo(itinerary.fullData.headerLogo || '');

    if (itinerary.fullData.days) {
      const mappedDays = itinerary.fullData.days.map((d: any, i: number) => ({
        id: Math.random().toString(36).slice(2),
        dayNumber: i + 1,
        date: d.date || d.arrival || '',
        destination: d.destination || 'New Destination',
        destinationTags: d.destinationTags || [],
        destinationIcons: d.destinationIcons || [],
        activities: d.items?.map((item: any) => ({
          id: Math.random().toString(36).slice(2),
          time: item.time,
          title: item.activity,
          notes: item.notes,
          tags: []
        })) || [],
        activityImage: d.image || 'https://images.unsplash.com/photo-1493246507139-91e8bef99c02?w=80&h=80&fit=crop',
        accommodationId: d.accommodationId || null,
        accommodationName: d.accommodationName || 'Select Accommodation',
        mealPlan: d.mealPlan || 'FB',
        status: 'Unpaid',
        description: d.description || ''
      }));
      setDays(mappedDays);
    }
  }

  const totalCost = useMemo(() => {
    return costs.reduce((sum, item) => sum + (parseFloat(item.value as any) || 0), 0);
  }, [costs]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const searchResults = useMemo(() => {
    if (!search.trim()) return [];
    const q = search.toLowerCase();
    return library.filter((l: LibraryItem) =>
      (l.title?.toLowerCase() || '').includes(q) ||
      (l.destination?.toLowerCase() || '').includes(q) ||
      (l.desc?.toLowerCase() || '').includes(q) ||
      (l.tags || []).some(t => (t?.toLowerCase() || '').includes(q))
    );
  }, [library, search]);

  const filteredLib = useMemo(() => {
    let list = library;

    // Filter by Category/Tag
    if (libCat !== 'All') {
      list = list.filter((l: LibraryItem) =>
        l.category === libCat || (l.tags && l.tags.includes(libCat))
      );
    }

    // Filter by Search Query
    if (libSearch.trim()) {
      const q = libSearch.toLowerCase();
      list = list.filter((l: LibraryItem) =>
        l.title.toLowerCase().includes(q) ||
        l.destination.toLowerCase().includes(q) ||
        l.desc.toLowerCase().includes(q) ||
        (l.tags && l.tags.some(t => t.toLowerCase().includes(q)))
      );
    }
    return list;
  }, [library, libCat, libSearch]);

  // ─── Derive real activities from saved Firestore itineraries ─────────────────
  // Extracts every unique activity from all saved itinerary days and maps them
  // to LibraryItem shape for display in the Quick Library Card.
  const firestoreLibraryItems = useMemo<LibraryItem[]>(() => {
    const seen = new Set<string>();
    const items: LibraryItem[] = [];

    for (const itinerary of recentItineraries) {
      const days: any[] = itinerary?.fullData?.days ?? [];
      for (const day of days) {
        const dayActivities: any[] = day?.items ?? [];
        for (const act of dayActivities) {
          const title: string = (act.activity || '').trim();
          if (!title) continue;
          const key = title.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          items.push({
            id: `fs-${itinerary.id}-${key.replace(/\s+/g, '-')}`,
            title,
            desc: act.notes || '',
            image: day.image || 'https://images.unsplash.com/photo-1493246507139-91e8bef99c02?w=200&h=200&fit=crop',
            destination: day.destination || itinerary.location || '',
            mealPlan: (day.mealPlan as LibraryItem['mealPlan']) || 'FB',
            category: 'Adventure' as const,
            tags: [],
          });
        }
      }
    }
    return items;
  }, [recentItineraries]);

  // Filtered view of Firestore-sourced library items for the Quick Library Card
  const filteredFirestoreLib = useMemo<LibraryItem[]>(() => {
    let list = firestoreLibraryItems;

    if (libCat !== 'All') {
      list = list.filter(l => l.category === libCat || l.tags.includes(libCat));
    }
    if (libSearch.trim()) {
      const q = libSearch.toLowerCase();
      list = list.filter(l =>
        l.title.toLowerCase().includes(q) ||
        l.destination.toLowerCase().includes(q) ||
        l.desc.toLowerCase().includes(q)
      );
    }
    return list;
  }, [firestoreLibraryItems, libCat, libSearch]);

  function addFromTemplate(tpl?: LibraryItem) {
    const num = days.length + 1;
    setDays(prev => [...prev, {
      id: Math.random().toString(36).slice(2),
      dayNumber: num,
      date: `Aug ${13 + num}, 2024`,
      destination: tpl?.destination ?? 'New Destination',
      destinationTags: [],
      destinationIcons: [],
      activities: [{ id: Math.random().toString(36).slice(2), time: '08:00 AM', title: tpl?.title ?? 'New Activity', notes: tpl?.desc ?? 'Click to edit description', tags: tpl?.tags ?? [] }],
      activityImage: tpl?.image ?? 'https://images.unsplash.com/photo-1493246507139-91e8bef99c02?w=80&h=80&fit=crop',
      accommodationId: null,
      accommodationName: 'Select Accommodation',
      mealPlan: tpl?.mealPlan ?? 'FB',
      status: 'Unpaid',
      description: ''
    }]);
    setSearch('');
  }

  function handleImportReference(itinerary: any) {
    if (!itinerary.fullData?.days) return;

    const newDays = itinerary.fullData.days.map((d: any, i: number) => ({
      id: Math.random().toString(36).slice(2),
      dayNumber: i + 1,
      date: d.date || d.arrival || '',
      destination: d.destination,
      destinationTags: d.destinationTags || [],
      destinationIcons: d.destinationIcons || [],
      activities: d.items?.map((item: any) => ({
        id: Math.random().toString(36).slice(2),
        time: item.time,
        title: item.activity,
        notes: item.notes,
        tags: []
      })) || [],
      activityImage: d.image,
      accommodationId: d.accommodationId || null,
      accommodationName: d.accommodationName || 'Select Accommodation',
      mealPlan: d.mealPlan || 'FB',
      status: 'Unpaid',
      description: d.description || ''
    }));

    // REPLACE instead of append
    setDays(newDays);

    // Also sync metadata if present in the reference to make it a true template
    if (itinerary.name) setTripName(`${itinerary.name} (Copy)`);
    if (itinerary.client) setClientName(itinerary.client);
    if (itinerary.guests) setGuests(itinerary.guests);
    if (itinerary.date) setStartDate(itinerary.date);

    // Generate a fresh Trip ID for the new copy
    setTripId(generateTripId());

    setIsReferencing(false);
  }

  function removeDay(id: string) {
    setDays(prev => prev.filter(d => d.id !== id).map((d, i) => ({ ...d, dayNumber: i + 1 })));
  }

  function saveDay(updated: ItineraryDay) {
    setDays(prev => prev.map(d => d.id === updated.id ? updated : d));

    // Auto-save new activities to library
    const newItems: LibraryItem[] = updated.activities
      .filter(act => act.title.trim() && !library.some(item => item.title.toLowerCase() === act.title.toLowerCase()))
      .map(act => ({
        id: `lib-${Math.random().toString(36).slice(2)}`,
        category: 'Adventure', // Default category for new items
        title: act.title,
        desc: act.notes,
        image: updated.activityImage,
        destination: updated.destination,
        mealPlan: updated.mealPlan,
        tags: act.tags
      }));

    if (newItems.length > 0) {
      setLibrary(prev => [...prev, ...newItems]);
    }
  }

  function handleDragStart(e: DragStartEvent) { setActiveId(e.active.id as string); }

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (over && active.id !== over.id) {
      setDays(items => {
        const from = items.findIndex(i => i.id === active.id);
        const to = items.findIndex(i => i.id === over.id);
        return arrayMove(items, from, to).map((d, i) => ({ ...d, dayNumber: i + 1 }));
      });
    }
    setActiveId(null);
  }

  const activeDay = days.find(d => d.id === activeId);



  const handleFinalize = () => {
    // Validate: every day must have a date assigned
    const missingDates = days.filter(d => !d.date || d.date.trim() === '');
    if (missingDates.length > 0) {
      const dayNumbers = missingDates.map(d => `Day ${d.dayNumber}`).join(', ');
      notify("warning", `Please add dates to the following days before saving: ${dayNumbers}. All days must have a date assigned to ensure accurate tracking.`);
      return;
    }

    const finalId = tripId || generateTripId();
    const itineraryData = {
      id: finalId,
      name: tripName,
      code: finalId,
      client: clientName,
      date: startDate,
      guests: guests,
      days: days.length,
      status: (status === 'Accepted (Booked)' ? 'booked' : status === 'Abandoned' ? 'abandoned' : status === 'Rejected' ? 'abandoned' : status === 'Sent to Client' ? 'sent' : 'draft') as any,
      category: 'Migration' as const,
      image: days[0]?.activityImage || 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800&q=80',
      price: totalCost.toLocaleString(),
      rating: 5.0,
      location: days[0]?.destination || 'East Africa',
      createdAt: initialData?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      revisionCount: initialData ? (revisionCount + 1) : 0,
      deliveredAt: (status === 'Sent to Client' && !deliveredAt) ? new Date().toISOString() : deliveredAt,
      // rawDays: save the full day data for use in booking auto-populate (accommodations per day)
      rawDays: days.map(d => ({
        dayNumber: d.dayNumber,
        destination: d.destination,
        accommodationId: d.accommodationId,
        accommodationName: d.accommodationName,
        mealPlan: d.mealPlan,
        status: d.status,
      })),
      fullData: {
        id: finalId,
        name: tripName,
        headerLogo: headerLogo,
        status: status, // Include in fullData for redundancy
        revisionCount: initialData ? (revisionCount + 1) : 0,
        subtitle: `${days.length} DAYS — FULL ADVENTURE`,
        departure: startDate,
        arrival: days[days.length - 1]?.date || 'TBD',
        guests: guests,
        totalPrice: totalCost.toLocaleString(),
        location: days[0]?.destination || 'East Africa',
        days: days.map(d => ({
          day: d.dayNumber.toString().padStart(2, '0'),
          date: d.date || '',
          image: d.activityImage,
          description: d.description,
          accommodationName: d.accommodationName,
          destination: d.destination,
          destinationTags: d.destinationTags || [],
          destinationIcons: d.destinationIcons || [],
          mealPlan: d.mealPlan,
          items: d.activities.map(a => ({
            time: a.time,
            activity: a.title,
            notes: a.notes
          }))
        }))
      }
    };

    const finalizeAsync = async () => {
      try {
        const sizeInBytes = new TextEncoder().encode(JSON.stringify(itineraryData)).length;
        if (sizeInBytes > 950000) {
          notify("error", "Total itinerary size is too large (>1MB). Please ensure you uploaded images directly instead of pasting massive Base64 text links.");
          return;
        }
        await itineraryDB.save(itineraryData);
        notify("success", "Itinerary finalized & saved successfully!");
        loadRecent(); // Refresh the recent list in the sidebar
      } catch (e) {
        console.error(e);
        notify("error", "Failed to save itinerary to database. Please check your storage availability.");
      }
    };

    finalizeAsync();
  };

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

      <div className="bldr-root">

        {/* ── Day Edit Modal ── */}
        {editingDay && (
          <EditDayModal
            day={editingDay}
            onSave={saveDay}
            onClose={() => setEditingDay(null)}
            availableLodges={lodges}
          />
        )}

        {/* ── Cost Edit Modal ── */}
        {editingCosts && (
          <CostEditModal
            costs={costs}
            onSave={setCosts}
            onClose={() => setEditingCosts(false)}
          />
        )}

        {/* ── Reference Modal ── */}
        {isReferencing && (
          <ReferenceItineraryModal
            onSelect={handleImportReference}
            onClose={() => setIsReferencing(false)}
          />
        )}

        {/* ── Main panel ── */}
        <section className="bldr-main glass-panel">

          {/* Header */}
          <div className="bldr-header">
            <div>
              <div className="title-row">
                <input
                  className="bldr-title-input"
                  value={tripName}
                  onChange={e => setTripName(e.target.value)}
                  placeholder="Itinerary Title..."
                />
                  {initialData && (
                    <span style={{ fontSize: '0.7rem', color: '#666', fontWeight: 500 }}>
                      Revision #{revisionCount}
                    </span>
                  )}
                  <button
                    className="btn-save btn-ref-inline"
                    onClick={() => setIsReferencing(true)}
                    title="Reference existing itinerary as template"
                    style={{ marginLeft: '1rem' }}
                  >
                    <History size={13} /> Reference
                  </button>
                  <button className="btn-save" style={{ marginLeft: '0.2rem' }}>
                    <Save size={14} /> Save Draft
                  </button>
                  <button className="btn-finalize" onClick={handleFinalize}>
                    <Send size={14} /> Finalize
                  </button>
                </div>
              <div className="meta-row">
                <span className="meta-item">
                  <User size={13} /> Client:
                  <input
                    className="hdr-meta-input"
                    value={clientName}
                    onChange={e => setClientName(e.target.value)}
                    placeholder="Client Name"
                  />
                </span>
                <span className="meta-item">
                  <Users size={13} /> Guests:
                  <input
                    type="number"
                    className="hdr-meta-input"
                    value={guests}
                    onChange={e => setGuests(parseInt(e.target.value) || 0)}
                    style={{ width: '40px' }}
                  />
                </span>
                <span className="meta-item">
                  <Calendar size={13} />
                  <DatePicker
                    selected={safeDate(startDate)}
                    onChange={(date: Date | null) => setStartDate(date ? format(date, 'MMM dd, yyyy') : '')}
                    dateFormat="MMM dd, yyyy"
                    className="hdr-meta-input date-picker-trigger"
                    placeholderText="Start Date"
                    autoComplete="off"
                    showMonthDropdown
                    showYearDropdown
                    dropdownMode="select"
                  />
                </span>
                <span className="meta-item">
                  <CreditCard size={13} /> Trip ID:
                  <input
                    className="hdr-meta-input"
                    value={tripId}
                    onChange={e => setTripId(e.target.value)}
                    placeholder="e.g. ESU-101126-P4"
                    style={{ width: '130px', fontWeight: '700', color: '#C8A165' }}
                  />
                </span>
              </div>
              <div className="meta-row" style={{ marginTop: '0.8rem', alignItems: 'center' }}>
                <span className="meta-item">
                  <ImageIcon size={13} /> Header Logo:
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        try {
                          if (!currentUser) {
                            notify("error", "You must be logged in to upload images.");
                            return;
                          }
                          setIsUploadingLogo(true);
                          const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
                          const path = `logos/${Date.now()}/${safeName}`;
                          const storageRef = ref(storage, path);
                          await uploadBytes(storageRef, file, { contentType: file.type || 'image/png' });
                          const url = await getDownloadURL(storageRef);
                          setHeaderLogo(url);
                        } catch (err: any) {
                          console.error("Logo upload failed", err);
                          if (err.code === 'storage/unauthorized') {
                            notify("error", "Permission denied. Please ensure you are logged in and have access.");
                          } else {
                            notify("error", "Failed to upload logo. Please check your connection.");
                          }
                        } finally {
                          setIsUploadingLogo(false);
                        }
                      }
                    }}
                    style={{ fontSize: '0.75rem', width: '200px', marginLeft: '6px' }}
                  />
                  {isUploadingLogo && <Loader2 size={13} className="spin" style={{ animation: 'spin 1s linear infinite' }} />}
                  {headerLogo && !isUploadingLogo && <span style={{ color: 'green', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Check size={12} /> Uploaded</span>}
                </span>

                <span className="meta-item" style={{ marginLeft: 'auto', gap: '0.75rem' }}>
                  <span className={`draft-badge ${initialData ? 'editing-badge' : ''}`}>
                    {initialData ? 'EDITING' : 'DRAFT'}
                  </span>
                  <select 
                    className="status-select"
                    value={status} 
                    onChange={e => setStatus(e.target.value as any)}
                    style={{ 
                      padding: '4px 12px', 
                      borderRadius: '8px', 
                      border: '1px solid #1a1a1a', 
                      fontSize: '0.75rem', 
                      fontWeight: 600,
                      background: '#000',
                      color: '#fff',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="Draft">Draft</option>
                    <option value="Sent to Client">Sent to Client</option>
                    <option value="Accepted (Booked)">Accepted (Booked)</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Abandoned">Abandoned</option>
                  </select>
                </span>
              </div>
            </div>
          </div>

          {/* Toolbar */}
          <div className="bldr-toolbar">
            <div className="toolbar-left">
              <button className="toolbar-icon-btn" title="Undo"><Undo2 size={18} /></button>
              <button className="toolbar-icon-btn" title="Redo"><Redo2 size={18} /></button>
              <span className="toolbar-divider" />
              <button className="add-day-btn" onClick={() => addFromTemplate()}>
                <Plus size={15} /> ADD DAY
              </button>
            </div>
            <div className="toolbar-search-wrap">
              <div className="toolbar-search">
                <Search size={15} className="srch-icon" />
                <input type="text" placeholder="Search itinerary..." value={search} onChange={e => setSearch(e.target.value)} />
                {search && <X size={13} className="srch-clear" onClick={() => setSearch('')} />}
              </div>
              <button className="toolbar-icon-btn"><ListFilter size={18} /></button>

              {search && (
                <div className="srch-dropdown">
                  {searchResults.length > 0 ? searchResults.map(item => (
                    <div key={item.id} className="srch-item" onClick={() => addFromTemplate(item)}>
                      <CachedImage src={item.image} alt={item.title} />
                      <div>
                        <p className="srch-name">{item.title}</p>
                        <p className="srch-meta">{item.destination} · {item.mealPlan}</p>
                      </div>
                      <Plus size={14} className="srch-plus" />
                    </div>
                  )) : (
                    <p className="srch-empty">No activities match "{search}"</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="tbl-wrap">
            {hasMounted && (
              <DndContext id="itinerary-dnd-context" sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
                <table className="bldr-table">
                  <thead>
                    <tr>
                      <th className="th-handle">#</th>
                      <th className="th-date">Date</th>
                      <th className="th-dest">Destination</th>
                      <th className="th-desc">Description</th>
                      <th className="th-acco">Accommodation</th>
                      <th className="th-act">Activity</th>
                      <th className="th-meal">Meal Plan</th>
                      <th className="th-status">Status</th>
                      <th className="th-actions"></th>
                    </tr>
                  </thead>
                  <tbody>
                    <SortableContext items={days.map(d => d.id)} strategy={verticalListSortingStrategy}>
                      {days.map(day => (
                        <SortableRow key={day.id} day={day} onEdit={setEditingDay} onRemove={removeDay} />
                      ))}
                    </SortableContext>
                  </tbody>
                </table>

                <DragOverlay>
                  {activeDay && (
                    <div className="drag-ghost">
                      <GripVertical size={14} />
                      <span className="ghost-day">Day {activeDay.dayNumber}</span>
                      <span className="ghost-act">{activeDay.activities[0]?.title || 'Activity'}</span>
                    </div>
                  )}
                </DragOverlay>
              </DndContext>
            )}

            <div className="add-day-row">
              <button className="add-day-dashed" onClick={() => addFromTemplate()}>
                <Plus size={18} /> Add Day {days.length + 1}
              </button>
            </div>
          </div>
        </section>

        {/* ── Aside ── */}
        <aside className="bldr-aside">
          <div className="side-card glass-panel cost-card clickable-card" onClick={() => setEditingCosts(true)}>
            <div className="side-hdr" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 className="side-title" style={{ margin: 0 }}>Cost Estimate</h3>
              <Pencil size={14} className="edit-icon-hint" style={{ color: '#9CA3AF' }} />
            </div>
            <div className="cost-rows">
              {costs.map((item) => (
                <div key={item.id} className="cost-row">
                  <span className="cost-label">{item.label}</span>
                  <span className="cost-val">${item.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="cost-total-block">
              <div className="cost-total-row">
                <span className="total-label">Total Estimate</span>
                <span className="total-amount">${totalCost.toLocaleString()}</span>
              </div>
              <p className="total-sub">Per person sharing (PPS)</p>
            </div>
          </div>

          <div className="side-card glass-panel lib-card">
            <h3 className="side-title">Quick Library</h3>
            <div className="lib-search">
              <Search size={14} className="lib-srch-icon" />
              <input type="text" placeholder="Search activities..." value={libSearch} onChange={e => setLibSearch(e.target.value)} />
            </div>
            <div className="cat-tabs-scroll-wrap">
              <div className="cat-tabs">
                {(['All', ...LIBRARY_CATEGORIES] as const).map(cat => (
                  <button
                    key={cat}
                    className={`cat-tab ${libCat === cat ? 'cat-active' : ''}`}
                    onClick={() => setLibCat(cat as any)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <div className="lib-list">
              {recentLoading ? (
                <p className="lib-empty" style={{ padding: '1rem 0', textAlign: 'center' }}>Loading activities...</p>
              ) : filteredFirestoreLib.length === 0 ? (
                <p className="lib-empty">
                  {firestoreLibraryItems.length === 0
                    ? 'Save an itinerary to populate the library'
                    : 'No activities match your search'}
                </p>
              ) : (
                filteredFirestoreLib.map(item => (
                  <div key={item.id} className="lib-item" onClick={() => addFromTemplate(item)}>
                    <img
                      src={item.image}
                      alt={item.title}
                      className="lib-img"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1493246507139-91e8bef99c02?w=200&h=200&fit=crop';
                      }}
                    />
                    <div className="lib-text">
                      <p className="lib-name">{item.title}</p>
                      <p className="lib-desc">{item.desc || item.destination}</p>
                    </div>
                    <button className="lib-add-btn"><Plus size={15} /></button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="side-card glass-panel lib-card recent-ops-card">
            <div className="side-hdr" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 className="side-title" style={{ margin: 0 }}>Recent Operations</h3>
              <div className="header-badge" style={{ fontSize: '0.65rem', background: '#f8f9fa', padding: '2px 8px', borderRadius: '12px', border: '1px solid #eee' }}>
                {recentItineraries.length} Total
              </div>
            </div>

            <div className="recent-ops-scroll-area">
              {recentLoading ? (
                <p className="loading-small">Loading history...</p>
              ) : recentItineraries.length === 0 ? (
                <p className="empty-small">No recent itineraries</p>
              ) : (
                <div className="recent-list-inner">
                  {recentItineraries.map((it) => (
                    <div
                      key={it.id}
                      className="lib-item recent-item"
                      onClick={() => loadRecentItinerary(it)}
                    >
                      <div className="recent-img-mini">
                        <img
                          src={it.image || 'https://images.unsplash.com/photo-1523805081730-61444927f075?w=100&h=100&fit=crop'}
                          alt=""
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1523805081730-61444927f075?w=100&h=100&fit=crop';
                          }}
                        />
                      </div>
                      <div className="lib-text">
                        <p className="lib-name">{it.name || 'Untitled'}</p>
                        <p className="lib-desc">{it.client} · {it.days} Days</p>
                      </div>
                      <Plus size={14} className="lib-add-btn" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      <style jsx global>{`
        /* ── Layout ── */
        .bldr-root {
          display: grid;
          grid-template-columns: 1fr 300px;
          gap: 1.25rem;
          min-height: calc(100vh - 180px);
          font-family: 'Inter', sans-serif;
        }
        .glass-panel {
          background: rgba(255,255,255,0.82);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255,255,255,0.4);
          box-shadow: 0 4px 24px rgba(0,0,0,0.06);
          border-radius: 14px;
        }

        /* ── Main panel ── */
        .bldr-main { display: flex; flex-direction: column; overflow: hidden; }

        .bldr-header {
          display: flex; justify-content: space-between; align-items: center;
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid rgba(0,0,0,0.06);
        }
        .title-row { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.35rem; flex-wrap: nowrap; width: 100%; }
        .bldr-title { font-family: 'Playfair Display', serif; font-size: 1.35rem; font-weight: 700; color: #111827; margin: 0; }
        .draft-badge { font-size: 0.62rem; font-weight: 800; letter-spacing: 0.05em; padding: 2px 8px; height: 24px; display: inline-flex; align-items: center; border-radius: 6px; background: rgba(0,0,0,0.05); color: #000; border: 1px solid rgba(0,0,0,0.1); text-transform: uppercase; }
        .editing-badge { background: #0018FF; color: #fff; border-color: #0018FF; }
        .meta-row { display: flex; flex-wrap: wrap; gap: 1rem; }
        .meta-item { display: flex; align-items: center; gap: 4px; font-size: 0.75rem; color: #6B7280; }
        .meta-item strong { color: #374151; font-weight: 600; }
        .bldr-title-input {
          font-family: 'Playfair Display', serif;
          font-size: 1.35rem;
          font-weight: 700;
          color: #111827;
          border: none;
          background: transparent;
          outline: none;
          padding: 2px 4px;
          border-radius: 4px;
          border-bottom: 1px solid transparent;
          width: 210px;
        }
        .bldr-title-input:focus { border-bottom-color: #C8A165; background: #fff; }
        .hdr-meta-input {
          border: none;
          background: transparent;
          outline: none;
          font-size: 0.75rem;
          color: #374151;
          font-weight: 600;
          width: 80px;
          border-bottom: 1px solid transparent;
        }
        .hdr-meta-input:focus { border-bottom-color: #C8A165; background: #fff; }
        .hdr-actions { display: flex; gap: 0.6rem; flex-shrink: 0; align-items: center; white-space: nowrap; }

        .btn-save { 
          display: flex; align-items: center; gap: 1px; padding: 0 14px; height: 24px; 
          font-size: 0.65rem; font-weight: 700; border-radius: 6px; border: 1px solid #D1D5DB; 
          background: #F3F4F6; color: #374151; cursor: pointer; transition: background 0.15s; 
          text-transform: uppercase; letter-spacing: 0.03em; white-space: nowrap;
        }
        .btn-save:hover { background: #E5E7EB; }
        .btn-ref-inline {
          padding: 0 10px;
          height: 24px;
          font-size: 0.65rem;
          color: #0018FF;
          border-color: rgba(0, 24, 255, 0.2);
          background: rgba(0, 24, 255, 0.03);
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.03em;
        }
        .btn-ref-inline:hover {
          background: #0018FF;
          color: #fff;
          border-color: #0018FF;
        }
        .btn-finalize { 
          display: flex; align-items: center; gap: 4px; padding: 0 14px; height: 24px; 
          font-size: 0.65rem; font-weight: 700; border-radius: 6px; border: none; 
          background: #000; color: #fff; cursor: pointer; 
          box-shadow: 0 2px 10px rgba(0,0,0,0.25); transition: filter 0.15s; 
          text-transform: uppercase; letter-spacing: 0.03em;
        }
        .btn-finalize:hover { filter: brightness(1.08); }

        .clickable-card { cursor: pointer; transition: transform 0.2s, box-shadow 0.2s; }
        .clickable-card:hover { transform: translateY(-2px); box-shadow: 0 6px 30px rgba(0,0,0,0.1); border-color: #C8A165; }
        .side-hdr { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
        .edit-icon-hint { color: #9CA3AF; opacity: 0; transition: opacity 0.2s; }
        .clickable-card:hover .edit-icon-hint { opacity: 1; }

        /* Toolbar */
        .bldr-toolbar { display: flex; justify-content: space-between; align-items: center; padding: 0.55rem 1.25rem; background: rgba(249,250,251,0.7); border-bottom: 1px solid rgba(0,0,0,0.05); gap: 0.75rem; }
        .toolbar-left { display: flex; align-items: center; gap: 0.35rem; }
        .toolbar-icon-btn { background: none; border: none; color: #6B7280; cursor: pointer; padding: 5px; border-radius: 6px; display: flex; align-items: center; transition: background 0.15s, color 0.15s; }
        .toolbar-icon-btn:hover { background: rgba(0,0,0,0.06); color: #374151; }
        .toolbar-divider { width: 1px; height: 18px; background: #D1D5DB; margin: 0 4px; }
        .add-day-btn { display: flex; align-items: center; gap: 4px; background: none; border: none; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.04em; color: #000; cursor: pointer; padding: 4px 6px; border-radius: 6px; text-transform: uppercase; transition: background 0.15s; }
        .add-day-btn:hover { background: rgba(0,0,0,0.1); }
        .toolbar-search-wrap { position: relative; display: flex; align-items: center; gap: 0.35rem; }
        .toolbar-search { display: flex; align-items: center; gap: 6px; background: #fff; border: 1px solid #D1D5DB; border-radius: 8px; padding: 0.38rem 0.65rem; width: 192px; transition: border-color 0.15s; }
        .toolbar-search:focus-within { border-color: #000; }
        .toolbar-search input { border: none; outline: none; font-size: 0.8rem; width: 100%; color: #374151; background: transparent; }
        .srch-icon { color: #9CA3AF; flex-shrink: 0; }
        .srch-clear { color: #9CA3AF; cursor: pointer; flex-shrink: 0; }

        .srch-dropdown { position: absolute; top: calc(100% + 8px); right: 0; width: 280px; background: #fff; border: 1px solid #E5E7EB; border-radius: 10px; box-shadow: 0 8px 24px rgba(0,0,0,0.1); z-index: 200; overflow: hidden; max-height: 260px; overflow-y: auto; }
        .srch-item { display: flex; align-items: center; gap: 0.65rem; padding: 0.55rem 0.75rem; cursor: pointer; transition: background 0.12s; }
        .srch-item:hover { background: #F9FAFB; }
        .srch-item img { width: 36px; height: 36px; border-radius: 6px; object-fit: cover; flex-shrink: 0; }
        .srch-name { font-size: 0.78rem; font-weight: 600; color: #1F2937; margin: 0; }
        .srch-meta { font-size: 0.62rem; color: #9CA3AF; margin: 0; }
        .srch-plus { color: #000; flex-shrink: 0; }
        .srch-empty { font-size: 0.75rem; color: #9CA3AF; text-align: center; padding: 1rem; margin: 0; }

        /* Table */
        .tbl-wrap { flex: 1; overflow-y: auto; }
        .bldr-table { width: 100%; border-collapse: collapse; text-align: left; }
        .bldr-table thead tr { background: #F3F4F6; position: sticky; top: 0; z-index: 10; }
        .bldr-table th { padding: 0.7rem 1rem; font-size: 0.65rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #6B7280; white-space: nowrap; }
        .th-handle { width: 44px; text-align: center; }
        .th-date { width: 110px; }
        .th-dest { width: 130px; }
        .th-desc { width: 150px; }
        .th-acco { width: 160px; }
        .th-act { width: auto; }
        .th-meal { width: 90px; }
        .th-status { width: 100px; }
        .th-actions { width: 72px; }

        .tbl-row { border-bottom: 1px solid rgba(0,0,0,0.05); transition: background 0.12s; }
        .tbl-row:hover { background: rgba(249,250,251,0.6); }
        .clickable-row { cursor: pointer; }
        .bldr-table td { padding: 0.75rem 1rem; vertical-align: middle; }
        .td-handle { color: #D1D5DB; cursor: grab; text-align: center; }
        .td-handle:active { cursor: grabbing; }

        .day-label { display: block; font-size: 0.82rem; font-weight: 700; color: #1F2937; }
        .day-sub { display: block; font-size: 0.65rem; color: #9CA3AF; margin-top: 1px; }

        .dest-select { width: 100%; background: transparent; border: none; outline: none; font-size: 0.82rem; font-weight: 500; color: #374151; cursor: pointer; padding: 0; }

        .acco-text { font-size: 0.8rem; font-weight: 700; color: #000; }

        .act-cell { display: flex; align-items: center; gap: 0.65rem; }
        .act-img { width: 40px; height: 40px; border-radius: 6px; object-fit: cover; flex-shrink: 0; box-shadow: 0 1px 4px rgba(0,0,0,0.08); }
        .act-title { font-size: 0.8rem; font-weight: 700; color: #000; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 200px; }
        .act-sub { font-size: 0.65rem; color: #9CA3AF; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 200px; }
        .more-acts { display: inline-block; font-size: 0.6rem; font-weight: 600; color: #000; background: rgba(0,0,0,0.1); padding: 1px 6px; border-radius: 4px; margin-top: 2px; }

        .meal-badge { display: inline-flex; align-items: center; padding: 2px 9px; border-radius: 4px; font-size: 0.65rem; font-weight: 700; }
        .meal-bb { background: rgba(59,130,246,0.1); color: #2563EB; }
        .meal-fb { background: rgba(249,115,22,0.1); color: #EA580C; }
        .meal-hb { background: rgba(139,92,246,0.1); color: #7C3AED; }

        .status-badge { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 20px; font-size: 0.66rem; font-weight: 600; }
        .status-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
        .status-paid { background: rgba(0,0,0,0.05); color: #000; border: 1px solid rgba(0,0,0,0.1); }
        .dot-green { background: #000; }
        .status-deposit { background: rgba(245,158,11,0.1); color: #D97706; border: 1px solid rgba(245,158,11,0.2); }
        .dot-yellow { background: #F59E0B; }
        .status-unpaid { background: rgba(107,114,128,0.1); color: #6B7280; border: 1px solid rgba(107,114,128,0.15); }
        .dot-gray { background: #9CA3AF; }

        /* Row action buttons */
        .td-actions { text-align: right; }
        .row-btn { background: none; border: none; cursor: pointer; padding: 4px 5px; border-radius: 5px; opacity: 0; transition: color 0.15s, opacity 0.15s, background 0.15s; display: inline-flex; }
        .tbl-row:hover .row-btn { opacity: 1; }
        .edit-btn { color: #9CA3AF; }
        .edit-btn:hover { color: #000; background: rgba(0,0,0,0.1); }
        .del-btn { color: #9CA3AF; }
        .del-btn:hover { color: #EF4444; background: rgba(239,68,68,0.08); }

        /* Drag overlay */
        .drag-ghost { display: flex; align-items: center; gap: 0.6rem; background: #fff; border: 2px solid #000; border-radius: 10px; padding: 0.7rem 1rem; box-shadow: 0 12px 32px rgba(0,0,0,0.15); width: 280px; font-size: 0.85rem; }
        .ghost-day { font-weight: 700; color: #1F2937; }
        .ghost-act { color: #9CA3AF; font-weight: 400; font-size: 0.75rem; }

        .add-day-row { padding: 1rem 1.5rem; }
        .add-day-dashed { width: 100%; padding: 0.75rem; border: 2px dashed #D1D5DB; background: none; border-radius: 10px; font-size: 0.82rem; font-weight: 500; color: #9CA3AF; display: flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; transition: border-color 0.15s, color 0.15s; }
        .add-day-dashed:hover { border-color: #000; color: #000; }

        /* ── Aside ── */
        .bldr-aside { display: flex; flex-direction: column; gap: 1.25rem; }
        .side-card { padding: 1.25rem; }
        .side-title { font-family: 'Playfair Display', serif; font-size: 1rem; font-weight: 600; color: #111827; margin: 0 0 1rem 0; padding-bottom: 0.6rem; border-bottom: 1px solid rgba(0,0,0,0.06); }

        .cost-rows { display: flex; flex-direction: column; gap: 0.6rem; margin-bottom: 0.75rem; }
        .cost-row { display: flex; justify-content: space-between; font-size: 0.78rem; }
        .cost-label { color: #6B7280; }
        .cost-val { color: #1F2937; font-weight: 600; }
        .cost-total-block { padding-top: 0.75rem; border-top: 1px solid rgba(0,0,0,0.07); }
        .cost-total-row { display: flex; justify-content: space-between; align-items: flex-end; }
        .total-label { font-size: 0.65rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #6B7280; }
        .total-amount { font-size: 1.55rem; font-weight: 800; color: #000; line-height: 1; }
        .total-sub { font-size: 0.62rem; color: #9CA3AF; text-align: right; margin: 0.25rem 0 0; }

        .lib-card .side-title { border-bottom: none; margin-bottom: 0.6rem; padding-bottom: 0; }
        .lib-search { display: flex; align-items: center; gap: 6px; background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px; padding: 0.38rem 0.65rem; margin-bottom: 0.65rem; }
        .lib-srch-icon { color: #9CA3AF; flex-shrink: 0; }
        .lib-search input { border: none; outline: none; background: transparent; font-size: 0.75rem; width: 100%; color: #374151; }
        .cat-tabs-scroll-wrap {
          margin-bottom: 0.75rem;
          margin-top: 0.25rem;
          position: relative;
        }
        .cat-tabs {
          display: flex;
          gap: 6px;
          overflow-x: auto;
          scrollbar-width: none;
          -ms-overflow-style: none;
          flex-wrap: nowrap;
          padding: 2px 0;
        }
        .cat-tabs::-webkit-scrollbar { display: none; }
        .cat-tab {
          flex: 0 0 auto;
          padding: 0.35rem 0.8rem;
          border-radius: 20px;
          font-size: 0.68rem;
          font-weight: 600;
          border: 1px solid #E5E7EB;
          cursor: pointer;
          background: #fff;
          color: #6B7280;
          transition: all 0.2s;
          white-space: nowrap;
        }
        .cat-tab:hover { border-color: #000; color: #000; }
        .cat-active { background: #000 !important; color: #fff !important; border-color: #000 !important; box-shadow: 0 2px 6px rgba(0,0,0,0.15); }
        .lib-list { display: flex; flex-direction: column; gap: 0.15rem; max-height: 288px; overflow-y: auto; }
        .lib-item { display: flex; align-items: flex-start; gap: 0.65rem; padding: 0.5rem 0.4rem; border-radius: 8px; cursor: pointer; transition: background 0.12s; }
        .lib-item:hover { background: #F9FAFB; }
        .lib-item:hover .lib-name { color: #000; }
        .lib-img { width: 44px; height: 44px; border-radius: 6px; object-fit: cover; flex-shrink: 0; }
        .lib-text { flex: 1; overflow: hidden; }
        .lib-name { font-size: 0.78rem; font-weight: 600; color: #1F2937; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: color 0.12s; }
        .lib-desc { font-size: 0.62rem; color: #9CA3AF; margin: 2px 0 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .lib-add-btn { background: none; border: none; color: #9CA3AF; cursor: pointer; flex-shrink: 0; padding: 2px; transition: color 0.12s; }
        .lib-item:hover .lib-add-btn { color: #000; }
        .lib-empty { font-size: 0.72rem; color: #9CA3AF; text-align: center; padding: 1rem; }
        .loading-small, .empty-small { text-align: center; padding: 1.5rem; font-size: 0.8rem; color: #666; }
        .recent-ops-scroll-area { max-height: 350px; overflow-y: auto; padding-right: 4px; }
        .recent-list-inner { display: flex; flexDirection: column; gap: 0.65rem; }
        .recent-img-mini { width: 36px; height: 36px; border-radius: 8px; overflow: hidden; flex-shrink: 0; border: 1px solid #f0f0f0; }
        .recent-img-mini img { width: 100%; height: 100%; object-fit: cover; }
        .recent-item { padding: 0.4rem; border: 1px solid transparent; }
        .recent-item:hover { border-color: #eee; background: #fff; box-shadow: 0 4px 12px rgba(0,0,0,0.03); }
        .recent-item .lib-add-btn { opacity: 0.3; }
        .recent-item:hover .lib-add-btn { opacity: 1; color: #C8A165; }

        /* Scrollbars */
        .tbl-wrap::-webkit-scrollbar, .lib-list::-webkit-scrollbar, .srch-dropdown::-webkit-scrollbar { width: 6px; }
        .tbl-wrap::-webkit-scrollbar-track, .lib-list::-webkit-scrollbar-track, .srch-dropdown::-webkit-scrollbar-track { background: transparent; }
        .tbl-wrap::-webkit-scrollbar-thumb, .lib-list::-webkit-scrollbar-thumb, .srch-dropdown::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.25); border-radius: 3px; }

        /* ═══════════════════════════════════════════
           EDIT DAY MODAL
        ═══════════════════════════════════════════ */
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(17, 24, 39, 0.55);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1.5rem;
          animation: fadeIn 0.18s ease;
        }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

        .modal-card {
          background: #fff;
          border-radius: 18px;
          width: 100%;
          max-width: 620px;
          box-shadow: 0 24px 60px rgba(0,0,0,0.2);
          display: flex;
          flex-direction: column;
          max-height: 90vh;
          overflow: hidden;
          animation: slideUp 0.2s ease;
        }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

        .modal-hdr {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1.75rem 2rem;
          border-bottom: 1px solid #F3F4F6;
          background: #fff;
        }
        .modal-hdr-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          padding-left: 2rem; /* Balance the close button */
        }
        .modal-title {
          font-family: 'Playfair Display', serif;
          font-size: 1.5rem;
          font-weight: 800;
          color: #111827;
          margin: 0;
          letter-spacing: -0.5px;
        }
        .modal-sub {
          font-size: 0.85rem;
          color: #6B7280;
          margin: 6px 0 0;
        }

        /* ── Activities Table Refinement (Modal) ── */
        .activities-section-refined {
          margin-top: 1.5rem;
          background: #fbfbfb;
          border-radius: 16px;
          padding: 1.5rem;
          border: 1px solid #f0f0f0;
        }
        .section-hdr-refined {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          margin-bottom: 1.5rem;
        }
        .section-title-group {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .section-desc {
          margin: 0;
          font-size: 0.75rem;
          color: #9CA3AF;
        }
        .btn-add-act-refined {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #000;
          color: #fff;
          border: none;
          padding: 0.5rem 1rem;
          border-radius: 8px;
          font-size: 0.75rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .btn-add-act-refined:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(0,0,0,0.15);
        }

        .acts-table-refined {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0 8px;
        }
        .acts-table-refined th {
          font-size: 0.7rem;
          font-weight: 700;
          color: #9CA3AF;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 0 1rem 0.5rem;
          text-align: left;
        }
        .act-row-refined td {
          background: #fff;
          padding: 0.75rem 1rem;
          border-top: 1px solid #f2f2f2;
          border-bottom: 1px solid #f2f2f2;
          vertical-align: top;
        }
        .act-row-refined td:first-child {
          border-left: 1px solid #f2f2f2;
          border-radius: 12px 0 0 12px;
        }
        .act-row-refined td:last-child {
          border-right: 1px solid #f2f2f2;
          border-radius: 0 12px 12px 0;
        }
        
        .act-input {
          width: 100%;
          border: none;
          background: transparent;
          outline: none;
          font-family: inherit;
          font-size: 0.85rem;
          color: #1F2937;
        }
        .time-fld { font-weight: 700; color: #000; }
        .activity-fld { font-weight: 600; }
        .notes-fld { font-size: 0.8rem; color: #6B7280; resize: none; min-height: 24px; line-height: 1.4; }
        
        .col-time-hdr, .col-time { width: 110px; }
        .col-act-hdr, .col-act { width: 180px; }
        .col-notes-hdr, .col-notes { flex: 1; }
        .col-tags-hdr, .col-tags { width: 140px; }
        .col-action-hdr, .col-remove { width: 44px; text-align: center; }

        .btn-del-act {
          background: #fdf2f2;
          color: #ef4444;
          border: 1px solid #fee2e2;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-del-act:hover {
          background: #ef4444;
          color: #fff;
          border-color: #ef4444;
        }

        .empty-activities-refined {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 3rem 1rem;
          background: #fff;
          border-radius: 12px;
          border: 1px dashed #e2e8f0;
          text-align: center;
          gap: 1rem;
        }
        .empty-icon {
          width: 48px;
          height: 48px;
          background: #f8fafc;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #cbd5e1;
        }
        .empty-activities-refined p {
          margin: 0;
          font-size: 0.85rem;
          color: #64748b;
          max-width: 240px;
        }
        .btn-add-initial {
          background: #000;
          color: #fff;
          border: none;
          padding: 0.6rem 1.25rem;
          border-radius: 8px;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
        }
        .modal-close {
          background: #F3F4F6; border: none; cursor: pointer; padding: 6px; border-radius: 8px;
          color: #6B7280; display: flex; align-items: center; flex-shrink: 0;
          transition: background 0.15s, color 0.15s;
        }
        .modal-close:hover { background: #E5E7EB; color: #374151; }

        .modal-body {
          padding: 1.5rem 1.75rem;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 1.1rem;
          flex: 1;
        }

        /* Image preview row */
        .img-preview-row { display: flex; gap: 1rem; align-items: flex-start; }
        .img-thumb-wrap { flex-shrink: 0; }
        .modal-img-preview { width: 72px; height: 72px; border-radius: 10px; object-fit: cover; border: 2px solid #E5E7EB; }
        .img-placeholder { width: 72px; height: 72px; border-radius: 10px; background: #F3F4F6; display: flex; align-items: center; justify-content: center; color: #D1D5DB; border: 2px dashed #E5E7EB; }
        .field-hint { font-size: 0.62rem; color: #9CA3AF; margin-top: 4px; display: block; }
        
        .btn-upload {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 0.5rem 0.9rem; border-radius: 8px;
          background: #f8fafc; border: 1px solid #e2e8f0;
          color: #475569; font-size: 0.75rem; font-weight: 600;
          cursor: pointer; transition: all 0.2s;
        }
        .btn-upload:hover { background: #f1f5f9; border-color: #cbd5e1; color: #1e293b; }
        
        .btn-remove-img {
          display: flex; align-items: center; justify-content: center;
          padding: 0 10px; border-radius: 8px; border: 1px solid #fee2e2;
          background: #fff; color: #ef4444; cursor: pointer; transition: all 0.2s;
        }
        .btn-remove-img:hover { background: #fef2f2; border-color: #fca5a5; }

        /* Form grid */
        .modal-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem 1.25rem; }

        .field-group { display: flex; flex-direction: column; gap: 5px; }
        .field-label { font-size: 0.7rem; font-weight: 700; color: #374151; text-transform: uppercase; letter-spacing: 0.05em; }
        .field-input {
          padding: 0.5rem 0.75rem;
          border: 1px solid #E5E7EB;
          border-radius: 8px;
          font-size: 0.85rem;
          color: #1F2937;
          font-family: 'Inter', sans-serif;
          outline: none;
          transition: border-color 0.15s;
          background: #fff;
        }
        .field-input:focus { border-color: #000; box-shadow: 0 0 0 3px rgba(0,0,0,0.08); }
        .field-readonly { background: #F9FAFB; color: #9CA3AF; cursor: not-allowed; }
        .field-textarea { resize: vertical; min-height: 80px; line-height: 1.5; }

        /* Toggle button groups */
        .toggle-group { display: flex; gap: 0.4rem; flex-wrap: wrap; }
        .toggle-btn {
          padding: 0.35rem 0.85rem;
          border-radius: 20px;
          font-size: 0.72rem;
          font-weight: 600;
          border: 1.5px solid #E5E7EB;
          background: #fff;
          color: #6B7280;
          cursor: pointer;
          transition: all 0.15s;
        }
        .toggle-btn:hover { border-color: #000; color: #000; }
        .toggle-active { background: #000 !important; color: #fff !important; border-color: #000 !important; }

        /* Status-specific toggle hover colours */
        .toggle-status-paid:hover { border-color: #000; color: #000; }
        .toggle-status-deposit:hover { border-color: #000; color: #000; }
        .toggle-status-unpaid:hover { border-color: #000; color: #000; }

        /* Icon Picker Styles */
        .icon-picker-root { position: relative; width: 100%; }
        .icon-picker-trigger {
          width: 100%; padding: 0.65rem 1rem; background: #fff; border: 1.5px solid #E5E7EB;
          border-radius: 10px; font-size: 0.85rem; font-weight: 600; color: #1f2937;
          display: flex; align-items: center; justify-content: space-between; cursor: pointer;
          transition: all 0.2s;
        }
        .icon-picker-trigger:hover { border-color: #000; }
        .icon-picker-count { font-size: 0.7rem; color: #9ca3af; background: #f3f4f6; padding: 2px 8px; border-radius: 12px; }
        
        .icon-picker-preview { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
        .icon-preview-chip {
          display: flex; align-items: center; gap: 6px; background: #000; color: #fff;
          padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 600;
          cursor: pointer; transition: transform 0.2s;
        }
        .icon-preview-chip:hover { transform: scale(1.05); }

        .icon-picker-dropdown {
          position: absolute; top: calc(100% + 8px); left: 0; right: 0; background: #fff;
          border-radius: 14px; box-shadow: 0 15px 40px rgba(0,0,0,0.2); z-index: 1100;
          border: 1px solid #e5e7eb; overflow: hidden; display: flex; flex-direction: column;
          max-height: 400px; animation: slideUp 0.2s ease;
        }
        .icon-picker-search { display: flex; align-items: center; gap: 10px; padding: 1rem; border-bottom: 1px solid #f3f4f6; }
        .icon-picker-search input { flex: 1; border: none; outline: none; font-size: 0.9rem; }
        
        .icon-picker-cats {
          display: flex; gap: 6px; overflow-x: auto; padding: 0.75rem 1rem; background: #f9fafb;
          border-bottom: 1px solid #f3f4f6; scrollbar-width: none;
        }
        .ip-cat-btn {
          flex-shrink: 0; padding: 4px 12px; border-radius: 20px; font-size: 0.7rem; font-weight: 700;
          border: 1px solid #e5e7eb; background: #fff; color: #6b7280; cursor: pointer;
        }
        .ip-cat-btn.active { background: #000; color: #fff; border-color: #000; }

        .icon-picker-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
          gap: 1px; background: #f3f4f6; overflow-y: auto;
        }
        .ip-icon-btn {
          display: flex; flex-direction: column; align-items: center; gap: 6px;
          background: #fff; border: none; padding: 0.75rem 0.5rem; cursor: pointer;
          transition: background 0.15s; position: relative;
        }
        .ip-icon-btn:hover { background: #f9fafb; color: #000; }
        .ip-icon-btn.selected { background: #fff; color: #000; }
        .ip-icon-btn.selected::after {
          content: ''; position: absolute; inset: 4px; border: 2px solid #000; border-radius: 8px;
        }
        .ip-emoji { font-size: 1.25rem; }
        .ip-label { font-size: 0.6rem; font-weight: 700; color: #6b7280; text-align: center; }
        .ip-icon-btn.selected .ip-label { color: #000; }
        .ip-check { position: absolute; top: 8px; right: 8px; color: #000; }

        /* Tag Input Styles */
        .dest-tag-input-root { display: flex; flex-direction: column; gap: 10px; }
        .dest-tag-list { display: flex; flex-wrap: wrap; gap: 6px; }
        .dest-tag-pill {
          display: flex; align-items: center; gap: 6px; background: #000; color: #fff;
          padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700;
        }
        .dest-tag-pill button { background: none; border: none; color: #fff; cursor: pointer; opacity: 0.7; }
        .dest-tag-pill button:hover { opacity: 1; }
        .dest-tag-input-row { display: flex; gap: 8px; }
        .dest-tag-add-btn {
          background: #000; color: #fff; border: none; border-radius: 8px;
          width: 36px; height: 36px; display: flex; align-items: center;
          justify-content: center; font-size: 1.25rem; cursor: pointer;
        }

        .modal-footer {
          display: flex; justify-content: flex-end; gap: 0.75rem;
          padding: 1.1rem 1.75rem;
          border-top: 1px solid #F3F4F6;
          background: #FAFAFA;
          border-radius: 0 0 18px 18px;
        }
        .modal-btn-cancel {
          padding: 0.5rem 1.1rem;
          border-radius: 8px;
          border: 1px solid #D1D5DB;
          background: #fff;
          font-size: 0.82rem;
          font-weight: 500;
          color: #6B7280;
          cursor: pointer;
          transition: background 0.15s;
        }
        .modal-btn-cancel:hover { background: #F3F4F6; }
        .modal-btn-save {
          display: flex; align-items: center; gap: 6px;
          padding: 0.5rem 1.25rem;
          border-radius: 8px;
          border: none;
          background: #000;
          font-size: 0.82rem;
          font-weight: 600;
          color: #fff;
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(0,0,0,0.2);
          transition: filter 0.15s;
        }
        .modal-btn-save:hover { filter: brightness(1.08); }

        /* Tag Selector */
        .tag-sel-root { position: relative; width: 130px; }
        .tag-sel-trigger {
          width: 100%;
          padding: 0.4rem 0.65rem;
          background: #fff;
          border: 1px solid #E5E7EB;
          border-radius: 8px;
          font-size: 0.72rem;
          font-weight: 600;
          color: #374151;
          display: flex;
          align-items: center;
          justify-content: space-between;
          cursor: pointer;
          transition: all 0.15s;
          outline: none;
        }
        .tag-sel-trigger:hover, .tag-sel-trigger:focus { border-color: #000; }
        .tag-sel-arrow { transition: transform 0.2s; color: #9CA3AF; flex-shrink: 0; }
        .tag-sel-arrow.open { transform: rotate(180deg); }
        .tag-sel-dropdown {
          position: absolute;
          top: calc(100% + 4px);
          left: 0;
          width: 180px;
          background: #fff;
          border-radius: 10px;
          box-shadow: 0 10px 25px rgba(0,0,0,0.15);
          z-index: 100;
          border: 1px solid #F3F4F6;
          overflow: hidden;
          animation: slideDown 0.15s ease;
        }
        @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        .tag-sel-list { max-height: 200px; overflow-y: auto; padding: 4px; }
        .tag-sel-list::-webkit-scrollbar { width: 4px; }
        .tag-sel-list::-webkit-scrollbar-thumb { background: #E5E7EB; border-radius: 10px; }
        .tag-sel-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 10px;
          border-radius: 6px;
          font-size: 0.7rem;
          color: #4B5563;
          cursor: pointer;
          transition: background 0.12s;
        }
        .tag-sel-item:hover { background: #F9FAFB; color: #000; }
        .tag-sel-item.selected { background: rgba(0,0,0,0.04); color: #000; font-weight: 700; }
        .tag-sel-check {
          width: 14px;
          height: 14px;
          border-radius: 3px;
          border: 1px solid #D1D5DB;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.12s;
          flex-shrink: 0;
        }
        .tag-sel-item.selected .tag-sel-check { background: #000; border-color: #000; color: #fff; }

        /* Activities Section In Modal */
        .activities-section {
          margin-top: 0.5rem;
          padding-top: 1.25rem;
          border-top: 1px solid #F3F4F6;
        }
        .section-hdr {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
        }
        .btn-add-act {
          display: flex; align-items: center; gap: 4px;
          background: #0f172a; color: #fff;
          border: none; padding: 0.4rem 0.8rem;
          border-radius: 6px; font-size: 0.75rem;
          font-weight: 600; cursor: pointer;
        }
        .activities-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        .act-row {
          display: flex;
          gap: 0.75rem;
          align-items: center;
        }
        .act-hdr {
          font-size: 0.65rem;
          font-weight: 700;
          color: #9CA3AF;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 0 0.5rem;
        }
        .col-time { width: 100px; }
        .col-act { flex: 1.5; }
        .col-notes { flex: 2; }
        .col-tags { flex: 1; }
        .col-remove { width: 30px; }
        
        .lib-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
        .lib-tag { font-size: 0.55rem; font-weight: 600; color: #6B7280; background: #F3F4F6; padding: 1px 4px; border-radius: 3px; }
        .btn-remove-act {
          background: none; border: none; color: #9CA3AF;
          cursor: pointer; padding: 6px; border-radius: 6px;
          display: flex; align-items: center; justify-content: center;
        }
        .btn-remove-act:hover { color: #EF4444; background: rgba(239,68,68,0.08); }

        .act-title-row { display: flex; align-items: center; gap: 8px; }
        .time-badge { font-size: 0.65rem; font-weight: 700; background: #0f172a; color: #fff; padding: 2px 6px; border-radius: 4px; flex-shrink: 0; }
        .empty-activities {
          text-align: center; padding: 1.5rem; color: #9CA3AF;
          font-size: 0.8rem; font-style: italic; background: #F9FAFB;
          border-radius: 10px; border: 1px dashed #E5E7EB;
        }

        @media (max-width: 1100px) {
          .bldr-root { grid-template-columns: 1fr; }
          .bldr-aside { flex-direction: row; }
          .bldr-aside > div { flex: 1; }
        }
        @media (max-width: 720px) {
          .bldr-aside { flex-direction: column; }
          .modal-grid { grid-template-columns: 1fr; }
          .act-title, .act-sub { max-width: 130px; }
        }
        /* ── react-datepicker custom styling ── */
        .react-datepicker-wrapper {
          display: inline-block;
          width: 100%;
        }
        .react-datepicker {
          font-family: 'Inter', sans-serif !important;
          border: 1px solid #E5E7EB !important;
          border-radius: 12px !important;
          box-shadow: 0 10px 25px rgba(0,0,0,0.1) !important;
          background-color: #fff !important;
        }
        .react-datepicker__header {
          background-color: #F9FAFB !important;
          border-bottom: 1px solid #E5E7EB !important;
          border-top-left-radius: 12px !important;
          border-top-right-radius: 12px !important;
          padding-top: 12px !important;
        }
        .react-datepicker__current-month {
          font-weight: 700 !important;
          color: #111827 !important;
          font-size: 0.9rem !important;
          margin-bottom: 8px !important;
        }
        .react-datepicker__day-name {
          color: #6B7280 !important;
          font-weight: 600 !important;
          width: 2.2rem !important;
          line-height: 2.2rem !important;
          margin: 0.166rem !important;
        }
        .react-datepicker__day {
          color: #374151 !important;
          width: 2.2rem !important;
          line-height: 2.2rem !important;
          margin: 0.166rem !important;
          border-radius: 8px !important;
          font-size: 0.82rem !important;
          transition: all 0.15s ease !important;
        }
        .react-datepicker__day:hover {
          background-color: #F3F4F6 !important;
          color: #000 !important;
        }
        .react-datepicker__day--selected {
          background-color: #000 !important;
          color: #fff !important;
          font-weight: 700 !important;
        }
        .react-datepicker__day--selected:hover {
          background-color: #111827 !important;
          color: #fff !important;
        }
        .react-datepicker__day--keyboard-selected {
          background-color: #F3F4F6 !important;
          color: #000 !important;
        }
        .react-datepicker__day--today {
          font-weight: 700 !important;
          border: 1px solid #E5E7EB !important;
        }
        .react-datepicker__day--outside-month {
          color: #D1D5DB !important;
        }
        .react-datepicker__navigation {
          top: 14px !important;
        }
        .react-datepicker__navigation-icon::before {
          border-color: #9CA3AF !important;
          border-width: 2px 2px 0 0 !important;
        }
        .react-datepicker__navigation:hover *::before {
          border-color: #374151 !important;
        }
        .react-datepicker__month-select,
        .react-datepicker__year-select {
          padding: 4px 8px !important;
          border-radius: 6px !important;
          border: 1px solid #E5E7EB !important;
          font-size: 0.78rem !important;
          font-weight: 600 !important;
          color: #374151 !important;
          background-color: #fff !important;
          outline: none !important;
          cursor: pointer !important;
          transition: border-color 0.15s ease !important;
          margin: 0 2px !important;
        }
        .react-datepicker__month-select:focus,
        .react-datepicker__year-select:focus {
          border-color: #000 !important;
        }
      `}</style>
    </>
  );
}
