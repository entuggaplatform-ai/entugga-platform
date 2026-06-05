"use client";

import React, { useState, useRef, useMemo, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { format, parse, isValid } from 'date-fns';
import { useNotification } from '@/context/NotificationContext';
import { itineraryDB, userDB } from '@/utils/db';
import { db } from '@/utils/firebase';
import { collection, doc, setDoc, getDocs, query, where } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '@/utils/firebase';
import { useAuth } from '@/context/AuthContext';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

import {
    Search,
    Plus,
    Calendar,
    User,
    Mail,
    Bell,
    MoreHorizontal,
    Plane,
    Clock,
    Filter,
    FileText,
    Edit,
    Eye,
    X,
    Save,
    DollarSign,
    MapPin,
    Users,
    Bed,
    CreditCard,
    CheckCircle,
    Trash2,
    Download,
    Map as MapIcon
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────
interface Guest { type: string; initials: string; bg: string; }
interface Activity {
    name: string;
    place: string;
    time: string;
    day: number;
}

interface Reservation {
    uid: string; // Unique internal ID for React keys and identification
    id: string; status: string; statusColor: string; borderColor: string;
    dates: string; agent: string; guests: Guest[]; extraGuests: number;
    totalPax: number; accommodations: string[]; lodge: string;
    paymentStatus: string; paymentColor: string; paymentBg: string; amount: string;
    actions: string[]; request?: string; requestDetail?: string;
    guestNames?: string; notes?: string;
    guestEmail?: string; // Contact email for client communication
    startDate?: string; endDate?: string;
    dailyActivities?: Activity[];
    itineraryId?: string;
    // Analytics & Telemetry Fields
    leadSource?: 'WhatsApp' | 'Referral' | 'Website' | 'Social Media' | 'Direct' | 'Other';
    probability?: number; // 0-100
    statusHistory?: { status: string; timestamp: string; note: string }[];
    createdAt?: string; // ISO timestamp for dashboard analytics
}

const safeDate = (dateStr: string | undefined | null) => {
    if (!dateStr || typeof dateStr !== 'string') return null;
    try {
        const parsed = parse(dateStr, 'yyyy-MM-dd', new Date());
        if (isValid(parsed)) return parsed;
        const d = new Date(dateStr);
        return isNaN(d.getTime()) ? null : d;
    } catch(e) {
        return null;
    }
};

interface ItineraryReservation {
    id: string; // Internal unique ID
    itineraryId: string;
    itemName: string;
    status: 'Fully Reserved' | 'Pending' | 'Not Reserved';
    paymentStatus: 'Paid' | 'Unpaid' | 'Partial';
    unitCost: number;
    quantity: number;
    amount: number; // unitCost * quantity
    trackingEmailLink?: string;
    receiptDocs?: { name: string; url: string }[]; // Array for multi-doc support
    receiptDoc?: string; // Legacy field for single upload compatibility
    notes?: string;
}

// ─── Color Maps ───────────────────────────────────────────
const STATUS_COLORS: Record<string, { color: string; border: string }> = {
    'Confirmed': { color: '#d97706', border: '#d97706' },
    'Pending Deposit': { color: '#eab308', border: '#facc15' },
    'New Inquiry': { color: '#2563eb', border: '#3b82f6' },
    'Partially Paid': { color: '#ea580c', border: '#fb923c' },
    'Cancelled': { color: '#ef4444', border: '#ef4444' },
    'Completed': { color: '#10b981', border: '#10b981' },
};
const PAYMENT_COLORS: Record<string, { color: string; bg: string }> = {
    'Paid All': { color: '#10b981', bg: '#dcfce7' },
    'Not Paid': { color: '#eab308', bg: '#fef9c3' },
    'Paid Half': { color: '#ea580c', bg: '#fff7ed' },
    'Needs Quote': { color: '#6b7280', bg: '#f3f4f6' },
};
const AVATAR_COLORS = ['#a855f7', '#ec4899', '#14b8a6', '#6366f1', '#0ea5e9', '#f97316', '#10b981', '#1e293b'];

const parseTimeToMinutes = (timeStr: string) => {
    const match = timeStr.match(/(\d+):?(\d+)?\s*(AM|PM)?/i);
    if (!match) return 0;
    let hours = parseInt(match[1]);
    let mins = match[2] ? parseInt(match[2]) : 0;
    const period = match[3];
    if (period && period.toUpperCase() === 'PM' && hours < 12) hours += 12;
    if (period && period.toUpperCase() === 'AM' && hours === 12) hours = 0;
    return hours * 60 + mins;
};

// ─── ID Generator ─────────────────────────────────────────
function generateId() {
    const num = Math.floor(100000 + Math.random() * 900000);
    const suffix = String.fromCharCode(65 + Math.floor(Math.random() * 26)) + Math.floor(1 + Math.random() * 9);
    return `ESU-${num}-${suffix}`;
}

// ─── Accommodation Slot Type ──────────────────────────────
interface AccomSlot { lodge: string; roomTypes: string; }

// ─── Helpers to extract itinerary data ────────────────────
function extractDayGroupsFromItinerary(itin: any): { day: number; activities: { name: string; place: string; time: string }[] }[] {
    // Try to read from fullData.days (the rich format)
    const fullDays: any[] = itin?.fullData?.days || [];
    if (fullDays.length > 0) {
        return fullDays.map((d: any, idx: number) => ({
            day: idx + 1,
            activities: (d.items || []).map((item: any) => ({
                name: item.activity || item.title || '',
                place: item.notes || '',
                time: item.time || '',
            }))
        })).filter(dg => dg.activities.length > 0);
    }
    return [{ day: 1, activities: [{ name: '', place: '', time: '' }] }];
}

function extractAccomSlotsFromItinerary(itin: any): AccomSlot[] {
    // Read raw days from the saved itinerary for accommodationName
    const rawDays: any[] = itin?.rawDays || [];
    if (rawDays.length > 0) {
        const seen = new Set<string>();
        const slots: AccomSlot[] = [];
        rawDays.forEach((d: any) => {
            const name = d.accommodationName || '';
            if (name && name !== 'Select Accommodation' && !seen.has(name)) {
                seen.add(name);
                slots.push({ lodge: name, roomTypes: d.mealPlan || '' });
            }
        });
        if (slots.length > 0) return slots;
    }
    return [{ lodge: '', roomTypes: '' }];
}

// ═══════════════════════════════════════════════════════════
// NEW BOOKING MODAL
// ═══════════════════════════════════════════════════════════
function NewBookingModal({ onClose, onSave, properties, itineraries }: { onClose: () => void; onSave: (r: Reservation) => void; properties: any[]; itineraries: any[] }) {
    const [form, setForm] = useState({
        guestNames: '',
        guestEmail: '',
        totalPax: '1',
        startDate: '',
        endDate: '',
        agent: '',
        status: 'New Inquiry',
        paymentStatus: 'Not Paid',
        amount: '',
        request: '',
        requestDetail: '',
        notes: '',
        itineraryId: '',
        leadSource: 'WhatsApp' as any,
        probability: '50',
    });
    const [accomSlots, setAccomSlots] = useState<AccomSlot[]>([{ lodge: '', roomTypes: '' }]);
    const [dayGroups, setDayGroups] = useState<{ day: number; activities: { name: string; place: string; time: string }[] }[]>([
        { day: 1, activities: [{ name: '', place: '', time: '' }] }
    ]);

    const addDay = () => {
        const nextDay = dayGroups.length > 0 ? dayGroups[dayGroups.length - 1].day + 1 : 1;
        setDayGroups([...dayGroups, { day: nextDay, activities: [{ name: '', place: '', time: '' }] }]);
    };
    const removeDay = (dayIndex: number) => setDayGroups(dayGroups.filter((_, i) => i !== dayIndex));
    const addActivityToDay = (dayIndex: number) => {
        const updated = [...dayGroups];
        updated[dayIndex] = { ...updated[dayIndex], activities: [...updated[dayIndex].activities, { name: '', place: '', time: '' }] };
        setDayGroups(updated);
    };
    const removeActivityFromDay = (dayIndex: number, actIndex: number) => {
        const updated = [...dayGroups];
        updated[dayIndex] = { ...updated[dayIndex], activities: updated[dayIndex].activities.filter((_, i) => i !== actIndex) };
        setDayGroups(updated);
    };
    const updateDayActivity = (dayIndex: number, actIndex: number, k: string, v: string) => {
        const updated = [...dayGroups];
        updated[dayIndex] = { ...updated[dayIndex], activities: updated[dayIndex].activities.map((a, i) => i === actIndex ? { ...a, [k]: v } : a) };
        setDayGroups(updated);
    };

    const addAccomSlot = () => setAccomSlots(prev => [...prev, { lodge: '', roomTypes: '' }]);
    const removeAccomSlot = (idx: number) => setAccomSlots(prev => prev.filter((_, i) => i !== idx));
    const updateAccomSlot = (idx: number, field: 'lodge' | 'roomTypes', val: string) =>
        setAccomSlots(prev => prev.map((s, i) => i === idx ? { ...s, [field]: val } : s));

    const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const names = form.guestNames.split(',').map(n => n.trim()).filter(Boolean);
        const guests: Guest[] = names.slice(0, 3).map((n, i) => ({
            type: 'initials',
            initials: n.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2),
            bg: AVATAR_COLORS[i % AVATAR_COLORS.length],
        }));
        const sc = STATUS_COLORS[form.status] || STATUS_COLORS['New Inquiry'];
        const pc = PAYMENT_COLORS[form.paymentStatus] || PAYMENT_COLORS['Not Paid'];

        // Serialize accommodation slots → existing fields for backwards compat
        const filledSlots = accomSlots.filter(s => s.lodge.trim() !== '');
        const accoms = filledSlots.flatMap(s => s.roomTypes ? [s.roomTypes] : []);
        const primaryLodge = filledSlots[0]?.lodge || '';

        let startFmt = '';
        if (form.startDate) {
            const d = new Date(form.startDate);
            if (!isNaN(d.getTime())) startFmt = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        }
        let endFmt = '';
        if (form.endDate) {
            const d = new Date(form.endDate);
            if (!isNaN(d.getTime())) endFmt = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        }

        let actions = ['email', 'manage'];
        if (form.status === 'New Inquiry') actions = ['quote', 'details'];
        if (form.paymentStatus === 'Not Paid') actions = ['remind', 'details'];
        if (form.paymentStatus === 'Paid Half') actions = ['invoice', 'view'];
        if (form.status === 'Confirmed') actions.push('start_trip');

        const selectedItin = itineraries?.find(it => it.id === form.itineraryId);
        const res: Reservation = {
            uid: Math.random().toString(36).substr(2, 9) + '-' + Date.now().toString(36),
            id: selectedItin ? selectedItin.code : generateId(),
            status: form.status,
            statusColor: sc.color,
            borderColor: sc.border,
            dates: `${startFmt} - ${endFmt}`,
            agent: form.agent || 'Unassigned',
            guests,
            extraGuests: Math.max(0, parseInt(form.totalPax) - guests.length),
            totalPax: parseInt(form.totalPax) || 1,
            accommodations: accoms,
            lodge: primaryLodge,
            paymentStatus: form.paymentStatus,
            paymentColor: pc.color,
            paymentBg: pc.bg,
            amount: form.amount || 'TBD',
            actions,
            request: form.request || '',
            requestDetail: form.requestDetail || '',
            guestNames: form.guestNames,
            guestEmail: form.guestEmail,
            notes: form.notes,
            startDate: form.startDate,
            endDate: form.endDate,
            dailyActivities: dayGroups.flatMap(dg => dg.activities.filter(a => a.name.trim() !== '').map(a => ({ ...a, day: dg.day }))),
            itineraryId: form.itineraryId || '',
            // Analytics
            leadSource: form.leadSource,
            probability: parseInt(form.probability) || 50,
            statusHistory: [
                { status: form.status, timestamp: new Date().toISOString(), note: 'Booking Created' }
            ]
        };
        onSave(res);
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-panel" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <div className="modal-header-left">
                        <div className="modal-icon-box"><Plus size={20} /></div>
                        <div>
                            <h2>New Booking</h2>
                            <p>Create a new safari reservation</p>
                        </div>
                    </div>
                    <button className="modal-close" onClick={onClose}><X size={20} /></button>
                </div>
                <form onSubmit={handleSubmit} className="modal-form">
                    <div className="modal-body">
                        {/* Section: Guest Info */}
                        <div className="form-section">
                            <h4><Users size={15} /> Guest Information</h4>
                            <div className="form-grid">
                                <div className="form-group span-2">
                                    <label>Guest Names <span className="hint">(comma separated)</span></label>
                                    <input value={form.guestNames} onChange={e => set('guestNames', e.target.value)} placeholder="John Doe, Alice Smith" required />
                                </div>
                                <div className="form-group">
                                    <label>Guest Email</label>
                                    <input type="email" value={form.guestEmail} onChange={e => set('guestEmail', e.target.value)} placeholder="john@example.com" />
                                </div>
                                <div className="form-group">
                                    <label>Total Pax</label>
                                    <input type="number" min="1" value={form.totalPax} onChange={e => set('totalPax', e.target.value)} required />
                                </div>
                            </div>
                        </div>

                        <div className="form-section">
                            <h4><Calendar size={15} /> Trip Details</h4>
                            <div className="form-grid">
                                <div className="form-group span-2">
                                    <label>Link Stored Itinerary <span className="hint">(Search by ESU Code or Name)</span></label>
                                    <select value={form.itineraryId} onChange={e => {
                                        const val = e.target.value;
                                        set('itineraryId', val);
                                        const it = itineraries.find(i => i.id === val);
                                        if (it) {
                                            // Auto-populate dates from itinerary's per-day dates
                                            const itinDays = it.fullData?.days || [];
                                            const firstDayDate = itinDays[0]?.date || it.fullData?.departure || it.date || '';
                                            const lastDayDate = itinDays.length > 0 ? (itinDays[itinDays.length - 1]?.date || it.fullData?.arrival || '') : '';
                                            if (firstDayDate) {
                                                const d = new Date(firstDayDate);
                                                if (!isNaN(d.getTime())) set('startDate', format(d, 'yyyy-MM-dd'));
                                            }
                                            if (lastDayDate) {
                                                const d = new Date(lastDayDate);
                                                if (!isNaN(d.getTime())) set('endDate', format(d, 'yyyy-MM-dd'));
                                            }
                                            if (it.guests) set('totalPax', String(it.guests));
                                            // Auto-populate activities from itinerary
                                            const groups = extractDayGroupsFromItinerary(it);
                                            if (groups.length > 0) setDayGroups(groups);
                                            // Auto-populate accommodation slots from itinerary
                                            const slots = extractAccomSlotsFromItinerary(it);
                                            setAccomSlots(slots);
                                        } else {
                                            // Reset to defaults when clearing itinerary
                                            setAccomSlots([{ lodge: '', roomTypes: '' }]);
                                        }
                                    }}>
                                        <option value="">-- No Itinerary Linked --</option>
                                        {itineraries.map(it => (
                                            <option key={it.id} value={it.id}>{it.code} - {it.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Start Date</label>
                                    <DatePicker
                                        selected={safeDate(form.startDate)}
                                        onChange={(date: Date | null) => set('startDate', date ? format(date, 'yyyy-MM-dd') : '')}
                                        dateFormat="yyyy-MM-dd"
                                        className="field-input w-full"
                                        placeholderText="Select start date"
                                        required
                                        autoComplete="off"
                                    />
                                </div>
                                <div className="form-group">
                                    <label>End Date</label>
                                    <DatePicker
                                        selected={safeDate(form.endDate)}
                                        onChange={(date: Date | null) => set('endDate', date ? format(date, 'yyyy-MM-dd') : '')}
                                        dateFormat="yyyy-MM-dd"
                                        className="field-input w-full"
                                        placeholderText="Select end date"
                                        required
                                        autoComplete="off"
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Assigned Agent</label>
                                    <input value={form.agent} onChange={e => set('agent', e.target.value)} placeholder="Agent name" />
                                </div>
                            </div>
                        </div>

                        {/* Section: Booking Status */}
                        <div className="form-section">
                            <h4><CheckCircle size={15} /> Booking Status</h4>
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Reservation Status</label>
                                    <select value={form.status} onChange={e => set('status', e.target.value)}>
                                        <option>New Inquiry</option>
                                        <option>Confirmed</option>
                                        <option>Pending Deposit</option>
                                        <option>Partially Paid</option>
                                        <option>Completed</option>
                                        <option>Cancelled</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Payment Status</label>
                                    <select value={form.paymentStatus} onChange={e => set('paymentStatus', e.target.value)}>
                                        <option>Not Paid</option>
                                        <option>Paid Half</option>
                                        <option>Paid All</option>
                                        <option>Needs Quote</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Amount</label>
                                    <input value={form.amount} onChange={e => set('amount', e.target.value)} placeholder="4,250.00" />
                                </div>
                                <div className="form-group">
                                    <label>Lead Source</label>
                                    <select value={form.leadSource} onChange={e => set('leadSource', e.target.value)}>
                                        <option value="WhatsApp">WhatsApp</option>
                                        <option value="Referral">Referral</option>
                                        <option value="Website">Website</option>
                                        <option value="Social Media">Social Media</option>
                                        <option value="Direct">Direct</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Closing Probability ({form.probability}%)</label>
                                    <input type="range" min="0" max="100" value={form.probability} onChange={e => set('probability', e.target.value)} style={{ padding: 0, width: '100%', cursor: 'pointer' }} />
                                </div>
                            </div>
                        </div>

                        {/* Section: Accommodation — Multi-Slot */}
                        <div className="form-section">
                            <div className="accom-section-hdr">
                                <h4><Bed size={15} /> Accommodations</h4>
                                <button type="button" className="btn-add-accom-slot" onClick={addAccomSlot}>
                                    <Plus size={13} /> Add Accommodation
                                </button>
                            </div>
                            {form.itineraryId && (
                                <div className="itin-import-badge">
                                    <MapIcon size={12} /> Accommodations imported from linked itinerary — edit freely
                                </div>
                            )}
                                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {accomSlots.map((slot, idx) => (
                                    <div key={idx} style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '1.25rem' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <div style={{ width: '24px', height: '24px', background: '#111827', color: '#fff', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800 }}>{idx + 1}</div>
                                                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#111827' }}>Accommodation</span>
                                            </div>
                                            {accomSlots.length > 1 && (
                                                <button type="button" onClick={() => removeAccomSlot(idx)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px', display: 'flex' }}>
                                                    <Trash2 size={16} />
                                                </button>
                                            )}
                                        </div>
                                        <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                                            <div className="form-group">
                                                <label style={{ fontSize: '0.7rem', fontWeight: 800, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px', display: 'block' }}>Lodge / Camp</label>
                                                <select className="field-input" value={slot.lodge} onChange={e => updateAccomSlot(idx, 'lodge', e.target.value)} style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.85rem', background: '#fff' }}>
                                                    <option value="">— Select —</option>
                                                    {properties.map(p => (
                                                        <option key={p.id} value={p.name}>{p.name}</option>
                                                    ))}
                                                    {slot.lodge && !properties.find(p => p.name === slot.lodge) && (
                                                        <option value={slot.lodge}>{slot.lodge}</option>
                                                    )}
                                                </select>
                                            </div>
                                            <div className="form-group">
                                                <label style={{ fontSize: '0.7rem', fontWeight: 800, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px', display: 'block' }}>Room & Meal Plan</label>
                                                <input className="field-input" value={slot.roomTypes} onChange={e => updateAccomSlot(idx, 'roomTypes', e.target.value)} placeholder="e.g. 2 Dbl, FB" style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.85rem' }} />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="form-section">
                            <h4><FileText size={15} /> Additional Details</h4>
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Request Type (optional)</label>
                                    <input value={form.request} onChange={e => set('request', e.target.value)} placeholder="Custom Safari, Honeymoon..." />
                                </div>
                                <div className="form-group">
                                    <label>Request Details</label>
                                    <input value={form.requestDetail} onChange={e => set('requestDetail', e.target.value)} placeholder="Interested in Photography" />
                                </div>
                            </div>
                            <div className="form-group" style={{ marginTop: '0.75rem' }}>
                                <label>Internal Notes</label>
                                <textarea value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Any internal notes..." rows={3} />
                            </div>
                        </div>

                        {/* Section: Daily Activities */}
                        <div className="form-section activity-section">
                            <div className="accom-section-hdr" style={{ marginBottom: '1rem' }}>
                                <h4><Clock size={15} /> Daily Activities</h4>
                            </div>
                            {form.itineraryId && (
                                <div className="itin-import-badge">
                                    <MapIcon size={12} /> Activities imported from linked itinerary — edit freely or add more
                                </div>
                            )}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                {dayGroups.map((dg, dayIdx) => (
                                    <div key={dayIdx} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                                        <div style={{ background: '#f9fafb', padding: '0.75rem 1.25rem', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#111827', letterSpacing: '0.02em' }}>DAY {dg.day}</span>
                                            {dayGroups.length > 1 && (
                                                <button type="button" onClick={() => removeDay(dayIdx)} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', padding: '4px' }}>
                                                    <Trash2 size={14} />
                                                </button>
                                            )}
                                        </div>
                                        <div style={{ padding: '1.25rem' }}>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                {dg.activities.map((act, actIdx) => (
                                                    <div key={actIdx} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 2fr) 120px 32px', gap: '12px', alignItems: 'end' }}>
                                                        <div className="form-group">
                                                            {actIdx === 0 && <label style={{ fontSize: '0.65rem', fontWeight: 800, color: '#9ca3af', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Activity Name</label>}
                                                            <input className="field-input" value={act.name} onChange={e => updateDayActivity(dayIdx, actIdx, 'name', e.target.value)} placeholder="Game Drive" style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.82rem' }} />
                                                        </div>
                                                        <div className="form-group">
                                                            {actIdx === 0 && <label style={{ fontSize: '0.65rem', fontWeight: 800, color: '#9ca3af', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Notes / Details</label>}
                                                            <input className="field-input" value={act.place} onChange={e => updateDayActivity(dayIdx, actIdx, 'place', e.target.value)} placeholder="Location etc." style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.82rem' }} />
                                                        </div>
                                                        <div className="form-group">
                                                            {actIdx === 0 && <label style={{ fontSize: '0.65rem', fontWeight: 800, color: '#9ca3af', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Time</label>}
                                                            <input className="field-input" value={act.time} onChange={e => updateDayActivity(dayIdx, actIdx, 'time', e.target.value)} placeholder="06:30 AM" style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.82rem' }} />
                                                        </div>
                                                        <div style={{ paddingBottom: '4px' }}>
                                                            {dg.activities.length > 1 && (
                                                                <button type="button" onClick={() => removeActivityFromDay(dayIdx, actIdx)} style={{ background: 'none', border: 'none', color: '#d1d5db', cursor: 'pointer' }}><X size={16} /></button>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                                <button type="button" onClick={() => addActivityToDay(dayIdx)} style={{ background: 'none', border: '1px dashed #d1d5db', borderRadius: '8px', padding: '0.5rem', color: '#6b7280', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                                    <Plus size={14} /> Add Activity
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                <button type="button" onClick={addDay} style={{ background: '#fff', border: '2px dashed #e5e7eb', borderRadius: '12px', padding: '1rem', color: '#111827', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'all 0.2s' }}>
                                    <Plus size={18} /> ADD NEW DAY
                                </button>
                            </div>
                        </div>
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn-save"><Save size={15} /> Create Booking</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════
// MANAGE BOOKING MODAL
// ═══════════════════════════════════════════════════════════
function ManageBookingModal({ reservation, onClose, onUpdate, properties, itineraries }: { reservation: Reservation; onClose: () => void; onUpdate: (r: Reservation) => void; properties: any[]; itineraries: any[] }) {
    const [form, setForm] = useState({
        guestNames: reservation.guestNames || reservation.guests.map(g => g.initials).join(', '),
        totalPax: String(reservation.totalPax),
        startDate: reservation.startDate || '',
        endDate: reservation.endDate || '',
        agent: reservation.agent,
        status: reservation.status,
        paymentStatus: reservation.paymentStatus,
        amount: reservation.amount.replace(/[^0-9.,]/g, ''),
        request: reservation.request || '',
        requestDetail: reservation.requestDetail || '',
        notes: reservation.notes || '',
        itineraryId: reservation.itineraryId || '',
        leadSource: reservation.leadSource || 'WhatsApp' as any,
        probability: String(reservation.probability || 50),
    });

    // Initialize accommodation slots from existing reservation data
    const initAccomSlots = (): AccomSlot[] => {
        if (reservation.lodge) {
            return [{ lodge: reservation.lodge, roomTypes: reservation.accommodations.join(', ') }];
        }
        if (reservation.accommodations.length > 0) {
            return reservation.accommodations.map(a => ({ lodge: '', roomTypes: a }));
        }
        return [{ lodge: '', roomTypes: '' }];
    };
    const [accomSlots, setAccomSlots] = useState<AccomSlot[]>(initAccomSlots);

    // Convert flat Activity[] to day-grouped structure
    const initGroups = () => {
        const acts = reservation.dailyActivities || [];
        if (acts.length === 0) return [{ day: 1, activities: [{ name: '', place: '', time: '' }] }];
        const grouped: Record<number, { name: string; place: string; time: string }[]> = {};
        acts.forEach(a => {
            if (!grouped[a.day]) grouped[a.day] = [];
            grouped[a.day].push({ name: a.name, place: a.place, time: a.time });
        });
        return Object.entries(grouped).sort(([a], [b]) => Number(a) - Number(b)).map(([day, activities]) => ({ day: Number(day), activities }));
    };
    const [dayGroups, setDayGroups] = useState(initGroups);

    const addDay = () => {
        const nextDay = dayGroups.length > 0 ? dayGroups[dayGroups.length - 1].day + 1 : 1;
        setDayGroups([...dayGroups, { day: nextDay, activities: [{ name: '', place: '', time: '' }] }]);
    };
    const removeDay = (dayIndex: number) => setDayGroups(dayGroups.filter((_, i) => i !== dayIndex));
    const addActivityToDay = (dayIndex: number) => {
        const updated = [...dayGroups];
        updated[dayIndex] = { ...updated[dayIndex], activities: [...updated[dayIndex].activities, { name: '', place: '', time: '' }] };
        setDayGroups(updated);
    };
    const removeActivityFromDay = (dayIndex: number, actIndex: number) => {
        const updated = [...dayGroups];
        updated[dayIndex] = { ...updated[dayIndex], activities: updated[dayIndex].activities.filter((_, i) => i !== actIndex) };
        setDayGroups(updated);
    };
    const updateDayActivity = (dayIndex: number, actIndex: number, k: string, v: string) => {
        const updated = [...dayGroups];
        updated[dayIndex] = { ...updated[dayIndex], activities: updated[dayIndex].activities.map((a, i) => i === actIndex ? { ...a, [k]: v } : a) };
        setDayGroups(updated);
    };

    const addAccomSlot = () => setAccomSlots(prev => [...prev, { lodge: '', roomTypes: '' }]);
    const removeAccomSlot = (idx: number) => setAccomSlots(prev => prev.filter((_, i) => i !== idx));
    const updateAccomSlot = (idx: number, field: 'lodge' | 'roomTypes', val: string) =>
        setAccomSlots(prev => prev.map((s, i) => i === idx ? { ...s, [field]: val } : s));

    const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const names = form.guestNames.split(',').map(n => n.trim()).filter(Boolean);
        const guests: Guest[] = names.slice(0, 3).map((n, i) => ({
            type: 'initials',
            initials: n.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2),
            bg: AVATAR_COLORS[i % AVATAR_COLORS.length],
        }));
        const selectedItin = itineraries?.find(it => it.id === form.itineraryId);
        const sc = STATUS_COLORS[form.status] || STATUS_COLORS['New Inquiry'];
        const pc = PAYMENT_COLORS[form.paymentStatus] || PAYMENT_COLORS['Not Paid'];
        const filledSlots = accomSlots.filter(s => s.lodge.trim() !== '');
        const accoms = filledSlots.flatMap(s => s.roomTypes ? [s.roomTypes] : []);
        const primaryLodge = filledSlots[0]?.lodge || '';
        const startFmt = form.startDate ? new Date(form.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
        const endFmt = form.endDate ? new Date(form.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';

        let actions = ['email', 'manage'];
        if (form.status === 'New Inquiry') actions = ['quote', 'details'];
        if (form.paymentStatus === 'Not Paid') actions = ['remind', 'details'];
        if (form.paymentStatus === 'Paid Half') actions = ['invoice', 'view'];
        if (form.status === 'Confirmed') actions.push('start_trip');

        const updated: Reservation = {
            ...reservation,
            uid: reservation.uid,
            id: selectedItin ? selectedItin.code : reservation.id,
            status: form.status,
            statusColor: sc.color,
            borderColor: sc.border,
            dates: (form.startDate && form.endDate) ? `${startFmt} - ${endFmt}` : reservation.dates,
            agent: form.agent || 'Unassigned',
            guests,
            extraGuests: Math.max(0, parseInt(form.totalPax) - guests.length),
            totalPax: parseInt(form.totalPax) || 1,
            accommodations: accoms,
            lodge: primaryLodge,
            paymentStatus: form.paymentStatus,
            paymentColor: pc.color,
            paymentBg: pc.bg,
            amount: form.amount || reservation.amount,
            actions,
            request: form.request || '',
            requestDetail: form.requestDetail || '',
            guestNames: form.guestNames,
            notes: form.notes,
            startDate: form.startDate,
            endDate: form.endDate,
            dailyActivities: dayGroups.flatMap(dg => dg.activities.filter(a => a.name.trim() !== '').map(a => ({ ...a, day: dg.day }))),
            itineraryId: form.itineraryId || '',
            // Analytics
            leadSource: form.leadSource,
            probability: parseInt(form.probability) || 50,
            statusHistory: (reservation.status !== form.status) 
                ? [...(reservation.statusHistory || []), { status: form.status, timestamp: new Date().toISOString(), note: 'Status Updated' }]
                : (reservation.statusHistory || [])
        };
        onUpdate(updated);
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-panel" onClick={e => e.stopPropagation()}>
                <div className="modal-header modal-header-manage">
                    <div className="modal-header-left">
                        <div className="modal-icon-box modal-icon-manage"><Edit size={20} /></div>
                        <div>
                            <h2>Manage Booking</h2>
                            <p>Trip #{reservation.id}</p>
                        </div>
                    </div>
                    <button className="modal-close" onClick={onClose}><X size={20} /></button>
                </div>
                <form onSubmit={handleSubmit} className="modal-form">
                    <div className="modal-body">
                        {/* Current Status Banner */}
                        <div className="status-banner" style={{ borderLeftColor: reservation.borderColor }}>
                            <div className="status-banner-item">
                                <span className="status-banner-label">Current Status</span>
                                <span className="status-banner-value" style={{ color: reservation.statusColor }}>{reservation.status}</span>
                            </div>
                            <div className="status-banner-item">
                                <span className="status-banner-label">Payment</span>
                                <span className="payment-badge-sm" style={{ backgroundColor: reservation.paymentBg, color: reservation.paymentColor }}>
                                    {reservation.paymentStatus}
                                </span>
                            </div>
                            <div className="status-banner-item">
                                <span className="status-banner-label">Amount</span>
                                <span className="status-banner-value">{reservation.amount}</span>
                            </div>
                        </div>

                        {/* Section: Guest Info */}
                        <div className="form-section">
                            <h4><Users size={15} /> Guest Information</h4>
                            <div className="form-grid">
                                <div className="form-group span-2">
                                    <label>Guest Names <span className="hint">(comma separated)</span></label>
                                    <input value={form.guestNames} onChange={e => set('guestNames', e.target.value)} placeholder="John Doe, Alice Smith" />
                                </div>
                                <div className="form-group">
                                    <label>Total Pax</label>
                                    <input type="number" min="1" value={form.totalPax} onChange={e => set('totalPax', e.target.value)} />
                                </div>
                            </div>
                        </div>

                        <div className="form-section">
                            <h4><Calendar size={15} /> Trip Details</h4>
                            <div className="form-grid">
                                <div className="form-group span-2">
                                    <label>Link Stored Itinerary <span className="hint">(Search by ESU Code or Name)</span></label>
                                    <select value={form.itineraryId} onChange={e => {
                                        const val = e.target.value;
                                        set('itineraryId', val);
                                        const it = itineraries.find(i => i.id === val);
                                        if (it) {
                                            // Auto-populate dates from itinerary's per-day dates
                                            const itinDays = it.fullData?.days || [];
                                            const firstDayDate = itinDays[0]?.date || it.fullData?.departure || it.date || '';
                                            const lastDayDate = itinDays.length > 0 ? (itinDays[itinDays.length - 1]?.date || it.fullData?.arrival || '') : '';
                                            if (firstDayDate) {
                                                const d = new Date(firstDayDate);
                                                if (!isNaN(d.getTime())) set('startDate', format(d, 'yyyy-MM-dd'));
                                            }
                                            if (lastDayDate) {
                                                const d = new Date(lastDayDate);
                                                if (!isNaN(d.getTime())) set('endDate', format(d, 'yyyy-MM-dd'));
                                            }
                                            if (it.guests) set('totalPax', String(it.guests));
                                            // Auto-populate activities from itinerary
                                            const groups = extractDayGroupsFromItinerary(it);
                                            if (groups.length > 0) setDayGroups(groups);
                                            // Auto-populate accommodation slots from itinerary
                                            const slots = extractAccomSlotsFromItinerary(it);
                                            setAccomSlots(slots);
                                        } else {
                                            // On clear, revert to reservation's original data
                                            setAccomSlots(initAccomSlots());
                                        }
                                    }}>
                                        <option value="">-- No Itinerary Linked --</option>
                                        {itineraries.map(it => (
                                            <option key={it.id} value={it.id}>{it.code} - {it.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Start Date</label>
                                    <input type="date" value={form.startDate} onChange={e => set('startDate', e.target.value)} />
                                </div>
                                <div className="form-group">
                                    <label>End Date</label>
                                    <input type="date" value={form.endDate} onChange={e => set('endDate', e.target.value)} />
                                </div>
                                <div className="form-group">
                                    <label>Assigned Agent</label>
                                    <input value={form.agent} onChange={e => set('agent', e.target.value)} placeholder="Agent name" />
                                </div>
                            </div>
                        </div>

                        {/* Section: Update Status */}
                        <div className="form-section">
                            <h4><CheckCircle size={15} /> Update Status</h4>
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Reservation Status</label>
                                    <select value={form.status} onChange={e => set('status', e.target.value)}>
                                        <option>New Inquiry</option>
                                        <option>Confirmed</option>
                                        <option>Pending Deposit</option>
                                        <option>Partially Paid</option>
                                        <option>Completed</option>
                                        <option>Cancelled</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Payment Status</label>
                                    <select value={form.paymentStatus} onChange={e => set('paymentStatus', e.target.value)}>
                                        <option>Not Paid</option>
                                        <option>Paid Half</option>
                                        <option>Paid All</option>
                                        <option>Needs Quote</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Amount</label>
                                    <input value={form.amount} onChange={e => set('amount', e.target.value)} placeholder="4,250.00" />
                                </div>
                                <div className="form-group">
                                    <label>Lead Source</label>
                                    <select value={form.leadSource} onChange={e => set('leadSource', e.target.value)}>
                                        <option value="WhatsApp">WhatsApp</option>
                                        <option value="Referral">Referral</option>
                                        <option value="Website">Website</option>
                                        <option value="Social Media">Social Media</option>
                                        <option value="Direct">Direct</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Closing Probability ({form.probability}%)</label>
                                    <input type="range" min="0" max="100" value={form.probability} onChange={e => set('probability', e.target.value)} style={{ padding: 0, width: '100%', cursor: 'pointer' }} />
                                </div>
                            </div>
                        </div>

                        {/* Section: Accommodation — Multi-Slot */}
                        <div className="form-section">
                            <div className="accom-section-hdr">
                                <h4><Bed size={15} /> Accommodations</h4>
                                <button type="button" className="btn-add-accom-slot" onClick={addAccomSlot}>
                                    <Plus size={13} /> Add Accommodation
                                </button>
                            </div>
                            {form.itineraryId && (
                                <div className="itin-import-badge">
                                    <MapIcon size={12} /> Accommodations imported from linked itinerary — edit freely
                                </div>
                            )}
                                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {accomSlots.map((slot, idx) => (
                                    <div key={idx} style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '1.25rem' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <div style={{ width: '24px', height: '24px', background: '#111827', color: '#fff', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800 }}>{idx + 1}</div>
                                                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#111827' }}>Accommodation</span>
                                            </div>
                                            {accomSlots.length > 1 && (
                                                <button type="button" onClick={() => removeAccomSlot(idx)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px', display: 'flex' }}>
                                                    <Trash2 size={16} />
                                                </button>
                                            )}
                                        </div>
                                        <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                                            <div className="form-group">
                                                <label style={{ fontSize: '0.7rem', fontWeight: 800, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px', display: 'block' }}>Lodge / Camp</label>
                                                <select className="field-input" value={slot.lodge} onChange={e => updateAccomSlot(idx, 'lodge', e.target.value)} style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.85rem', background: '#fff' }}>
                                                    <option value="">— Select —</option>
                                                    {properties.map(p => (
                                                        <option key={p.id} value={p.name}>{p.name}</option>
                                                    ))}
                                                    {slot.lodge && !properties.find(p => p.name === slot.lodge) && (
                                                        <option value={slot.lodge}>{slot.lodge}</option>
                                                    )}
                                                </select>
                                            </div>
                                            <div className="form-group">
                                                <label style={{ fontSize: '0.7rem', fontWeight: 800, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px', display: 'block' }}>Room & Meal Plan</label>
                                                <input className="field-input" value={slot.roomTypes} onChange={e => updateAccomSlot(idx, 'roomTypes', e.target.value)} placeholder="e.g. 2 Dbl, FB" style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.85rem' }} />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Section: Notes */}
                        <div className="form-section">
                            <h4><FileText size={15} /> Notes</h4>
                            <div className="form-group">
                                <label>Internal Notes</label>
                                <textarea value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Updates, follow-ups, special requests..." rows={3} />
                            </div>
                        </div>

                        {/* Section: Daily Activities */}
                        <div className="form-section activity-section">
                            <div className="accom-section-hdr" style={{ marginBottom: '1rem' }}>
                                <h4><Clock size={15} /> Daily Activities</h4>
                            </div>
                            {form.itineraryId && (
                                <div className="itin-import-badge">
                                    <MapIcon size={12} /> Activities imported from linked itinerary — edit freely or add more
                                </div>
                            )}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                {dayGroups.map((dg, dayIdx) => (
                                    <div key={dayIdx} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                                        <div style={{ background: '#f9fafb', padding: '0.75rem 1.25rem', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#111827', letterSpacing: '0.02em' }}>DAY {dg.day}</span>
                                            {dayGroups.length > 1 && (
                                                <button type="button" onClick={() => removeDay(dayIdx)} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', padding: '4px' }}>
                                                    <Trash2 size={14} />
                                                </button>
                                            )}
                                        </div>
                                        <div style={{ padding: '1.25rem' }}>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                {dg.activities.map((act, actIdx) => (
                                                    <div key={actIdx} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 2fr) 120px 32px', gap: '12px', alignItems: 'end' }}>
                                                        <div className="form-group">
                                                            {actIdx === 0 && <label style={{ fontSize: '0.65rem', fontWeight: 800, color: '#9ca3af', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Activity Name</label>}
                                                            <input className="field-input" value={act.name} onChange={e => updateDayActivity(dayIdx, actIdx, 'name', e.target.value)} placeholder="Game Drive" style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.82rem' }} />
                                                        </div>
                                                        <div className="form-group">
                                                            {actIdx === 0 && <label style={{ fontSize: '0.65rem', fontWeight: 800, color: '#9ca3af', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Notes / Details</label>}
                                                            <input className="field-input" value={act.place} onChange={e => updateDayActivity(dayIdx, actIdx, 'place', e.target.value)} placeholder="Location etc." style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.82rem' }} />
                                                        </div>
                                                        <div className="form-group">
                                                            {actIdx === 0 && <label style={{ fontSize: '0.65rem', fontWeight: 800, color: '#9ca3af', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Time</label>}
                                                            <input className="field-input" value={act.time} onChange={e => updateDayActivity(dayIdx, actIdx, 'time', e.target.value)} placeholder="06:30 AM" style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.82rem' }} />
                                                        </div>
                                                        <div style={{ paddingBottom: '4px' }}>
                                                            {dg.activities.length > 1 && (
                                                                <button type="button" onClick={() => removeActivityFromDay(dayIdx, actIdx)} style={{ background: 'none', border: 'none', color: '#d1d5db', cursor: 'pointer' }}><X size={16} /></button>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                                <button type="button" onClick={() => addActivityToDay(dayIdx)} style={{ background: 'none', border: '1px dashed #d1d5db', borderRadius: '8px', padding: '0.5rem', color: '#6b7280', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                                    <Plus size={14} /> Add Activity
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                <button type="button" onClick={addDay} style={{ background: '#fff', border: '2px dashed #e5e7eb', borderRadius: '12px', padding: '1rem', color: '#111827', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'all 0.2s' }}>
                                    <Plus size={18} /> ADD NEW DAY
                                </button>
                            </div>
                        </div>
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn-save btn-save-manage"><Save size={15} /> Update Booking</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════
// QUOTE CREATOR MODAL
// ═══════════════════════════════════════════════════════════
function QuoteCreatorModal({ reservation, onClose, onGenerate }: { reservation: Reservation; onClose: () => void; onGenerate: (data: any) => void }) {
    const [form, setForm] = useState({
        validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        totalPrice: reservation.amount.replace(/[^0-9.]/g, '') || '',
        currency: 'USD',
        inclusions: 'Park entry fees, Professional guide, 4x4 Land Cruiser, Drinking water, All meals on safari',
        exclusions: 'International flights, Visas, Personal insurance, Tips, Alcoholic drinks',
        terms: 'A 20% deposit is required to confirm the booking. Full payment is due 30 days before departure.',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onGenerate({ ...form, id: `Q-${reservation.id.split('-')[1]}` });
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-panel" onClick={e => e.stopPropagation()}>
                <div className="modal-header" style={{ background: 'linear-gradient(135deg, #eff6ff, #fff)' }}>
                    <div className="modal-header-left">
                        <div className="modal-icon-box" style={{ background: '#2563eb' }}><FileText size={20} /></div>
                        <div>
                            <h2>Create Safari Quote</h2>
                            <p>Trip #{reservation.id}</p>
                        </div>
                    </div>
                    <button className="modal-close" onClick={onClose}><X size={20} /></button>
                </div>
                <form onSubmit={handleSubmit} className="modal-form">
                    <div className="modal-body">
                        <div className="form-section">
                            <h4><DollarSign size={15} /> Pricing & Validity</h4>
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Total Price</label>
                                    <input value={form.totalPrice} onChange={e => setForm({ ...form, totalPrice: e.target.value })} placeholder="e.g. 4250.00" required />
                                </div>
                                <div className="form-group">
                                    <label>Currency</label>
                                    <select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })}>
                                        <option>USD</option>
                                        <option>EUR</option>
                                        <option>GBP</option>
                                        <option>UGX</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Quote Valid Until</label>
                                    <input type="date" value={form.validUntil} onChange={e => setForm({ ...form, validUntil: e.target.value })} required />
                                </div>
                            </div>
                        </div>
                        <div className="form-section">
                            <h4><CheckCircle size={15} /> Inclusions & Exclusions</h4>
                            <div className="form-group">
                                <label>Inclusions</label>
                                <textarea value={form.inclusions} onChange={e => setForm({ ...form, inclusions: e.target.value })} rows={3} />
                            </div>
                            <div className="form-group" style={{ marginTop: '0.75rem' }}>
                                <label>Exclusions</label>
                                <textarea value={form.exclusions} onChange={e => setForm({ ...form, exclusions: e.target.value })} rows={3} />
                            </div>
                        </div>
                        <div className="form-section">
                            <h4><FileText size={15} /> Terms & Conditions</h4>
                            <textarea value={form.terms} onChange={e => setForm({ ...form, terms: e.target.value })} rows={3} />
                        </div>
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn-save" style={{ background: '#2563eb', boxShadow: '0 4px 12px rgba(37,99,235,0.3)' }}><Eye size={15} /> Preview Quote</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════
// INVOICE CREATOR MODAL
// ═══════════════════════════════════════════════════════════
function InvoiceCreatorModal({ reservation, onClose, onGenerate }: { reservation: Reservation; onClose: () => void; onGenerate: (data: any) => void }) {
    const { notify } = useNotification();
    const [form, setForm] = useState({
        invoiceNumber: `INV-${reservation.id.split('-')[1]}`,
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        totalAmount: reservation.amount.replace(/[^0-9.]/g, '') || '',
        amountPaid: reservation.paymentStatus === 'Paid All' ? (reservation.amount.replace(/[^0-9.]/g, '') || '') : (reservation.paymentStatus === 'Paid Half' ? String(Number(reservation.amount.replace(/[^0-9.]/g, '')) / 2) : '0'),
        currency: 'USD',
        bankDetails: 'Entugga Safaris Ltd\nStandard Chartered Bank\nAcc: 01020304050607\nSwift: SCBLUGKAX',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onGenerate({ ...form, id: form.invoiceNumber });
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-panel" onClick={e => e.stopPropagation()}>
                <div className="modal-header" style={{ background: 'linear-gradient(135deg, #f0fdf4, #fff)' }}>
                    <div className="modal-header-left">
                        <div className="modal-icon-box" style={{ background: '#10b981' }}><DollarSign size={20} /></div>
                        <div>
                            <h2>Generate Invoice</h2>
                            <p>Trip #{reservation.id}</p>
                        </div>
                    </div>
                    <button className="modal-close" onClick={onClose}><X size={20} /></button>
                </div>
                <form onSubmit={handleSubmit} className="modal-form">
                    <div className="modal-body">
                        <div className="form-grid" style={{ marginBottom: '1.5rem' }}>
                            <div className="form-group">
                                <label>Invoice Number</label>
                                <input value={form.invoiceNumber} onChange={e => setForm({ ...form, invoiceNumber: e.target.value })} required />
                            </div>
                            <div className="form-group">
                                <label>Due Date</label>
                                <input type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} required />
                            </div>
                        </div>
                        <div className="form-section">
                            <h4><CreditCard size={15} /> Payment Details</h4>
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Total Amount</label>
                                    <input value={form.totalAmount} onChange={e => setForm({ ...form, totalAmount: e.target.value })} required />
                                </div>
                                <div className="form-group">
                                    <label>Amount Already Paid</label>
                                    <input value={form.amountPaid} onChange={e => setForm({ ...form, amountPaid: e.target.value })} required />
                                </div>
                                <div className="form-group">
                                    <label>Currency</label>
                                    <select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })}>
                                        <option>USD</option>
                                        <option>UGX</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                        <div className="form-section">
                            <h4><MapPin size={15} /> Bank Information</h4>
                            <textarea value={form.bankDetails} onChange={e => setForm({ ...form, bankDetails: e.target.value })} rows={4} />
                        </div>
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn-save" style={{ background: '#10b981', boxShadow: '0 4px 12px rgba(16,185,129,0.3)' }}><Eye size={15} /> Preview Invoice</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════
// DOCUMENT PREVIEW MODAL (The 2D Document)
// ═══════════════════════════════════════════════════════════
function DocumentPreviewModal({ reservation, docData, type, onClose }: { reservation: Reservation; docData: any; type: 'quote' | 'invoice'; onClose: () => void }) {
    const { notify } = useNotification();

    async function printDocument() {
        const docEl = document.getElementById('printable-document');
        if (!docEl) return;

        try {
            const canvas = await html2canvas(docEl, {
                scale: 2,
                useCORS: true,
                allowTaint: true,
                backgroundColor: '#ffffff',
                onclone: (clonedDoc) => {
                    const clonedEl = clonedDoc.getElementById('printable-document');
                    if (clonedEl) {
                        clonedEl.style.boxShadow = 'none';
                        clonedEl.style.margin = '0';
                        clonedEl.style.width = '800px'; // Consistent width for export
                    }
                }
            });

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'px',
                format: [canvas.width, canvas.height]
            });

            pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
            pdf.save(`${type === 'quote' ? 'Quote' : 'Invoice'}_${docData.id || reservation.id}.pdf`);
        } catch (error) {
            console.error('Error generating PDF:', error);
            notify('error', 'Failed to generate PDF. Please try again.');
        }
    }

    return (
        <div className="modal-overlay print-document-overlay" onClick={onClose}>
            <div className="modal-panel document-preview-panel" style={{ maxWidth: '850px', background: '#f3f4f6' }} onClick={e => e.stopPropagation()}>
                <div className="preview-header no-print">
                    <div className="preview-header-left">
                        <h2 style={{ textTransform: 'capitalize' }}>{type} Preview</h2>
                        <div className="preview-badge">{docData.id}</div>
                    </div>
                    <div className="preview-actions">
                        <button className="btn-print" onClick={printDocument}><FileText size={16} /> Download PDF</button>
                        <button className="modal-close" onClick={onClose}><X size={20} /></button>
                    </div>
                </div>

                <div className="modal-body document-scroll-area" style={{ padding: '2rem' }}>
                    {/* The Actual "Paper" Document */}
                    <div id="printable-document" className="document-paper">
                        <div className="document-top">
                            <div className="doc-branding-block">
                                <img src="/images/logo.png" className="doc-header-logo-img" alt="Entugga Logo" crossOrigin="anonymous" />
                                <div className="doc-branding-text">
                                    <span className="doc-brand-entugga">ENTUGGA ADVENTURE</span>
                                    <span className="doc-brand-safaris">SAFARIS</span>
                                </div>
                            </div>
                            <div className="doc-type-label">{type.toUpperCase()}</div>
                        </div>

                        <div className="doc-info-section">
                            <div className="doc-info-block">
                                <span className="doc-label">PREPARED FOR</span>
                                <h4>{reservation.guestNames || 'Valued Guest'}</h4>
                                <p>{reservation.totalPax} Pax • {reservation.agent}</p>
                            </div>
                            <div className="doc-info-block text-right">
                                <span className="doc-label">{type === 'quote' ? 'QUOTE DATE' : 'INVOICE DATE'}</span>
                                <p>{new Date().toLocaleDateString()}</p>
                                <span className="doc-label" style={{ marginTop: '0.5rem' }}>{type === 'quote' ? 'VALID UNTIL' : 'DUE DATE'}</span>
                                <p>{docData.validUntil || docData.dueDate}</p>
                            </div>
                        </div>

                        <div className="doc-trip-summary">
                            <div className="doc-sh">Trip Summary</div>
                            <div className="doc-trip-grid">
                                <div><span className="doc-label">DESTINATION</span><p>{reservation.lodge || 'Uganda Safari'}</p></div>
                                <div><span className="doc-label">DATES</span><p>{reservation.dates}</p></div>
                                <div><span className="doc-label">TRIP ID</span><p>#{reservation.id}</p></div>
                            </div>
                        </div>

                        <div className="doc-details">
                            <div className="doc-sh">{type === 'quote' ? 'Package Components' : 'Payment Details'}</div>
                            <table className="doc-table">
                                <thead>
                                    <tr>
                                        <th>Description</th>
                                        <th className="text-right">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {type === 'quote' ? (
                                        <>
                                            <tr>
                                                <td>Safari Reservation - {reservation.id} ({reservation.dates})</td>
                                                <td className="text-right">{docData.currency} {Number(docData.totalPrice).toLocaleString()}</td>
                                            </tr>
                                            <tr>
                                                <td style={{ color: '#6b7280', fontSize: '0.8rem' }}>
                                                    <div style={{ fontWeight: 600, color: '#4b5563', marginBottom: '4px' }}>Inclusions:</div>
                                                    {docData.inclusions}
                                                </td>
                                                <td className="text-right">Included</td>
                                            </tr>
                                        </>
                                    ) : (
                                        <tr>
                                            <td>Safari Reservation - {reservation.id} ({reservation.dates})</td>
                                            <td className="text-right">{docData.currency} {Number(docData.totalAmount).toLocaleString()}</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>

                            {type === 'invoice' && (
                                <div className="doc-bank">
                                    <span className="doc-label">BANK DETAILS</span>
                                    <pre>{docData.bankDetails}</pre>
                                </div>
                            )}

                            {type === 'quote' && docData.exclusions && (
                                <div className="exclusions-box">
                                    <span className="doc-label" style={{ color: '#991b1b' }}>EXCLUSIONS</span>
                                    <p style={{ fontSize: '0.8rem', color: '#b91c1c', margin: 0 }}>{docData.exclusions}</p>
                                </div>
                            )}
                        </div>

                        <div className="doc-footer-totals">
                            {type === 'invoice' && (
                                <>
                                    <div className="total-row">
                                        <span>Subtotal</span>
                                        <span>{docData.currency} {Number(docData.totalAmount).toLocaleString()}</span>
                                    </div>
                                    <div className="total-row">
                                        <span>Amount Paid</span>
                                        <span>- {docData.currency} {Number(docData.amountPaid).toLocaleString()}</span>
                                    </div>
                                </>
                            )}
                            <div className="total-row grand-total">
                                <span>{type === 'quote' ? 'TOTAL PACKAGE' : 'BALANCE DUE'}</span>
                                <span>{docData.currency} {type === 'quote' ? Number(docData.totalPrice).toLocaleString() : (Number(docData.totalAmount) - Number(docData.amountPaid)).toLocaleString()}</span>
                            </div>
                        </div>

                        <div className="doc-bottom-notes">
                            <span className="doc-label">NOTES / TERMS</span>
                            <p>{docData.terms || 'Thank you for choosing Entugga Safaris. We look forward to hosting you on this unforgettable journey.'}</p>
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .preview-header { display: flex; justify-content: space-between; align-items: center; padding: 1rem 2rem; background: #fff; border-bottom: 1px solid #e5e7eb; }
                .preview-header-left { display: flex; align-items: center; gap: 1rem; }
                .preview-header h2 { font-size: 1.1rem; font-weight: 700; margin: 0; }
                .preview-badge { padding: 0.2rem 0.6rem; border-radius: 4px; background: #e2e8f0; color: #475569; font-size: 0.75rem; font-weight: 700; }
                .preview-actions { display: flex; align-items: center; gap: 1rem; }
                .btn-print { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 1rem; background: #111827; color: #fff; border: none; border-radius: 8px; font-weight: 600; font-size: 0.85rem; cursor: pointer; transition: background 0.2s; }
                .btn-print:hover { background: #000; }

                .document-paper {
                    background: #fff;
                    width: 100%;
                    max-width: 700px;
                    margin: 0 auto;
                    box-shadow: 0 10px 25px rgba(0,0,0,0.05);
                    padding: 3.5rem;
                    min-height: 842px;
                    color: #111827;
                }
                .document-top { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 3rem; padding-bottom: 1.5rem; border-bottom: 2px solid #f3f4f6; }
                .doc-branding-block { display: flex; align-items: center; gap: 1.25rem; }
                .doc-header-logo-img { height: 54px; width: auto; object-fit: contain; }
                .doc-branding-text { display: flex; flex-direction: column; gap: 2px; }
                .doc-brand-entugga { font-size: 1.2rem; font-weight: 950; letter-spacing: 5px; color: #111827; line-height: 1; }
                .doc-brand-safaris { font-size: 0.75rem; font-weight: 800; letter-spacing: 10px; color: #d97706; line-height: 1; text-indent: 4px; }
                .doc-type-label { font-size: 2rem; font-weight: 800; color: #f3f4f6; letter-spacing: 2px; }
                
                .doc-info-section { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; margin-bottom: 3rem; }
                .doc-label { font-size: 0.65rem; font-weight: 800; color: #9ca3af; letter-spacing: 1px; display: block; margin-bottom: 0.4rem; }
                .doc-info-block h4 { font-size: 1.25rem; font-weight: 700; margin: 0 0 0.2rem 0; }
                .doc-info-block p { font-size: 0.9rem; color: #4b5563; margin: 0; }
                .text-right { text-align: right; }

                .doc-sh { font-size: 0.85rem; font-weight: 900; color: #111827; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 1.2rem; padding-bottom: 0.5rem; border-bottom: 1px solid #f3f4f6; }
                .doc-trip-summary { margin-bottom: 3rem; }
                .doc-trip-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem; }
                
                .doc-details { margin-bottom: 3rem; }
                .doc-table { width: 100%; border-collapse: collapse; margin-bottom: 1.5rem; }
                .doc-table th { text-align: left; padding: 0.75rem 0; font-size: 0.8rem; color: #6b7280; border-bottom: 1px solid #f3f4f6; }
                .doc-table td { padding: 1.25rem 0; font-size: 0.9rem; font-weight: 500; border-bottom: 1px solid #f3f4f6; vertical-align: top; }
                .doc-bank { background: #f9fafb; padding: 1.25rem; border-radius: 8px; }
                .doc-bank pre { font-family: inherit; font-size: 0.8rem; color: #4b5563; margin: 0; white-space: pre-wrap; }

                .doc-footer-totals { margin-left: auto; width: 300px; margin-bottom: 3rem; }
                .total-row { display: flex; justify-content: space-between; padding: 0.5rem 0; font-size: 0.9rem; color: #4b5563; }
                .grand-total { border-top: 2px solid #111827; margin-top: 0.5rem; padding-top: 1rem; color: #111827; font-weight: 800; font-size: 1.1rem; }
                
                .doc-bottom-notes { padding-top: 2rem; border-top: 1px solid #f3f4f6; }
                .doc-bottom-notes p { font-size: 0.85rem; color: #6b7280; line-height: 1.6; margin: 0; }
            `}</style>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════
// ITINERARY RESERVATION ENTRY MODAL
// ═══════════════════════════════════════════════════════════
function ItineraryReservationModal({
    item,
    itineraryId,
    itineraryName,
    onClose,
    onSave
}: {
    item: ItineraryReservation | null;
    itineraryId: string;
    itineraryName: string;
    onClose: () => void;
    onSave: (res: ItineraryReservation) => void;
}) {
    const [form, setForm] = useState({
        itemName: item?.itemName || '',
        status: item?.status || 'Not Reserved' as const,
        paymentStatus: item?.paymentStatus || 'Unpaid' as const,
        unitCost: item?.unitCost || 0,
        quantity: item?.quantity || 1,
        amount: item?.amount || 0,
        trackingEmailLink: item?.trackingEmailLink || '',
        receiptDoc: item?.receiptDoc || '',
        receiptDocs: item?.receiptDocs || [],
        notes: item?.notes || '',
    });

    const [isUploading, setIsUploading] = useState(false);
    const { notify } = useNotification();

    const set = (k: string, v: any) => {
        setForm(p => {
            const next = { ...p, [k]: v };
            if (k === 'unitCost' || k === 'quantity') {
                next.amount = next.unitCost * next.quantity;
            }
            return next;
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({
            id: item?.id || (Math.random().toString(36).substr(2, 9) + '-' + Date.now().toString(36)),
            itineraryId: itineraryId || '',
            itemName: form.itemName || '',
            status: form.status || 'Not Reserved',
            paymentStatus: form.paymentStatus || 'Unpaid',
            unitCost: Number(form.unitCost) || 0,
            quantity: Number(form.quantity) || 0,
            amount: Number(form.amount) || 0,
            trackingEmailLink: form.trackingEmailLink || '',
            receiptDoc: form.receiptDoc || '',
            receiptDocs: (form.receiptDocs || []).map(d => ({ name: d.name || '', url: d.url || '' })),
            notes: form.notes || '',
        } as ItineraryReservation);
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-panel" style={{ maxWidth: '500px' }} onClick={e => e.stopPropagation()}>
                <div className="modal-header" style={{ padding: '1.5rem 2rem', borderBottom: '1px solid #f3f4f6', background: '#fff' }}>
                    <div>
                        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.25rem', fontWeight: 700, color: '#111827', margin: 0 }}>{item ? 'Edit Item' : 'Add Item'}</h2>
                        <p style={{ fontSize: '0.75rem', color: '#9CA3AF', margin: '4px 0 0' }}>Trip: {itineraryName}</p>
                    </div>
                    <button className="modal-close" onClick={onClose}><X size={20} /></button>
                </div>
                <form onSubmit={handleSubmit} className="modal-form">
                    <div className="modal-body" style={{ padding: '1.5rem 2rem' }}>
                        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                            <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', display: 'block' }}>Item Name</label>
                            <input className="field-input" value={form.itemName} onChange={e => set('itemName', e.target.value)} placeholder="e.g. Gorilla Permit, Chobe Lodge" required style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.85rem' }} />
                        </div>

                        <div className="form-grid" style={{ gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '1.25rem', marginBottom: '1.25rem' }}>
                            <div className="form-group">
                                <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', display: 'block' }}>Unit Cost</label>
                                <div style={{ position: 'relative' }}>
                                    <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#6b7280', fontSize: '0.85rem' }}>$</span>
                                    <input type="number" className="field-input" value={form.unitCost} onChange={e => set('unitCost', parseFloat(e.target.value) || 0)} style={{ width: '100%', padding: '0.65rem 0.85rem 0.65rem 1.75rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.85rem' }} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', display: 'block' }}>Quantity</label>
                                <input type="number" className="field-input" value={form.quantity} onChange={e => set('quantity', parseInt(e.target.value) || 1)} style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.85rem' }} />
                            </div>
                        </div>

                        <div className="form-group" style={{ marginBottom: '1.25rem', background: '#f9fafb', padding: '1rem', borderRadius: '10px', border: '1px dashed #e5e7eb' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#6B7280' }}>Total Calculated Amount</span>
                                <span style={{ fontSize: '1.1rem', fontWeight: 800, color: '#111827' }}>${form.amount.toLocaleString()}</span>
                            </div>
                        </div>

                        <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.25rem' }}>
                            <div className="form-group">
                                <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', display: 'block' }}>Reservation Status</label>
                                <select className="field-input" value={form.status} onChange={e => set('status', e.target.value)} style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.85rem' }}>
                                    <option>Not Reserved</option>
                                    <option>Pending</option>
                                    <option>Fully Reserved</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', display: 'block' }}>Payment Status</label>
                                <select className="field-input" value={form.paymentStatus} onChange={e => set('paymentStatus', e.target.value)} style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.85rem' }}>
                                    <option>Unpaid</option>
                                    <option>Partial</option>
                                    <option>Paid</option>
                                </select>
                            </div>
                        </div>

                        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                            <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', display: 'block' }}>Receipts / Documents</label>
                            
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <label style={{ cursor: 'pointer', background: '#fff', border: '1.5px dashed #e5e7eb', borderRadius: '8px', padding: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontSize: '0.82rem', color: '#6b7280' }}>
                                    <Plus size={16} /> Upload Receipts/Docs
                                    <input 
                                        type="file" 
                                        multiple 
                                        accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"
                                        style={{ display: 'none' }} 
                                        disabled={isUploading}
                                        onChange={async e => {
                                            if (e.target.files && e.target.files.length > 0) {
                                                const files = Array.from(e.target.files);
                                                setIsUploading(true);
                                                const newDocs = [];
                                                for (const file of files) {
                                                    try {
                                                        const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
                                                        const path = `reservations/${item?.id || 'new'}_temp/${Date.now()}_${safeName}`;
                                                        const storageRef = ref(storage, path);
                                                        await uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' });
                                                        const url = await getDownloadURL(storageRef);
                                                        newDocs.push({ name: file.name, url });
                                                    } catch (err: any) {
                                                        console.error("Upload error:", err);
                                                        if (err.code === 'storage/unauthorized') {
                                                            notify('error', `Permission denied for ${file.name}. Ensure you are logged in and under 30MB.`);
                                                        }
                                                    }
                                                }
                                                set('receiptDocs', [...(form.receiptDocs || []), ...newDocs]);
                                                setIsUploading(false);
                                            }
                                        }} 
                                    />
                                </label>
                                {isUploading && <span style={{ fontSize: '0.75rem', color: '#2563EB', fontWeight: 600 }}>Uploading documents...</span>}

                                {(form.receiptDocs || []).length > 0 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        {(form.receiptDocs || []).map((doc, idx) => (
                                            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f9fafb', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #f3f4f6' }}>
                                                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.name}</span>
                                                <button 
                                                    type="button" 
                                                    onClick={() => set('receiptDocs', (form.receiptDocs || []).filter((_, i) => i !== idx))} 
                                                    style={{ border: 'none', background: 'none', color: '#9ca3af', cursor: 'pointer', padding: '2px' }}
                                                >
                                                    <X size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {form.receiptDoc && (
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fef2f2', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #fee2e2' }}>
                                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#dc2626' }}>Legacy Receipt: {form.receiptDoc}</span>
                                        <button type="button" onClick={() => set('receiptDoc', '')} style={{ border: 'none', background: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={14} /></button>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                            <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', display: 'block' }}>Tracking Email Link / Reference (Optional)</label>
                            <input className="field-input" value={form.trackingEmailLink} onChange={e => set('trackingEmailLink', e.target.value)} placeholder="e.g. tracking code or URL" style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.85rem' }} />
                        </div>
                        <div className="form-group">
                            <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', display: 'block' }}>Notes (Optional)</label>
                            <textarea className="field-input" value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Reservation numbers, contacts..." rows={2} style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.85rem', resize: 'vertical' }} />
                        </div>
                    </div>
                    <div className="modal-footer" style={{ background: '#FAFAFA', borderTop: '1px solid #f3f4f6', padding: '1.1rem 1.75rem' }}>
                        <button type="button" className="btn-cancel" onClick={onClose} style={{ background: '#fff', border: '1px solid #D1D5DB', color: '#6B7280', padding: '0.5rem 1.1rem', borderRadius: '8px', fontSize: '0.82rem' }}>Cancel</button>
                        <button type="submit" disabled={isUploading} className="btn-save" style={{ background: isUploading ? '#9ca3af' : '#000', color: '#fff', border: 'none', padding: '0.5rem 1.25rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, boxShadow: '0 2px 8px rgba(0,0,0,0.2)', cursor: isUploading ? 'not-allowed' : 'pointer' }}><Save size={15} /> Save Item</button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════
// NEW ITINERARY GROUP MODAL (Extended for Editing)
// ═══════════════════════════════════════════════════════════
function NewItineraryGroupModal({ onClose, onSave, itineraries, editingGroup }: { onClose: () => void; onSave: (it: any) => void; itineraries: any[]; editingGroup?: any }) {
    const [form, setForm] = useState({
        code: editingGroup?.code || '',
        name: editingGroup?.name || '',
        selectedItinId: editingGroup?.id || '',
        status: editingGroup?.manualStatus || 'Not started',
    });

    const handleSelectItinerary = (id: string) => {
        if (editingGroup) return; // Disable selection when editing existing
        const itin = itineraries.find(it => it.id === id);
        if (itin) {
            setForm({
                ...form,
                selectedItinId: id,
                code: itin.id,
                name: itin.title || itin.name || '',
            });
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({
            id: editingGroup?.id || 'it-' + Math.random().toString(36).substr(2, 9),
            code: form.code || '',
            name: form.name || '',
            manualStatus: form.status || 'Not started',
            rawDays: editingGroup?.rawDays || [],
            fullData: editingGroup?.fullData || { days: [] }
        });
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-panel" style={{ maxWidth: '480px' }} onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <div className="modal-header-left">
                        <div className="modal-icon-box" style={{ background: '#111827' }}><MapIcon size={20} /></div>
                        <div>
                            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.25rem', fontWeight: 700, color: '#111827', margin: 0 }}>{editingGroup ? 'Edit Trip Details' : 'New Itinerary Entry'}</h2>
                            <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '4px 0 0' }}>{editingGroup ? 'Update trip metadata' : 'Link a trip for reservations'}</p>
                        </div>
                    </div>
                    <button className="modal-close" onClick={onClose}><X size={20} /></button>
                </div>
                <form onSubmit={handleSubmit} className="modal-form">
                    <div className="modal-body" style={{ padding: '2rem' }}>
                        {!editingGroup && (
                            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px', display: 'block' }}>Select Stored Itinerary</label>
                                <select
                                    className="field-input"
                                    value={form.selectedItinId}
                                    onChange={e => handleSelectItinerary(e.target.value)}
                                    style={{ width: '100%', padding: '0.75rem 1rem', border: '1px solid #E5E7EB', borderRadius: '10px', fontSize: '0.9rem', appearance: 'auto' }}
                                >
                                    <option value="">-- Choose Itinerary --</option>
                                    {itineraries.map(it => (
                                        <option key={it.id} value={it.id}>{it.title || it.name} ({it.id})</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px', display: 'block' }}>Trip ID / Reference Code</label>
                            <input
                                className="field-input"
                                value={form.code}
                                onChange={e => setForm({ ...form, code: e.target.value })}
                                placeholder="e.g. ESU-101"
                                required
                                style={{ width: '100%', padding: '0.75rem 1rem', border: '1px solid #E5E7EB', borderRadius: '10px', fontSize: '0.9rem' }}
                            />
                        </div>
                        <div className="form-group">
                            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px', display: 'block' }}>Trip Name / Destination</label>
                            <input
                                className="field-input"
                                value={form.name}
                                onChange={e => setForm({ ...form, name: e.target.value })}
                                placeholder="e.g. 10 Days Luxury Safari"
                                required
                                style={{ width: '100%', padding: '0.75rem 1rem', border: '1px solid #E5E7EB', borderRadius: '10px', fontSize: '0.9rem' }}
                            />
                        </div>

                        <div className="form-group" style={{ marginTop: '1.5rem' }}>
                            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px', display: 'block' }}>Reservation Status</label>
                            <select
                                className="field-input"
                                value={form.status}
                                onChange={e => setForm({ ...form, status: e.target.value })}
                                style={{ width: '100%', padding: '0.75rem 1rem', border: '1px solid #E5E7EB', borderRadius: '10px', fontSize: '0.9rem', appearance: 'auto' }}
                            >
                                <option value="Not started">Not started</option>
                                <option value="Pending Reservations">Pending Reservations</option>
                                <option value="Full Reservation">Full Reservation</option>
                            </select>
                        </div>
                    </div>
                    <div className="modal-footer" style={{ background: '#FAFAFA', borderTop: '1px solid #f3f4f6', padding: '1.25rem 2rem' }}>
                        <button type="button" className="btn-cancel" onClick={onClose} style={{ background: '#fff', border: '1px solid #D1D5DB', color: '#6B7280', padding: '0.6rem 1.25rem', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 600 }}>Cancel</button>
                        <button type="submit" className="btn-save" style={{ background: '#000', color: '#fff', border: 'none', padding: '0.6rem 1.5rem', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 700, boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>
                            {editingGroup ? <Save size={15} /> : <Plus size={15} />} {editingGroup ? 'Save Changes' : 'Link Trip'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════
// DOCUMENT MANAGER MODAL
// ═══════════════════════════════════════════════════════════
function DocumentManagerModal({
    documents = [],
    legacyDoc,
    item,
    onClose,
    onUploadFiles
}: {
    documents: { name: string, url: string }[];
    legacyDoc?: string;
    item: ItineraryReservation;
    onClose: () => void;
    onUploadFiles: (files: File[]) => Promise<void>;
}) {
    const { notify } = useNotification();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);

    // Merge legacy and new docs for display
    const allDocs = [...documents];
    if (legacyDoc) {
        allDocs.unshift({ name: 'Initial Receipt', url: legacyDoc });
    }

    const isImageFile = (name: string) => {
        const ext = name.toLowerCase().split('.').pop();
        return ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext || '');
    };

    const handleDownload = async (doc: { name: string, url: string }) => {
        try {
            // First attempt: fetch blob to trigger direct browser download (requires CORS)
            const response = await fetch(doc.url);
            if (!response.ok) throw new Error('Download failed');
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = doc.name;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(blobUrl);
        } catch (err) {
            console.warn('Direct download failed (possibly CORS). Falling back to new tab opening.', err);
            window.open(doc.url, '_blank');
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            setIsUploading(true);
            try {
                await onUploadFiles(files);
            } catch (err) {
                console.error("Upload failed:", err);
                notify("error", "Failed to upload one or more documents.");
            } finally {
                setIsUploading(false);
            }
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-panel" style={{ maxWidth: '400px', borderRadius: '16px' }} onClick={e => e.stopPropagation()}>
                <div className="modal-header" style={{ padding: '1rem 1.5rem', background: '#fff' }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>Document Manager</h3>
                    <button className="modal-close" onClick={onClose}><X size={18} /></button>
                </div>
                <div className="modal-body" style={{ padding: '1.5rem' }}>
                    <p style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '1rem' }}>Documents for: <strong>{item.itemName}</strong></p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto', marginBottom: '1.5rem' }}>
                        {allDocs.length === 0 ? (
                            <p style={{ textAlign: 'center', fontSize: '0.8rem', color: '#9ca3af', padding: '1rem' }}>No documents uploaded yet.</p>
                        ) : (
                            allDocs.map((doc, idx) => (
                                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f9fafb', padding: '0.75rem', borderRadius: '10px', border: '1px solid #f3f4f6' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
                                        {isImageFile(doc.name) ? (
                                            <div style={{ width: '32px', height: '32px', borderRadius: '6px', overflow: 'hidden', flexShrink: 0, border: '1px solid #e5e7eb' }}>
                                                <img src={doc.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            </div>
                                        ) : (
                                            <FileText size={18} color="#6b7280" style={{ flexShrink: 0 }} />
                                        )}
                                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{doc.name}</span>
                                    </div>
                                    <button
                                        onClick={() => handleDownload(doc)}
                                        style={{ background: '#000', color: '#fff', border: 'none', padding: '0.35rem 0.75rem', borderRadius: '6px', fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                                    >
                                        <Download size={12} /> Download
                                    </button>
                                </div>
                            ))
                        )}
                    </div>

                    <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '1.5rem' }}>
                        <input
                            type="file"
                            multiple
                            accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"
                            ref={fileInputRef}
                            style={{ display: 'none' }}
                            onChange={handleFileChange}
                        />
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploading}
                            style={{ width: '100%', padding: '0.75rem', background: '#f3f4f6', border: '2px dashed #d1d5db', borderRadius: '10px', color: '#111827', fontSize: '0.8rem', fontWeight: 700, cursor: isUploading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', opacity: isUploading ? 0.6 : 1 }}
                        >
                            {isUploading ? (
                                <>Uploading...</>
                            ) : (
                                <><Plus size={16} /> Upload More Documents</>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════
// MAIN RESERVATIONS PAGE
// ═══════════════════════════════════════════════════════════
export default function Reservations() {
    const { currentUser } = useAuth();
    const { notify } = useNotification();
    const [activeTab, setActiveTab] = useState('All Requests');
    const [searchTerm, setSearchTerm] = useState('');
    const [showNewBooking, setShowNewBooking] = useState(false);
    const [showNewItinModal, setShowNewItinModal] = useState(false);
    const [managingReservation, setManagingReservation] = useState<Reservation | null>(null);
    const [quotingReservation, setQuotingReservation] = useState<Reservation | null>(null);
    const [invoicingReservation, setInvoicingReservation] = useState<Reservation | null>(null);
    const [previewDoc, setPreviewDoc] = useState<{ res: Reservation; data: any; type: 'quote' | 'invoice' } | null>(null);
    const [itineraries, setItineraries] = useState<any[]>([]);

    // Itinerary Reservations State
    const [viewMode, setViewMode] = useState<'board' | 'itinerary'>('board');
    const [itineraryReservations, setItineraryReservations] = useState<ItineraryReservation[]>([]);
    const [expandedItinId, setExpandedItinId] = useState<string | null>(null);
    const [showItinEntryModal, setShowItinEntryModal] = useState<boolean>(false);
    const [editingItinRes, setEditingItinRes] = useState<ItineraryReservation | null>(null);
    const [selectedTripForAdd, setSelectedTripForAdd] = useState<string | null>(null);
    const [editingItinGroup, setEditingItinGroup] = useState<any | null>(null);
    const [viewingDocsForItem, setViewingDocsForItem] = useState<ItineraryReservation | null>(null);

    const tabs = ['All Requests', 'Pending Payment', 'Confirmations', 'Completed', 'Cancelled'];


    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [properties, setProperties] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const computedStats = React.useMemo(() => {
        const now = new Date();
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(now.getDate() + 30);

        const upcomingReservations = reservations.filter(r => {
            if (!r.startDate) return false;
            const start = new Date(r.startDate);
            return start >= now && start <= thirtyDaysFromNow;
        });

        const upcomingCount = upcomingReservations.length;
        const upcomingValue = upcomingReservations.reduce((sum, r) => {
            if (!r.amount || typeof r.amount !== 'string') return sum;
            return sum + (parseFloat(r.amount.replace(/[^0-9.]/g, '')) || 0);
        }, 0);

        const pendingReservations = reservations.filter(r => r.status === 'Pending Deposit' || r.status === 'Partially Paid');
        const pendingCount = pendingReservations.length;
        const pendingValue = pendingReservations.reduce((sum, r) => {
            if (!r.amount || typeof r.amount !== 'string') return sum;
            return sum + (parseFloat(r.amount.replace(/[^0-9.]/g, '')) || 0);
        }, 0);

        const newInquiries = reservations.filter(r => r.status === 'New Inquiry');
        const unreadCount = newInquiries.length;
        const inquiryValue = newInquiries.reduce((sum, r) => {
            if (!r.amount || typeof r.amount !== 'string') return sum;
            return sum + (parseFloat(r.amount.replace(/[^0-9.]/g, '')) || 0);
        }, 0);

        return [
            { 
                label: 'Upcoming Departures', 
                value: upcomingCount, 
                icon: Plane, 
                badge: upcomingValue > 0 ? `$${upcomingValue.toLocaleString()}` : 'Next 30d', 
                badgeColor: '#10b981', 
                iconBg: '#dbeafe', 
                iconColor: '#2563eb' 
            },
            { 
                label: 'Pending Actions', 
                value: pendingCount, 
                icon: Clock, 
                badge: pendingValue > 0 ? `$${pendingValue.toLocaleString()}` : 'Clear', 
                badgeColor: pendingCount > 0 ? '#ef4444' : '#10b981', 
                iconBg: '#fff7ed', 
                iconColor: '#d97706' 
            },
            { 
                label: 'Unread Enquiries', 
                value: unreadCount, 
                icon: Mail, 
                badge: inquiryValue > 0 ? `$${inquiryValue.toLocaleString()}` : (unreadCount > 0 ? 'New' : null), 
                badgeColor: '#9333ea', 
                iconBg: '#f3e8ff', 
                iconColor: '#9333ea' 
            },
        ];
    }, [reservations]);

    const filteredReservations = React.useMemo(() => {
        return reservations.filter(res => {
            const searchLower = searchTerm.toLowerCase();
            const matchesSearch = !searchTerm ||
                res.id.toLowerCase().includes(searchLower) ||
                (res.guestNames && res.guestNames.toLowerCase().includes(searchLower)) ||
                res.lodge.toLowerCase().includes(searchLower) ||
                res.agent.toLowerCase().includes(searchLower) ||
                (res.requestDetail && res.requestDetail.toLowerCase().includes(searchLower));

            if (!matchesSearch) return false;

            if (activeTab === 'All Requests') return true;
            if (activeTab === 'Pending Payment') return res.paymentStatus === 'Not Paid' || res.paymentStatus === 'Paid Half';
            if (activeTab === 'Confirmations') return res.status === 'Confirmed';
            if (activeTab === 'Cancelled') return res.status === 'Cancelled';

            return true;
        });
    }, [reservations, searchTerm, activeTab]);

    const filteredItineraries = React.useMemo(() => {
        return itineraries.filter(it => {
            const searchLower = searchTerm.toLowerCase();
            const matchesMeta = !searchTerm ||
                it.code.toLowerCase().includes(searchLower) ||
                it.name.toLowerCase().includes(searchLower) ||
                (it.manualStatus && it.manualStatus.toLowerCase().includes(searchLower));
            
            if (matchesMeta) return true;

            // Check if any reservation items within this itinerary match the search
            const hasMatchingItems = itineraryReservations.some(r => 
                r.itineraryId === it.id && (
                    r.itemName.toLowerCase().includes(searchLower) ||
                    (r.notes && r.notes.toLowerCase().includes(searchLower))
                )
            );

            return hasMatchingItems;
        });
    }, [itineraries, searchTerm, itineraryReservations]);

    // ── Load shared (non-UID-scoped) data: itineraries & itinerary reservations ──
    const loadSharedData = React.useCallback(async () => {
        try {
            const [allItins, itinResSnap] = await Promise.all([
                itineraryDB.getAll(),
                getDocs(collection(db, "itinerary_reservations")),
            ]);

            if (allItins.length > 0) {
                const uniqueItins = Array.from(new Map(allItins.map((it: any) => [it.id, it])).values());
                setItineraries(uniqueItins as any[]);
            }

            const loadedItinRes = itinResSnap.docs.map(d => d.data() as ItineraryReservation);
            if (loadedItinRes.length > 0) setItineraryReservations(loadedItinRes);
        } catch (err) {
            console.warn('[Reservations] Error loading shared itinerary data:', err);
        }
    }, []);

    // ── Load UID-scoped reservations & properties ──────────────────────────────
    const loadReservationsData = React.useCallback(async () => {
        setIsLoading(true);
        setErrorMsg(null);
        try {
            const user = currentUser;
            if (!user) {
                setErrorMsg('Not authenticated. Please log in again.');
                setIsLoading(false);
                return;
            }

            // Global CRM query — intentionally fetches all reservations across agents.
            // Safe as long as firestore.rules permits agents to view the CRM board.
            const resQuery = query(
                collection(db, "reservations")
            );

            const [resSnap, propSnap] = await Promise.all([
                getDocs(resQuery),
                getDocs(collection(db, "properties")),
            ]);

            const loadedRes = resSnap.docs.map(d => d.data() as Reservation);
            setReservations(loadedRes);

            const propertiesList = propSnap.docs.map(d => ({ id: d.id, ...d.data() }));
            setProperties(propertiesList);

            // Load shared data in parallel
            await loadSharedData();
        } catch (err: any) {
            console.error('[Reservations] Error loading data:', err);
            setErrorMsg(err?.message || 'Failed to load reservations. Please refresh.');
        } finally {
            setIsLoading(false);
        }
    }, [currentUser, loadSharedData]);

    // ── Single mount effect ────────────────────────────────────────────────────
    React.useEffect(() => {
        loadReservationsData();
    }, [loadReservationsData]);

    // ── Re-fetch shared data when switching to itinerary view only ────────────
    React.useEffect(() => {
        if (viewMode === 'itinerary') {
            loadSharedData();
        }
    }, [viewMode, loadSharedData]);

    const handleNewBookingSave = async (res: Reservation) => {
        try {
            const resWithTimestamp = { ...res, createdAt: res.createdAt || new Date().toISOString() };
            await setDoc(doc(db, "reservations", res.uid), resWithTimestamp);
            setReservations(prev => [resWithTimestamp, ...prev]);
            setShowNewBooking(false);
        } catch (e) {
            console.error('Error saving booking', e);
        }
    };

    const handleSaveItinRes = async (res: ItineraryReservation) => {
        try {
            await setDoc(doc(db, "itinerary_reservations", res.id), res);
            setItineraryReservations(prev => {
                const exists = prev.find(r => r.id === res.id);
                if (exists) return prev.map(r => r.id === res.id ? res : r);
                return [...prev, res];
            });
            setShowItinEntryModal(false);
            setEditingItinRes(null);
        } catch (e) {
            console.error('Error saving itin res', e);
        }
    };

    // Build a timeline from activities (reusable helper)
    // itinDays is optional: if provided, each day header gets the real date from the itinerary
    const buildTimeline = (acts: Activity[], itinDays?: any[]) => {
        const sorted = [...acts].sort((a, b) => {
            if (a.day !== b.day) return a.day - b.day;
            return parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time);
        });
        const timeline: any[] = [];
        let currentDay = -1;
        sorted.forEach(a => {
            if (a.day !== currentDay) {
                currentDay = a.day;
                // Look up the real date from itinerary day data (dayNumber is 1-indexed)
                const matchDay = itinDays && itinDays[currentDay - 1];
                const dayDate = matchDay?.date || '';
                const dayDest = matchDay?.destination && matchDay.destination !== 'Select Destination'
                    ? matchDay.destination : 'Safari Schedule';
                timeline.push({ 
                    title: `DAY ${currentDay}`, 
                    desc: dayDest, 
                    time: '---', 
                    isHeader: true,
                    date: dayDate   // real calendar date from itinerary builder
                });
            }
            timeline.push({ title: a.name, desc: a.place, time: a.time, done: false, active: false });
        });
        if (timeline.length > 1) {
            const firstRealIndex = timeline.findIndex(t => !t.isHeader);
            if (firstRealIndex !== -1) timeline[firstRealIndex].active = true;
        }
        return timeline;
    };

    const handleUpdateBooking = async (updated: Reservation, originalUid?: string) => {
        const targetUid = originalUid || updated.uid;
        try {
            await setDoc(doc(db, "reservations", targetUid), updated);
            setReservations(prev => prev.map(r => r.uid === targetUid ? updated : r));
            setManagingReservation(null);
        } catch (e) { console.error('Error updating reservation', e); }

        // Sync tracked trip activities if this booking is being tracked
        if (currentUser) {
            try {
                const trackedTrips = await userDB.getTrackedTrips(currentUser.uid);
                const tripIndex = trackedTrips.findIndex((t: any) => t.id === updated.id);
                if (tripIndex !== -1) {
                    const trip = trackedTrips[tripIndex];
                    
                    // Find itinerary name for title sync
                    let itineraryTitle = "";
                    if (updated.itineraryId) {
                        const itin = (itineraries || []).find(i => i.id === updated.itineraryId);
                        if (itin) itineraryTitle = itin.title || itin.name || "";
                    }

                    // Update basic info
                    trip.title = itineraryTitle || updated.lodge || updated.requestDetail || `Trip ${updated.id}`;
                    trip.dates = updated.dates;
                    trip.agent = updated.agent;
                    trip.totalPax = updated.totalPax;
                    trip.status = updated.status;
                    trip.statusColor = updated.statusColor;
                    // Rebuild activity timeline from updated activities
                    if (updated.dailyActivities && updated.dailyActivities.length > 0) {
                        trip.activities = buildTimeline(updated.dailyActivities);
                    }
                    trackedTrips[tripIndex] = trip;
                    await userDB.saveTrackedTrips(currentUser.uid, trackedTrips);
                }
            } catch (err) {
                console.error('Failed to sync tracked trip', err);
            }
        }
    };

    const handleNewItinerarySave = async (it: any) => {
        try {
            await itineraryDB.save(it);
            setItineraries(prev => [it, ...prev]);
            setShowNewItinModal(false);
        } catch (err) {
            console.error('Failed to save itinerary item:', err);
            notify('error', 'Failed to save itinerary. Please check storage.');
        }
    };
    const [trackedIds, setTrackedIds] = useState<Set<string>>(new Set());
    React.useEffect(() => {
        const fetchTracked = async () => {
            try {
                const snap = await getDocs(collection(db, "tracked_trips"));
                if (!snap.empty) {
                    setTrackedIds(new Set(snap.docs.map(doc => doc.id)));
                }
            } catch (err) {
                console.error("Failed to fetch tracked trips", err);
            }
        };
        fetchTracked();
    }, []);

    const handleStartTrip = async (res: Reservation) => {
        try {
            // Find itinerary name for initial tracking entry
            let itineraryTitle = "";
            if (res.itineraryId) {
                const itin = (itineraries || []).find(i => i.id === res.itineraryId);
                if (itin) itineraryTitle = itin.title || itin.name || "";
            }

            // Look up linked itinerary's fullData.days for per-day dates
            let itinDays: any[] | undefined;
            if (res.itineraryId) {
                const itin = (itineraries || []).find(i => i.id === res.itineraryId);
                if (itin?.fullData?.days) itinDays = itin.fullData.days;
            }

            const tripEntry = {
                id: res.id,
                title: itineraryTitle || res.lodge || res.requestDetail || `Trip ${res.id}`,
                dates: res.dates,
                agent: res.agent,
                totalPax: res.totalPax,
                status: res.status,
                statusColor: res.statusColor,
                routeName: itineraryTitle || res.lodge || 'Standard Route',
                delayMinutes: 0,
                startedAt: new Date().toISOString(),
                activities: res.dailyActivities && res.dailyActivities.length > 0
                    ? buildTimeline(res.dailyActivities, itinDays)
                    : [
                        { title: 'Trip Commenced', desc: `${res.lodge || 'Safari'} – ${res.dates || ''}`, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), done: true },
                        { title: 'Guests Check-in', desc: `${res.totalPax || 1} Pax arriving`, time: '+2h', done: false, active: true },
                        { title: 'Safari Activity', desc: 'Game drive scheduled', time: 'Next AM', done: false },
                        { title: 'Check-out', desc: 'Final day', time: (res.dates && typeof res.dates === 'string' && res.dates.includes(' - ')) ? res.dates.split(' - ')[1] : 'TBD', done: false },
                    ],
            };
            
            await setDoc(doc(db, "tracked_trips", res.id), tripEntry);
            setTrackedIds(prev => new Set([...prev, res.id]));
        } catch (err) {
            console.error("Failed to start trip in Firestore", err);
        }
    };

    return (
        <div className="reservations-container">
            {/* ── Loading Skeleton ──────────────────────────────────────────── */}
            {isLoading && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1rem 0' }}>
                    {[1, 2, 3].map(i => (
                        <div key={i} style={{
                            background: '#fff', border: '1px solid #e5e7eb', borderRadius: '16px',
                            padding: '1.5rem', display: 'flex', gap: '1.5rem', alignItems: 'center',
                            animation: 'reservations-skeleton-pulse 1.5s ease-in-out infinite',
                            opacity: 1 - (i - 1) * 0.2,
                        }}>
                            <div style={{ width: '80px', height: '80px', borderRadius: '12px', background: '#f3f4f6', flexShrink: 0 }} />
                            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                <div style={{ height: '16px', background: '#f3f4f6', borderRadius: '8px', width: '60%' }} />
                                <div style={{ height: '12px', background: '#f3f4f6', borderRadius: '8px', width: '40%' }} />
                                <div style={{ height: '12px', background: '#f3f4f6', borderRadius: '8px', width: '80%' }} />
                            </div>
                        </div>
                    ))}
                    <style>{`
                        @keyframes reservations-skeleton-pulse {
                            0%, 100% { opacity: 1; }
                            50% { opacity: 0.6; }
                        }
                    `}</style>
                </div>
            )}

            {/* ── Error Banner ──────────────────────────────────────────────── */}
            {errorMsg && !isLoading && (
                <div style={{
                    background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px',
                    padding: '1rem 1.5rem', marginBottom: '1rem', display: 'flex',
                    alignItems: 'center', gap: '1rem', color: '#dc2626',
                }}>
                    <span style={{ fontSize: '1.25rem' }}>⚠️</span>
                    <div>
                        <strong style={{ display: 'block', marginBottom: '2px' }}>Could not load reservations</strong>
                        <span style={{ fontSize: '0.85rem', color: '#991b1b' }}>{errorMsg}</span>
                    </div>
                    <button
                        onClick={loadReservationsData}
                        style={{ marginLeft: 'auto', padding: '0.5rem 1rem', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* ── Main Content (only shown when not loading) ────────────────── */}
            {!isLoading && (
            <div style={{ display: 'contents' }}>

            <header className="board-header">
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.4rem' }}>
                        <h1>{viewMode === 'board' ? 'Reservations Board' : 'Itinerary Reservations'}</h1>
                        <div className="view-toggle">
                            <button className={viewMode === 'board' ? 'active' : ''} onClick={() => setViewMode('board')}>Board</button>
                            <button className={viewMode === 'itinerary' ? 'active' : ''} onClick={() => setViewMode('itinerary')}>Itinerary</button>
                        </div>
                    </div>
                    <p className="subtitle">
                        {viewMode === 'board'
                            ? 'Manage safari bookings, payments, and client communications.'
                            : 'Track individual reservation items (accommodations, activities, etc.) per itinerary.'}
                    </p>
                </div>
                <div className="header-right">
                    <div className="search-box">
                        <Search size={16} />
                        <input type="text" placeholder="Search by Trip ID, Guest..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                    </div>
                    <button className="btn-new-booking" onClick={() => viewMode === 'board' ? setShowNewBooking(true) : setShowNewItinModal(true)}>
                        <Plus size={16} />
                        <span>{viewMode === 'board' ? 'New Booking' : 'New Entry'}</span>
                    </button>
                </div>
            </header>

            {viewMode === 'board' ? (
                <>
                    {/* Stats Row */}
                    <div className="stats-row">
                        {computedStats.map((stat, i) => (
                            <div key={i} className="stat-card">
                                <div className="stat-top">
                                    <div className="stat-icon" style={{ backgroundColor: stat.iconBg }}>
                                        <stat.icon size={20} color={stat.iconColor} />
                                    </div>
                                    {stat.badge && (
                                        <span className="stat-badge" style={{ backgroundColor: `${stat.badgeColor}18`, color: stat.badgeColor }}>{stat.badge}</span>
                                    )}
                                </div>
                                <div className="stat-bottom">
                                    <h3>{stat.value}</h3>
                                    <p>{stat.label}</p>
                                </div>
                            </div>
                        ))}
                        <div className="stat-card stat-card-dark">
                            <div className="stat-top">
                                <span className="filter-label">Active Filter</span>
                                <Filter size={16} color="#9ca3af" />
                            </div>
                            <div className="stat-bottom">
                                <div className="filter-chips">
                                    <span className="filter-chip">May 2025</span>
                                    <span className="filter-chip">Kenya</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="tab-bar">
                        {tabs.map(tab => (
                            <button key={tab} className={`tab-btn ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>{tab}</button>
                        ))}
                    </div>

                    {/* Reservation Cards */}
                    <div className="reservation-list">
                        {filteredReservations.map((res, idx) => (
                            <div key={res.uid || `fallback-${res.id}-${idx}`} className="res-card" onClick={() => setManagingReservation(res)}>
                                <div className="res-border" style={{ backgroundColor: res.borderColor }} />
                                <div className="res-content">
                                    <div className="res-trip-info">
                                        <div className="res-status-line">
                                            <span className="res-status" style={{ color: res.statusColor }}>{res.status.toUpperCase()}</span>
                                            <span className="status-dot" style={{ backgroundColor: res.statusColor }} />
                                        </div>
                                        <h3 className="trip-id">Trip #{res.id}</h3>
                                        <div className="trip-meta"><Calendar size={13} /><span>{res.dates}</span></div>
                                        <div className="trip-meta"><User size={13} /><span>Agent: {res.agent}</span></div>
                                    </div>
                                    <div className="res-details-grid">
                                        <div className="detail-col">
                                            <span className="detail-label">GUESTS</span>
                                            <div className="guest-avatars">
                                                {res.guests.map((g, i) => (
                                                    <div key={i} className="guest-avatar" style={{ backgroundColor: g.bg }}>
                                                        {g.initials ? <span>{g.initials}</span> : <User size={14} color="#fff" />}
                                                    </div>
                                                ))}
                                                {res.extraGuests > 0 && <div className="guest-avatar guest-extra">+{res.extraGuests}</div>}
                                            </div>
                                            <span className="detail-sub">Total: {res.totalPax} Pax</span>
                                        </div>
                                        <div className="detail-col">
                                            <span className="detail-label">{res.request ? 'REQUEST' : 'ACCOMMODATIONS'}</span>
                                            <div className="accom-chips">
                                                {res.request ? (
                                                    <span className="accom-chip accom-chip-blue">{res.request}</span>
                                                ) : (
                                                    res.accommodations.map((a, i) => <span key={i} className="accom-chip">{a}</span>)
                                                )}
                                            </div>
                                            <span className="detail-sub">{res.requestDetail || res.lodge}</span>
                                        </div>
                                        <div className="detail-col">
                                            <span className="detail-label">{res.request ? 'STATUS' : 'PAYMENT STATUS'}</span>
                                            <span className="payment-badge" style={{ backgroundColor: res.paymentBg, color: res.paymentColor, borderColor: `${res.paymentColor}30` }}>
                                                <span className="payment-dot" style={{ backgroundColor: res.paymentColor }} />{res.paymentStatus}
                                            </span>
                                            <span className="detail-sub">{res.amount}</span>
                                        </div>
                                    </div>
                                    <div className="res-workflow">
                                        <div className="workflow-header">
                                            <span className="workflow-label">Workflow</span>
                                            <button className="btn-more" onClick={e => e.stopPropagation()}><MoreHorizontal size={16} /></button>
                                        </div>
                                        <div className="workflow-actions">
                                            {res.actions.includes('email') && <button className="btn-action btn-action-secondary" onClick={e => e.stopPropagation()}><Mail size={13} /> Email</button>}
                                            {res.actions.includes('manage') && <button className="btn-action btn-action-primary" onClick={(e) => { e.stopPropagation(); setManagingReservation(res); }}><Edit size={13} /> Manage</button>}
                                            {res.actions.includes('remind') && <button className="btn-action btn-action-secondary" onClick={e => e.stopPropagation()}><Bell size={13} /> Remind</button>}
                                            {res.actions.includes('details') && <button className="btn-action btn-action-outline" onClick={(e) => { e.stopPropagation(); setManagingReservation(res); }}>Details</button>}
                                            {res.actions.includes('quote') && <button className="btn-action btn-action-blue" style={{ flex: 1 }} onClick={(e) => { e.stopPropagation(); setQuotingReservation(res); }}>Create Quote</button>}
                                            {res.actions.includes('invoice') && <button className="btn-action btn-action-secondary" onClick={(e) => { e.stopPropagation(); setInvoicingReservation(res); }}><Mail size={13} /> Invoice</button>}
                                            {res.actions.includes('view') && <button className="btn-action btn-action-outline" onClick={(e) => { e.stopPropagation(); setManagingReservation(res); }}>View</button>}
                                            {res.itineraryId && (
                                                <button
                                                    className="btn-action btn-action-outline"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        window.location.href = `/itineraries?id=${res.itineraryId}`;
                                                    }}
                                                >
                                                    <MapIcon size={13} /> View Itinerary
                                                </button>
                                            )}
                                            {res.status === 'Confirmed' && (
                                                <button
                                                    className={`btn-action ${trackedIds.has(res.id) ? 'btn-tracking-active' : 'btn-start-trip'}`}
                                                    onClick={(e) => { e.stopPropagation(); handleStartTrip(res); }}
                                                    disabled={trackedIds.has(res.id)}
                                                    title={trackedIds.has(res.id) ? 'Already being tracked' : 'Start tracking this trip'}
                                                >
                                                    {trackedIds.has(res.id) ? '✓ Tracking' : '▶ Start Trip'}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            ) : (
                <div className="itinerary-reservations-view">
                    <div className="reservation-list">
                        {filteredItineraries.length === 0 ? (
                            <div className="empty-state">
                                <Plus size={40} color="#e5e7eb" />
                                <p>{searchTerm ? 'No results for search.' : 'No itineraries found. Create one in the Itinerary Builder first.'}</p>
                            </div>
                        ) : (
                            filteredItineraries.map((it, idx) => {
                                const tripReservations = itineraryReservations.filter(r => r.itineraryId === it.id);
                                const tripTotal = tripReservations.reduce((sum, r) => sum + (r.amount || 0), 0);
                                const isExpanded = expandedItinId === it.id;

                                return (
                                    <div key={`${it.id}-${idx}`} className="res-card-group" style={{ marginBottom: '1.5rem' }}>
                                        <div
                                            className={`res-card ${isExpanded ? 'active-card' : ''}`}
                                            onClick={() => setExpandedItinId(isExpanded ? null : it.id)}
                                            style={{ borderColor: isExpanded ? '#000' : '#e5e7eb' }}
                                        >
                                            <div className="res-border" style={{ backgroundColor: '#111827' }} />
                                            <div className="res-content" style={{ gridTemplateColumns: '1.5fr 1fr 1fr' }}>
                                                <div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                        <div>
                                                            <div className="res-status-line">
                                                                {(() => {
                                                                    const displayStatus = it.manualStatus || (tripReservations.length === 0 ? 'Not started' : '');
                                                                    
                                                                    if (displayStatus === 'Not started') return (
                                                                        <>
                                                                            <div className="status-dot" style={{ backgroundColor: '#94a3b8' }} />
                                                                            <span className="res-status" style={{ color: '#94a3b8' }}>NOT STARTED</span>
                                                                        </>
                                                                    );
                                                                    if (displayStatus === 'Full Reservation') return (
                                                                        <>
                                                                            <div className="status-dot" style={{ backgroundColor: '#10b981' }} />
                                                                            <span className="res-status" style={{ color: '#10b981' }}>FULL RESERVATION</span>
                                                                        </>
                                                                    );
                                                                    if (displayStatus === 'Pending Reservations') return (
                                                                        <>
                                                                            <div className="status-dot" style={{ backgroundColor: '#f59e0b' }} />
                                                                            <span className="res-status" style={{ color: '#f59e0b' }}>PENDING RESERVATIONS</span>
                                                                        </>
                                                                    );

                                                                    // Fallback to calculation if no manual status
                                                                    const statuses = tripReservations.map(r => r.status);
                                                                    const allReserved = statuses.length > 0 && statuses.every(s => s === 'Fully Reserved');
                                                                    if (allReserved) return (
                                                                        <>
                                                                            <div className="status-dot" style={{ backgroundColor: '#10b981' }} />
                                                                            <span className="res-status" style={{ color: '#10b981' }}>FULL RESERVATION</span>
                                                                        </>
                                                                    );
                                                                    return (
                                                                        <>
                                                                            <div className="status-dot" style={{ backgroundColor: '#f59e0b' }} />
                                                                            <span className="res-status" style={{ color: '#f59e0b' }}>PENDING RESERVATIONS</span>
                                                                        </>
                                                                    );
                                                                })()}
                                                            </div>
                                                            <h3 className="trip-id">{it.code}</h3>
                                                            <div className="trip-meta">
                                                                <MapPin size={14} />
                                                                <span>{it.name}</span>
                                                            </div>
                                                        </div>
                                                        <button
                                                            className="btn-action-outline"
                                                            onClick={(e) => { e.stopPropagation(); setEditingItinGroup(it); setShowNewItinModal(true); }}
                                                            style={{ padding: '0.4rem', borderRadius: '8px', border: '1px solid #e5e7eb' }}
                                                            title="Edit Trip Metadata"
                                                        >
                                                            <Edit size={16} />
                                                        </button>
                                                    </div>
                                                </div>

                                                <div className="res-details-grid" style={{ gridTemplateColumns: '1fr', border: 'none' }}>
                                                    <div className="detail-col">
                                                        <span className="detail-label">Items Count</span>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                            <CheckCircle size={16} color="#6b7280" />
                                                            <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>{tripReservations.length} items</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="res-workflow" style={{ border: 'none', alignItems: 'flex-end', justifyContent: 'center' }}>
                                                    <div className="detail-col" style={{ textAlign: 'right' }}>
                                                        <span className="detail-label">Total Reserved</span>
                                                        <span style={{ fontSize: '1.4rem', fontWeight: 800, color: '#111827' }}>${tripTotal.toLocaleString()}</span>
                                                    </div>
                                                    <div style={{ marginTop: '10px' }}>
                                                        <button className="btn-action-outline" style={{ pointerEvents: 'none' }}>
                                                            {isExpanded ? 'Close Details' : 'View Breakdown'}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {isExpanded && (
                                            <div className="res-table-wrap" style={{ marginTop: '1rem', borderTop: 'none', borderRadius: '0 0 16px 16px', animation: 'slideDown 0.3s ease-out' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem 0 1rem 0' }}>
                                                    <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Breakdown of Reservations</h4>
                                                    <button className="btn-new-booking" onClick={(e) => { e.stopPropagation(); setSelectedTripForAdd(it.id); setEditingItinRes(null); setShowItinEntryModal(true); }}>
                                                        <Plus size={16} /> Add Item
                                                    </button>
                                                </div>
                                                <table className="itin-detail-table doc-table" style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'separate', borderSpacing: '0 8px' }}>
                                                    <thead>
                                                        <tr>
                                                            <th style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', width: '16%' }}>Item Name</th>
                                                            <th style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', width: '9%' }}>Unit Cost</th>
                                                            <th style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', width: '5%' }}>Qty</th>
                                                            <th style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', width: '9%' }}>Total</th>
                                                            <th style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', width: '10%' }}>Res. Status</th>
                                                            <th style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', width: '9%' }}>Payment</th>
                                                            <th style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', width: '13%' }}>Notes</th>
                                                            <th style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', width: '10%', textAlign: 'center' }}>Email</th>
                                                            <th style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', width: '10%', textAlign: 'center' }}>Document</th>
                                                            <th style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right', width: '9%' }}>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {tripReservations.length === 0 ? (
                                                            <tr><td colSpan={10} style={{ textAlign: 'center', color: '#6b7280', padding: '3rem' }}>No reservation items added yet for this trip.</td></tr>
                                                        ) : (
                                                            tripReservations.map((r, rIdx) => (
                                                                <tr key={`${r.id}-${rIdx}`}>
                                                                    <td style={{ fontSize: '0.82rem', fontWeight: 600, color: '#111827' }}>{r.itemName}</td>
                                                                    <td style={{ fontSize: '0.82rem', fontWeight: 500, color: '#374151' }}>${(r.unitCost || 0).toLocaleString()}</td>
                                                                    <td style={{ fontSize: '0.82rem', fontWeight: 500, color: '#374151' }}>{r.quantity || 1}</td>
                                                                    <td style={{ fontSize: '0.82rem', fontWeight: 700, color: '#111827' }}>${(r.amount || 0).toLocaleString()}</td>
                                                                    <td>
                                                                        <span className={`status-badge stat-${r.status.replace(/\s+/g, '')}`} style={{ fontSize: '0.7rem', padding: '0.25rem 0.5rem' }}>{r.status}</span>
                                                                    </td>
                                                                    <td>
                                                                        <span className={`status-badge stat-${r.paymentStatus}`} style={{ fontSize: '0.7rem', padding: '0.25rem 0.5rem' }}>{r.paymentStatus}</span>
                                                                    </td>
                                                                    <td style={{ fontSize: '0.82rem', fontWeight: 500, color: '#374151', whiteSpace: 'normal', wordBreak: 'break-word', verticalAlign: 'middle' }}>
                                                                        {r.notes || <span style={{ color: '#e5e7eb' }}>—</span>}
                                                                    </td>
                                                                    <td style={{ verticalAlign: 'middle', textAlign: 'center' }}>
                                                                        {r.trackingEmailLink ? (
                                                                            <div style={{ display: 'flex', justifyContent: 'center' }}>
                                                                                <a
                                                                                    href={r.trackingEmailLink.startsWith('http') ? r.trackingEmailLink : `/emails?search=${encodeURIComponent(r.trackingEmailLink)}`}
                                                                                    className="btn-open-email"
                                                                                    style={{ background: '#000', color: '#fff', border: 'none', padding: '0.25rem 0.6rem', borderRadius: '6px', fontSize: '0.68rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}
                                                                                >
                                                                                    <Mail size={12} /> Open Email
                                                                                </a>
                                                                            </div>
                                                                        ) : (
                                                                            <span style={{ fontSize: '0.62rem', color: '#94a3b8', fontStyle: 'italic', display: 'block', textAlign: 'center' }}>No email tracked</span>
                                                                        )}
                                                                    </td>
                                                                    <td style={{ verticalAlign: 'middle', textAlign: 'center' }}>
                                                                        {(r.receiptDocs?.length || 0) > 0 || r.receiptDoc ? (
                                                                            <div style={{ display: 'flex', justifyContent: 'center' }}>
                                                                                <button
                                                                                    className="btn-action-primary"
                                                                                    onClick={(e) => { e.stopPropagation(); setViewingDocsForItem(r); }}
                                                                                    style={{ background: '#000', color: '#fff', fontSize: '0.68rem', padding: '0.25rem 0.6rem', borderRadius: '6px', border: 'none', display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer', whiteSpace: 'nowrap' }}
                                                                                >
                                                                                    <FileText size={12} /> View Uploads {(r.receiptDocs?.length || 0) + (r.receiptDoc ? 1 : 0) > 0 ? `(${(r.receiptDocs?.length || 0) + (r.receiptDoc ? 1 : 0)})` : ''}
                                                                                </button>
                                                                            </div>
                                                                        ) : (
                                                                            <button
                                                                                className="btn-action-outline"
                                                                                onClick={(e) => { e.stopPropagation(); setViewingDocsForItem(r); }}
                                                                                style={{ fontSize: '0.62rem', padding: '0.25rem 0.6rem', borderRadius: '6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                                                                            >
                                                                                <Plus size={12} /> Add Docs
                                                                            </button>
                                                                        )}
                                                                    </td>
                                                                    <td style={{ textAlign: 'right' }}>
                                                                        <button
                                                                            className="btn-action-outline"
                                                                            style={{ padding: '0.3rem 0.6rem', fontSize: '0.7rem' }}
                                                                            onClick={(e) => { e.stopPropagation(); setEditingItinRes(r); setSelectedTripForAdd(it.id); setShowItinEntryModal(true); }}
                                                                        >
                                                                            Edit
                                                                        </button>
                                                                    </td>
                                                                </tr>
                                                            ))
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}

            {showItinEntryModal && (
                <ItineraryReservationModal
                    item={editingItinRes}
                    itineraryId={selectedTripForAdd || ''}
                    itineraryName={itineraries.find(i => i.id === selectedTripForAdd)?.name || 'Unknown Trip'}
                    onClose={() => { setShowItinEntryModal(false); setEditingItinRes(null); setSelectedTripForAdd(null); }}
                    onSave={handleSaveItinRes}
                />
            )}

            {/* Modals - Rendered at the end to ensure they are on top */}
            {showNewBooking && (
                <NewBookingModal
                    onClose={() => setShowNewBooking(false)}
                    onSave={handleNewBookingSave}
                    properties={properties}
                    itineraries={itineraries}
                />
            )
            }

            {showNewItinModal && (
                <NewItineraryGroupModal
                    onClose={() => { setShowNewItinModal(false); setEditingItinGroup(null); }}
                    onSave={handleNewItinerarySave}
                    itineraries={itineraries}
                    editingGroup={editingItinGroup}
                />
            )}

            {viewingDocsForItem && (
                <DocumentManagerModal
                    item={viewingDocsForItem}
                    documents={viewingDocsForItem.receiptDocs || []}
                    legacyDoc={viewingDocsForItem.receiptDoc}
                    onClose={() => setViewingDocsForItem(null)}
                    onUploadFiles={async (files) => {
                        if (!currentUser) {
                            notify('error', 'Please log in to upload documents.');
                            return;
                        }
                        const newDocs = [];
                        for (const file of files) {
                            try {
                                const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
                                const path = `reservations/${viewingDocsForItem.id}/${safeName}`;
                                const storageRef = ref(storage, path);
                                await uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' });
                                const url = await getDownloadURL(storageRef);
                                newDocs.push({ name: file.name, url });
                            } catch (err: any) {
                                console.error(`Error uploading ${file.name}:`, err);
                                if (err.code === 'storage/unauthorized') {
                                    notify('error', `Unauthorized to upload ${file.name}. Ensure you are logged in and file is under 30MB.`);
                                }
                            }
                        }
                        
                        if (newDocs.length > 0) {
                            const updated = {
                                ...viewingDocsForItem,
                                receiptDocs: [...(viewingDocsForItem.receiptDocs || []), ...newDocs]
                            };
                            await handleSaveItinRes(updated);
                            setViewingDocsForItem(updated);
                        }
                    }}
                />
            )}

            {managingReservation && (
                <ManageBookingModal
                    reservation={managingReservation}
                    onClose={() => setManagingReservation(null)}
                    onUpdate={(updated) => handleUpdateBooking(updated, managingReservation.uid)}
                    properties={properties}
                    itineraries={itineraries}
                />
            )}

            {quotingReservation && (
                <QuoteCreatorModal
                    reservation={quotingReservation}
                    onClose={() => setQuotingReservation(null)}
                    onGenerate={(data) => {
                        setPreviewDoc({ res: quotingReservation, data, type: 'quote' });
                        setQuotingReservation(null);
                    }}
                />
            )}

            {invoicingReservation && (
                <InvoiceCreatorModal
                    reservation={invoicingReservation}
                    onClose={() => setInvoicingReservation(null)}
                    onGenerate={(data) => {
                        setPreviewDoc({ res: invoicingReservation, data, type: 'invoice' });
                        setInvoicingReservation(null);
                    }}
                />
            )}

            {previewDoc && (
                <DocumentPreviewModal
                    reservation={previewDoc.res}
                    docData={previewDoc.data}
                    type={previewDoc.type}
                    onClose={() => setPreviewDoc(null)}
                />
            )}

            <style jsx global>{`
                /* ═══ MODAL STYLES (GLOBAL) ═══ */
                .modal-overlay { 
                    position: fixed; 
                    top: 0; 
                    left: 0; 
                    right: 0; 
                    bottom: 0; 
                    background: rgba(0,0,0,0.45); 
                    display: flex; 
                    align-items: flex-start; 
                    justify-content: center; 
                    z-index: 10000; 
                    backdrop-filter: blur(4px);
                    pointer-events: auto;
                    padding: 2rem 1rem;
                    overflow-y: auto;
                }
                .modal-panel { 
                    background: #fff; 
                    width: 95%; 
                    max-width: 720px; 
                    max-height: calc(100vh - 4rem); 
                    border-radius: 20px; 
                    box-shadow: 0 25px 60px rgba(0,0,0,0.3); 
                    display: flex; 
                    flex-direction: column; 
                    overflow: hidden;
                    position: relative;
                    margin-top: auto;
                    margin-bottom: auto;
                }
                .modal-header { 
                    display: flex; 
                    justify-content: space-between; 
                    align-items: center; 
                    padding: 1.5rem 2rem; 
                    border-bottom: 1px solid #f3f4f6; 
                    background: linear-gradient(135deg, #fffbeb, #fff); 
                    flex-shrink: 0;
                }
                .modal-header-manage { background: linear-gradient(135deg, #f0fdf4, #fff); }
                .modal-header-left { display: flex; align-items: center; gap: 1rem; }
                .modal-icon-box { width: 44px; height: 44px; border-radius: 12px; background: #111827; color: #fff; display: flex; align-items: center; justify-content: center; }
                .modal-icon-manage { background: #111827; }
                .modal-header h2 { font-size: 1.3rem; font-weight: 800; color: #111827; margin: 0; }
                .modal-header p { font-size: 0.85rem; color: #6b7280; margin: 0; }
                .modal-close { background: none; border: none; color: #9ca3af; cursor: pointer; padding: 0.4rem; border-radius: 8px; transition: all 0.2s; }
                .modal-close:hover { background: #f3f4f6; color: #222; }
                
                .modal-form {
                    display: flex;
                    flex-direction: column;
                    flex: 1;
                    overflow: hidden;
                }

                .modal-body { 
                    flex: 1; 
                    overflow-y: auto; 
                    padding: 1.5rem 2rem; 
                    scrollbar-width: none; /* Firefox */
                    -ms-overflow-style: none;  /* IE and Edge */
                }
                .modal-body::-webkit-scrollbar {
                    display: none; /* Chrome, Safari and Opera */
                }

                .modal-footer { 
                    display: flex; 
                    justify-content: flex-end; 
                    gap: 0.75rem; 
                    padding: 1.25rem 2rem; 
                    border-top: 1px solid #f3f4f6; 
                    background: #fafafa; 
                    flex-shrink: 0;
                }
                
                .status-banner { display: flex; gap: 2rem; padding: 1rem 1.25rem; background: #fafafa; border-radius: 12px; border: 1px solid #f0f0f0; border-left: 4px solid; margin-bottom: 1.5rem; }
                .status-banner-item { display: flex; flex-direction: column; gap: 0.2rem; }
                .status-banner-label { font-size: 0.65rem; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600; }
                .status-banner-value { font-size: 0.95rem; font-weight: 700; }
                .payment-badge-sm { font-size: 0.7rem; font-weight: 700; padding: 0.2rem 0.6rem; border-radius: 12px; display: inline-block; }

                .form-section { margin-bottom: 1.5rem; padding-bottom: 1.5rem; border-bottom: 1px solid #f3f4f6; }
                .form-section:last-child { border-bottom: none; margin-bottom: 0; }
                .form-section h4 { display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; font-weight: 700; color: #374151; margin: 0 0 1rem 0; text-transform: uppercase; letter-spacing: 0.5px; }
                .form-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.85rem; }
                .form-group { display: flex; flex-direction: column; gap: 0.3rem; }
                .form-group.span-2 { grid-column: span 2; }
                .form-group label { font-size: 0.8rem; font-weight: 600; color: #374151; }
                .form-group .hint { font-weight: 400; color: #9ca3af; font-size: 0.7rem; }
                .form-group input, .form-group select, .form-group textarea {
                    padding: 0.6rem 0.85rem; border: 1px solid #e5e7eb; border-radius: 10px; font-size: 0.88rem;
                    color: #222; background: #fff; outline: none; transition: border-color 0.2s; font-family: inherit;
                }
                .form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: #d97706; box-shadow: 0 0 0 3px rgba(217,119,6,0.1); }
                .form-group textarea { resize: vertical; min-height: 60px; }

                .btn-cancel { padding: 0.65rem 1.5rem; border-radius: 10px; font-weight: 600; color: #6b7280; background: #f3f4f6; border: 1px solid #e5e7eb; cursor: pointer; font-size: 0.88rem; transition: all 0.2s; }
                .btn-cancel:hover { background: #e5e7eb; }
                .btn-save { display: flex; align-items: center; gap: 0.5rem; padding: 0.65rem 1.5rem; border-radius: 10px; font-weight: 700; color: #fff; background: #000; border: none; cursor: pointer; font-size: 0.88rem; box-shadow: 0 4px 12px rgba(0,0,0,0.3); transition: all 0.2s; }
                .btn-save:hover { background: #111; }
                .btn-save-manage { background: #000; box-shadow: 0 4px 12px rgba(0,0,0,0.3); }
                .btn-save-manage:hover { background: #111; }
            `}</style>

            <style jsx>{`
                .reservations-container { color: #222; max-width: 1200px; font-family: 'Outfit', 'Inter', sans-serif; }
                .board-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2rem; }
                .board-header h1 { font-size: 1.85rem; font-weight: 700; color: #111827; margin-bottom: 0.2rem; }
                .subtitle { color: #6b7280; font-size: 0.95rem; }
                .header-right { display: flex; gap: 0.75rem; align-items: center; }
                .search-box { display: flex; align-items: center; gap: 0.5rem; padding: 0.6rem 1rem; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; color: #9ca3af; min-width: 240px; }
                .search-box input { border: none; outline: none; font-size: 0.9rem; width: 100%; color: #222; background: transparent; }
                .btn-new-booking { display: flex; align-items: center; gap: 0.5rem; padding: 0.65rem 1.25rem; background: #000; color: #fff; border: none; border-radius: 12px; font-weight: 600; font-size: 0.9rem; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.3); transition: background 0.2s; }
                .btn-new-booking:hover { background: #111; }

                .view-toggle { display: inline-flex; background: #f3f4f6; padding: 0.25rem; border-radius: 8px; border: 1px solid #e5e7eb; }
                .view-toggle button { background: none; border: none; padding: 0.4rem 0.8rem; font-size: 0.8rem; font-weight: 600; color: #6b7280; border-radius: 6px; cursor: pointer; transition: all 0.2s; }
                .view-toggle button.active { background: #fff; color: #111827; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }

                /* Itinerary Reservations UI Styles */
                .itin-res-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 2rem; background: #fff; padding: 1.5rem; border-radius: 12px; border: 1px solid #e5e7eb; gap: 2rem; }
                .res-table-wrap { background: #fff; padding: 0 1.5rem 1.5rem 1.5rem; border-radius: 12px; border: 1px solid #e5e7eb; overflow-x: auto; }
                .itin-detail-table th { padding: 1.25rem 0.5rem 0.75rem 0; border-bottom: 2px solid #e5e7eb; }
                .itin-detail-table td { padding: 1.25rem 0.5rem; border-bottom: 1px solid #f3f4f6; }
                .status-badge { padding: 0.35rem 0.75rem; border-radius: 20px; font-size: 0.75rem; font-weight: 700; display: inline-block; }
                .stat-FullyReserved { background: #dcfce7; color: #16a34a; }
                .stat-Pending { background: #fef9c3; color: #ca8a04; }
                .stat-NotReserved { background: #f3f4f6; color: #6b7280; }
                .stat-Paid { background: #dcfce7; color: #16a34a; }
                .stat-Partial { background: #ffedd5; color: #ea580c; }
                .stat-Unpaid { background: #fee2e2; color: #dc2626; }
                .empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4rem 2rem; background: #fafafa; border-radius: 16px; border: 2px dashed #e5e7eb; color: #9ca3af; gap: 1rem; }
                .email-link { display: inline-flex; align-items: center; gap: 0.4rem; color: #2563eb; text-decoration: none; font-size: 0.85rem; font-weight: 600; background: #eff6ff; padding: 0.3rem 0.6rem; border-radius: 6px; border: 1px solid #bfdbfe; transition: background 0.2s; }
                .email-link:hover { background: #dbeafe; }

                .stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin-bottom: 2rem; }
                .stat-card { background: rgba(255,255,255,0.7); border: 1px solid #e5e7eb; border-radius: 16px; padding: 1.25rem; display: flex; flex-direction: column; justify-content: space-between; backdrop-filter: blur(12px); }
                .stat-card-dark { background: linear-gradient(135deg, #111827, #1f2937); border-color: #374151; color: #fff; position: relative; overflow: hidden; }
                .stat-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; }
                .stat-icon { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; }
                .stat-badge { font-size: 0.7rem; font-weight: 600; padding: 0.2rem 0.6rem; border-radius: 6px; }
                .stat-bottom h3 { font-size: 1.75rem; font-weight: 800; color: #111827; margin: 0 0 0.1rem 0; }
                .stat-card-dark .stat-bottom h3 { color: #fff; }
                .stat-bottom p { font-size: 0.85rem; color: #6b7280; margin: 0; }
                .stat-card-dark .stat-bottom p { color: #9ca3af; }
                .filter-label { font-size: 0.85rem; font-weight: 500; color: #d1d5db; }
                .filter-chips { display: flex; gap: 0.5rem; flex-wrap: wrap; }
                .filter-chip { font-size: 0.75rem; font-weight: 500; padding: 0.3rem 0.7rem; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); border-radius: 6px; color: #fff; }

                .tab-bar { display: flex; gap: 0; border-bottom: 1px solid #e5e7eb; margin-bottom: 1.5rem; }
                .tab-btn { padding: 0.75rem 1.25rem; font-size: 0.9rem; font-weight: 500; color: #6b7280; background: transparent; border: none; border-bottom: 2px solid transparent; cursor: pointer; transition: all 0.2s; }
                .tab-btn.active { color: #1a1c1e; border-bottom-color: #1a1c1e; font-weight: 600; }
                .tab-btn:hover:not(.active) { color: #374151; }

                .reservation-list { display: flex; flex-direction: column; gap: 1rem; }
                .res-card { background: #fff; border: 1px solid #e5e7eb; border-radius: 16px; overflow: hidden; position: relative; transition: all 0.2s; cursor: pointer; }
                .res-card:hover { transform: translateY(-2px); box-shadow: 0 12px 24px rgba(0,0,0,0.08); border-color: #d97706; }
                .res-border { position: absolute; top: 0; left: 0; width: 4px; height: 100%; border-radius: 16px 0 0 16px; }
                .res-content { display: grid; grid-template-columns: 1fr 2fr 1fr; gap: 1.5rem; padding: 1.5rem 1.5rem 1.5rem 1.75rem; align-items: start; }
                .res-status-line { display: flex; align-items: center; gap: 0.4rem; margin-bottom: 0.25rem; }
                .res-status { font-size: 0.7rem; font-weight: 800; letter-spacing: 0.8px; }
                .status-dot { width: 5px; height: 5px; border-radius: 50%; }
                .trip-id { font-size: 1.2rem; font-weight: 800; color: #111827; margin: 0 0 0.4rem 0; }
                .trip-meta { display: flex; align-items: center; gap: 0.4rem; font-size: 0.85rem; color: #6b7280; margin-bottom: 0.15rem; }
                .res-details-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1rem; border-left: 1px solid #f3f4f6; padding-left: 1.5rem; }
                .detail-col { display: flex; flex-direction: column; gap: 0.3rem; }
                .detail-label { font-size: 0.65rem; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.8px; font-weight: 600; }
                .detail-sub { font-size: 0.75rem; color: #6b7280; }
                .guest-avatars { display: flex; }
                .guest-avatar { width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.65rem; font-weight: 700; color: #fff; border: 2px solid #fff; margin-left: -6px; }
                .guest-avatar:first-child { margin-left: 0; }
                .guest-extra { background: #f3f4f6; color: #4b5563; font-size: 0.7rem; }
                .accom-chips { display: flex; flex-wrap: wrap; gap: 0.35rem; }
                .accom-chip { font-size: 0.7rem; font-weight: 500; padding: 0.25rem 0.5rem; border-radius: 4px; background: #f3f4f6; color: #4b5563; border: 1px solid #e5e7eb; }
                .accom-chip-blue { background: #eff6ff; color: #2563eb; border-color: #dbeafe; }
                .payment-badge { display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.7rem; font-weight: 800; padding: 0.3rem 0.65rem; border-radius: 20px; border: 1px solid; }
                .payment-dot { width: 5px; height: 5px; border-radius: 50%; }
                .res-workflow { display: flex; flex-direction: column; justify-content: space-between; border-left: 1px solid #f3f4f6; padding-left: 1.5rem; min-height: 80px; }
                .workflow-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; }
                .workflow-label { font-size: 0.75rem; color: #9ca3af; font-weight: 500; }
                .btn-more { background: none; border: none; color: #9ca3af; cursor: pointer; }
                .btn-more:hover { color: #d97706; }
                .workflow-actions { display: flex; gap: 0.5rem; margin-top: auto; }
                .btn-action { display: flex; align-items: center; justify-content: center; gap: 0.35rem; padding: 0.5rem 0.85rem; border-radius: 8px; font-size: 0.75rem; font-weight: 600; cursor: pointer; border: none; transition: all 0.2s; flex: 1; }
                .btn-action-primary { background: #111827; color: #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.2); }
                .btn-action-primary:hover { background: #000; }
                .btn-action-secondary { background: #f9fafb; color: #374151; border: 1px solid #e5e7eb; }
                .btn-action-secondary:hover { background: #f3f4f6; }
                .btn-action-outline { background: #fff; color: #374151; border: 1px solid #e5e7eb; }
                .btn-action-outline:hover { border-color: #d97706; color: #d97706; }
                .btn-action-blue { background: #2563eb; color: #fff; box-shadow: 0 2px 8px rgba(37,99,235,0.2); }
                .btn-action-blue:hover { background: #1d4ed8; }
                .btn-start-trip { background: #16a34a; color: #fff; box-shadow: 0 2px 8px rgba(22,163,74,0.25); flex: 1; }
                .btn-start-trip:hover { background: #15803d; transform: scale(1.01); }
                .btn-tracking-active { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; cursor: default; flex: 1; }

                /* Card Group & Expansion Animations */
                .res-card-group { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
                .active-card { box-shadow: 0 12px 30px rgba(0,0,0,0.12); z-index: 10; transform: translateY(-4px); }
                
                @keyframes slideDown {
                    from { opacity: 0; transform: translateY(-10px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                .res-table-wrap {
                    animation: slideDown 0.3s ease-out forwards;
                }

                /* ─────────────────────────────────────────────────────
                   Shared Table Utilities (Accommodations + Activities)
                ───────────────────────────────────────────────────────── */

                /* ── Inline input / select used inside table cells ── */
                .at-inline-input {
                    width: 100%; border: none; background: transparent;
                    padding: 0.45rem 0.5rem; font-size: 0.84rem; color: #111827;
                    border-radius: 5px; outline: none; transition: background 0.15s, box-shadow 0.15s;
                }
                .at-inline-input:focus { background: #fefce8; box-shadow: 0 0 0 2px rgba(217,119,6,0.18); }
                .at-inline-input::placeholder { color: #c4c9d4; }

                .at-inline-select {
                    width: 100%; border: none; background: transparent;
                    padding: 0.45rem 0.4rem; font-size: 0.84rem; color: #111827;
                    border-radius: 5px; outline: none; cursor: pointer;
                    appearance: auto; transition: background 0.15s;
                }
                .at-inline-select:focus { background: #fefce8; }

                /* ── delete button inside table ── */
                .btn-tbl-del {
                    background: none; border: none; color: #d1d5db; cursor: pointer;
                    padding: 5px; border-radius: 5px; display: flex; align-items: center; justify-content: center;
                    transition: all 0.15s;
                }
                .btn-tbl-del:hover { color: #ef4444; background: #fee2e2; }

                /* ─────────────────────────────────────────────────────
                   Accommodation Table
                ───────────────────────────────────────────────────────── */
                .accom-table-wrap {
                    border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden;
                    background: #fff;
                }
                .accom-table { width: 100%; border-collapse: collapse; }

                .accom-table thead tr {
                    background: #f5f5f0;
                    border-bottom: 1px solid #e5e7eb;
                }
                .accom-table thead th {
                    padding: 0.6rem 0.75rem;
                    font-size: 0.62rem; font-weight: 800;
                    color: #9ca3af; text-transform: uppercase; letter-spacing: 0.8px;
                    text-align: left;
                }

                .accom-tbl-row { border-bottom: 1px solid #f3f4f6; transition: background 0.1s; }
                .accom-tbl-row:last-child { border-bottom: none; }
                .accom-tbl-row:hover { background: #fafaf8; }

                .accom-tbl-row td { padding: 0.3rem 0.5rem; vertical-align: middle; }

                .at-col-num  { width: 44px; text-align: center; }
                .at-col-lodge { width: 50%; }
                .at-col-rooms { }
                .at-col-del  { width: 36px; text-align: center; }

                .at-num-badge {
                    display: inline-flex; align-items: center; justify-content: center;
                    width: 22px; height: 22px; border-radius: 50%;
                    background: #111827; color: #fff;
                    font-size: 0.68rem; font-weight: 800;
                }

                /* ─────────────────────────────────────────────────────
                   Activities Table
                ───────────────────────────────────────────────────────── */
                .activity-section { background: #fafafa; border-radius: 12px; padding: 1.25rem !important; border: 1px solid #f0f0f0; }

                .act-table-wrap {
                    border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden;
                    background: #fff;
                }
                .act-table { width: 100%; border-collapse: collapse; }

                .act-table thead tr {
                    background: #f5f5f0;
                    border-bottom: 1px solid #e5e7eb;
                }
                .act-table thead th {
                    padding: 0.6rem 0.75rem;
                    font-size: 0.62rem; font-weight: 800;
                    color: #9ca3af; text-transform: uppercase; letter-spacing: 0.8px;
                    text-align: left;
                }

                .act-tbl-row { border-bottom: 1px solid #f3f4f6; transition: background 0.1s; }
                .act-tbl-row:last-child { border-bottom: none; }
                .act-tbl-row:hover { background: #fdfdf9; }
                .act-tbl-row td { padding: 0.3rem 0.5rem; vertical-align: middle; }

                /* Day column — spans multiple activity rows */
                .act-col-day {
                    width: 80px; vertical-align: top;
                    border-right: 1px solid #f3f4f6;
                    background: #fafaf8;
                    padding: 0.75rem 0.6rem !important;
                }
                .act-day-cell {
                    display: flex; flex-direction: column;
                    align-items: center; gap: 0.4rem;
                }
                .act-day-num {
                    font-size: 0.82rem; font-weight: 800;
                    color: #111827; white-space: nowrap;
                    display: block; text-align: center;
                }
                .btn-del-day-sm {
                    background: none; border: none; color: #d1d5db; cursor: pointer;
                    padding: 3px; border-radius: 4px; display: flex; align-items: center; transition: all 0.15s;
                }
                .btn-del-day-sm:hover { color: #ef4444; background: #fee2e2; }

                .act-col-name  { width: 34%; }
                .act-col-notes { }
                .act-col-time  { width: 110px; }
                .act-col-del   { width: 36px; text-align: center; }

                /* ── Add-activity sub-row ── */
                .act-add-row td { padding: 0.25rem 0.5rem 0.45rem; border-bottom: 1px solid #f3f4f6; }
                .act-add-row:last-child td { border-bottom: none; }
                .btn-add-act-inline {
                    display: inline-flex; align-items: center; gap: 0.3rem;
                    background: none; border: none;
                    color: #111827; font-size: 0.72rem; font-weight: 600;
                    cursor: pointer; padding: 0.15rem 0.5rem; border-radius: 4px;
                    opacity: 0.75; transition: opacity 0.2s, background 0.15s;
                }
                .btn-add-act-inline:hover { opacity: 1; background: #f3f4f6; }

                /* ─── Add Day dashed button ──────────────── */
                .btn-add-day-dashed {
                    display: flex; align-items: center; justify-content: center; gap: 0.5rem;
                    width: calc(100% - 2rem); margin: 0.75rem 1rem; padding: 0.65rem;
                    background: #fff; border: 2px dashed #e5e7eb; border-radius: 8px;
                    color: #111827; font-size: 0.73rem; font-weight: 700; cursor: pointer;
                    transition: all 0.2s; letter-spacing: 0.4px;
                }
                .btn-add-day-dashed:hover { border-color: #000; background: #f9fafb; }

                /* ─── Multi-Slot Accommodation UI helpers ──────────────── */
                .accom-section-hdr { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.9rem; }
                .accom-section-hdr h4 { margin: 0; }

                .itin-import-badge {
                    display: flex; align-items: center; gap: 0.4rem;
                    padding: 0.4rem 0.75rem; border-radius: 6px;
                    background: linear-gradient(135deg, #fff7ed, #fef3c7);
                    border: 1px solid #fde68a;
                    color: #92400e; font-size: 0.72rem; font-weight: 600;
                    margin-bottom: 0.85rem;
                }

                .btn-add-accom-slot {
                    display: flex; align-items: center; gap: 0.35rem;
                    padding: 0.38rem 0.8rem;
                    background: #f9fafb; border: 1.5px solid #d1d5db;
                    border-radius: 7px; color: #111827;
                    font-size: 0.73rem; font-weight: 700; cursor: pointer;
                    transition: all 0.2s;
                }
                .btn-add-accom-slot:hover { background: #000; color: #fff; border-color: #000; }

                @media (max-width: 1024px) {
                    .stats-row { grid-template-columns: repeat(2, 1fr); }
                    .res-content { grid-template-columns: 1fr; }
                    .res-details-grid { border-left: none; padding-left: 0; padding-top: 1rem; border-top: 1px solid #f3f4f6; }
                    .res-workflow { border-left: none; padding-left: 0; padding-top: 1rem; border-top: 1px solid #f3f4f6; }
                }
                @media (max-width: 640px) {
                    .board-header { flex-direction: column; gap: 1rem; }
                    .header-right { width: 100%; }
                    .search-box { flex: 1; min-width: 0; }
                    .stats-row { grid-template-columns: 1fr; }
                    .tab-bar { overflow-x: auto; }
                    .res-details-grid { grid-template-columns: 1fr; }
                    .form-grid { grid-template-columns: 1fr; }
                    .form-group.span-2 { grid-column: span 1; }
                    .status-banner { flex-direction: column; gap: 1rem; }
                }
            `}</style>
            </div>
            )}
        </div>
    );
}
