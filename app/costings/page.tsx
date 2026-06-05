"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
    Plus, Trash2, Download, RefreshCcw,
    ChevronLeft, ChevronRight, PieChart as ChartIcon,
    Bell, User, Info, DollarSign, Calendar, MapPin, Clock, Save,
    Bed, Car, Map, CreditCard, Box, Globe
} from "lucide-react";

import { db } from '@/utils/firebase';
import { collection, doc, setDoc, getDoc, getDocs } from 'firebase/firestore';
import { itineraryDB } from '@/utils/db';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';


// ─────────────────────────────────────
// TYPES & CONSTANTS
// ─────────────────────────────────────

type CategoryID =
    | "accom" | "hCost" | "fuel" | "parkEnt" | "ziwa"
    | "permits" | "walks" | "boat" | "guideAll" | "carHire"
    | "gifts" | "fuel2" | "carEntry" | "water" | "emergcy"
    | "meals" | "misc";

interface CostLineItem {
    id: string;
    label: string;
    category: CategoryID;
    unitCost: number;
    qty: number;
    actualCost?: number;
    status: "Paid" | "Pending" | "Draft";
}

interface DailyCost {
    id: string;
    day: number;
    date: string;
    itinerary: string;
    items: CostLineItem[];
}
interface GlobalParams {
    tripTitle: string;
    pax: number;
    startDate: string;
    exchangeRate: number;
    settlementRate: number;
    markupPercent: number;
    itineraryId?: string;
}

const STORAGE_KEY = "entugga_costing_v7_dynamic";

type BucketID = "Accommodation" | "Transport" | "Activities" | "Fees" | "Others";

const CATEGORIES: { id: CategoryID; label: string; bucket: BucketID }[] = [
    { id: "accom", label: "Additional Accom.", bucket: "Accommodation" },
    { id: "hCost", label: "Hotel Cost", bucket: "Accommodation" },
    { id: "fuel", label: "Fuel Cost", bucket: "Transport" },
    { id: "guideAll", label: "Guide Allowance", bucket: "Transport" },
    { id: "carHire", label: "Car Hire", bucket: "Transport" },
    { id: "fuel2", label: "Additional Fuel", bucket: "Transport" },
    { id: "carEntry", label: "Car Entry", bucket: "Transport" },
    { id: "parkEnt", label: "Park Entrance", bucket: "Activities" },
    { id: "ziwa", label: "Ziwa Rhino", bucket: "Activities" },
    { id: "permits", label: "Special Permits", bucket: "Activities" },
    { id: "walks", label: "Guided Walks", bucket: "Activities" },
    { id: "boat", label: "Boat Safari", bucket: "Activities" },
    { id: "gifts", label: "Gifts", bucket: "Fees" },
    { id: "water", label: "Water", bucket: "Fees" },
    { id: "emergcy", label: "Emergency Fund", bucket: "Fees" },
    { id: "meals", label: "Extra Meals", bucket: "Fees" },
    { id: "misc", label: "Miscellaneous", bucket: "Others" },
];

const DEFAULT_PARAMS: GlobalParams = {
    tripTitle: "Serengeti Great Migration",
    pax: 2,
    startDate: "2026-06-15",
    exchangeRate: 3650,
    settlementRate: 3650,
    markupPercent: 20,
};

const SEED_DATA: DailyCost[] = [
    {
        id: "1", day: 1, date: "2026-06-15", itinerary: "Entebbe Arrival",
        items: [
            { id: "i1", label: "Via Via Lodge stay", category: "hCost", unitCost: 80, qty: 1, status: "Paid" },
            { id: "i2", label: "Airport Fuel Pick", category: "fuel", unitCost: 500, qty: 1, status: "Paid" },
            { id: "i3", label: "Entebbe Water Pack", category: "water", unitCost: 50, qty: 1, status: "Paid" },
        ]
    },
    {
        id: "2", day: 2, date: "2026-06-16", itinerary: "Jinja Adventure",
        items: [
            { id: "i4", label: "2 Friends Lodge", category: "hCost", unitCost: 150, qty: 1, status: "Pending" },
            { id: "i5", label: "Source of Nile Boat", category: "boat", unitCost: 50, qty: 1, status: "Paid" },
        ]
    }
];

// ─────────────────────────────────────
// STYLING VARS (Minimalist 2024 Reference)
// ─────────────────────────────────────

const COLORS = {
    bg: "#fdfaf3",
    card: "#ffffff",
    textTitle: "#1a1c1e",
    textBody: "#4a4c4e",
    textMuted: "#8a8c8e",
    accent: "#d4a017",
    border: "#e1e4e8",
    green: "#2ecc71",
    blue: "#3498db",
    orange: "#e67e22",
    red: "#e74c3c",
    darkBlue: "#102a5a"
};

const FONTS = {
    serif: "var(--font-playfair), 'Playfair Display', serif",
    sans: "var(--font-inter), 'Inter', sans-serif",
};

// ─────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────

export default function DynamicCosting() {
    const { notify } = useNotification();
    const { currentUser, loading: authLoading } = useAuth();

    const [rows, setRows] = useState<DailyCost[]>([]);
    const [params, setParams] = useState<GlobalParams>(DEFAULT_PARAMS);
    const [storedItineraries, setStoredItineraries] = useState<any[]>([]);
    const [loaded, setLoaded] = useState(false);
    const [fetching, setFetching] = useState(false);
    const hasMountedRef = useRef(false);
    
    // Helper to map itinerary data to costing rows
    const mapItineraryToRows = (itin: any): DailyCost[] => {
        let sourceDays = itin.rawDays || itin.fullData?.days || itin.days_data;
        
        // Handle potential stringified JSON
        if (typeof sourceDays === 'string') {
            try { sourceDays = JSON.parse(sourceDays); } catch(e) { sourceDays = null; }
        }

        if (!Array.isArray(sourceDays)) return [];

        return sourceDays.map((d: any, idx: number) => {
            const dayItems: CostLineItem[] = [];
            
            // 1. Add Accommodation if present
            if (d.accommodationName && d.accommodationName !== 'Select Accommodation') {
                dayItems.push({
                    id: `acc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
                    label: d.accommodationName,
                    category: "accom",
                    unitCost: 0,
                    qty: 1,
                    status: "Draft"
                });
            }

            // 2. Add Activities if present
            const activities = d.items || d.activities || [];
            activities.forEach((act: any, aIdx: number) => {
                const actName = act.activity || act.title;
                if (actName) {
                    dayItems.push({
                        id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 7)}-${aIdx}`,
                        label: actName,
                        category: "misc",
                        unitCost: 0,
                        qty: 1,
                        status: "Draft"
                    });
                }
            });

            return {
                id: `day-${Date.now()}-${Math.random().toString(36).substring(2, 7)}-${idx}`,
                day: d.dayNumber || (idx + 1),
                date: d.date || "",
                itinerary: d.destination || "",
                items: dayItems
            };
        });
    };

    useEffect(() => {
        const loadInitial = async () => {
            if (authLoading) return;
            if (!currentUser) {
                setRows(SEED_DATA);
                setLoaded(true);
                return;
            }

            setFetching(true);
            try {
                const allItins = await itineraryDB.getAll();
                setStoredItineraries(allItins);

                const docSnap = await getDoc(doc(db, "costings", "global_default"));
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setRows(data.rows || SEED_DATA);
                    setParams(data.params || DEFAULT_PARAMS);
                } else {
                    setRows(SEED_DATA);
                }
            } catch (e) {
                console.error("Error loading initial costings:", e);
                setRows(SEED_DATA);
            } finally {
                setLoaded(true);
                setFetching(false);
            }
        };
        loadInitial();
    }, [currentUser, authLoading]);

    // Load trip-specific costings when itineraryId changes
    useEffect(() => {
        if (!params.itineraryId || !loaded || !currentUser) return;
        const loadTripCosting = async () => {
            setFetching(true);
            try {
                const docSnap = await getDoc(doc(db, "costings", params.itineraryId as string));
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setRows(data.rows || []);
                } else {
                    // Auto-populate from itinerary if no costing exists
                    const itin = storedItineraries.find(i => i.id === params.itineraryId);
                    if (itin) {
                        setRows(mapItineraryToRows(itin));
                    } else {
                        setRows([]);
                    }
                }
            } catch (e) {
                console.error("Error loading trip costing:", e);
            } finally {
                setFetching(false);
            }
        };
        loadTripCosting();
    }, [params.itineraryId, loaded, currentUser]);

    // Save costings to Firebase (debounced) — skips the initial mount to avoid overwriting on load
    useEffect(() => {
        if (!loaded || !currentUser) return;
        // Skip the very first run after load settles
        if (!hasMountedRef.current) {
            hasMountedRef.current = true;
            return;
        }
        const saveCosting = async () => {
            const docId = params.itineraryId ? params.itineraryId : "global_default";
            try {
                await setDoc(doc(db, "costings", docId), { rows, params });
            } catch (e) {
                console.error("Error saving costing:", e);
            }
        };
        const timeoutId = setTimeout(saveCosting, 1000);
        return () => clearTimeout(timeoutId);
    }, [rows, params, loaded, currentUser]);


    const handleSave = async () => {
        if (!currentUser) return;
        const docId = params.itineraryId ? params.itineraryId : "global_default";
        setFetching(true);
        try {
            await setDoc(doc(db, "costings", docId), { rows, params });
            notify("success", "Trip costings saved successfully to Firestore!");
        } catch (e) {
            console.error("Error saving costing:", e);
            notify("error", "Failed to save costings. Please try again.");
        } finally {
            setFetching(false);
        }
    };

    const handleExportPDF = async () => {
        setFetching(true);
        try {
            const { jsPDF } = await import('jspdf');
            const html2canvas = (await import('html2canvas')).default;
            
            // Build the HTML structure for the PDF with all rows and totals
            const tempDiv = document.createElement('div');
            tempDiv.style.position = 'absolute';
            tempDiv.style.left = '-9999px';
            tempDiv.style.top = '-9999px';
            tempDiv.style.width = '800px';
            tempDiv.style.background = '#ffffff';
            tempDiv.style.fontFamily = "'Inter', sans-serif";
            tempDiv.style.color = '#222';
            
            const tableRows = rows.map(day => {
                const rowItems = day.items.map(item => `
                    <tr>
                        <td style="padding: 0.75rem 1rem; border-bottom: 1px solid #e2e8f0; font-size: 0.9rem;">${item.label}</td>
                        <td style="padding: 0.75rem 1rem; border-bottom: 1px solid #e2e8f0; font-size: 0.9rem;">${item.category}</td>
                        <td style="padding: 0.75rem 1rem; border-bottom: 1px solid #e2e8f0; text-align: center; font-size: 0.9rem;">${item.qty}</td>
                        <td style="padding: 0.75rem 1rem; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 600; font-size: 0.9rem;">$${(item.unitCost * item.qty).toLocaleString()}</td>
                        <td style="padding: 0.75rem 1rem; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: 700; color: #d4a017; font-size: 0.9rem;">$${(item.actualCost !== undefined ? item.actualCost : (item.unitCost * item.qty)).toLocaleString()}</td>
                    </tr>
                `).join('');
                
                return `
                    <div style="margin-bottom: 2rem;">
                        <div style="background: #f8fafc; padding: 0.75rem 1rem; border-left: 4px solid #102a5a; font-weight: 700; font-size: 0.95rem; display: flex; justify-content: space-between;">
                            <span>DAY ${day.day} - ${day.itinerary || 'Unspecified'}</span>
                            <span style="color: #64748b; font-size: 0.8rem;">${day.date}</span>
                        </div>
                        <table style="width: 100%; border-collapse: collapse;">
                            <thead>
                                <tr>
                                    <th style="padding: 0.75rem 1rem; text-align: left; background: #fff; font-size: 0.75rem; color: #64748b; border-bottom: 2px solid #e2e8f0;">ITEM</th>
                                    <th style="padding: 0.75rem 1rem; text-align: left; background: #fff; font-size: 0.75rem; color: #64748b; border-bottom: 2px solid #e2e8f0;">CATEGORY</th>
                                    <th style="padding: 0.75rem 1rem; text-align: center; background: #fff; font-size: 0.75rem; color: #64748b; border-bottom: 2px solid #e2e8f0;">QTY</th>
                                    <th style="padding: 0.75rem 1rem; text-align: right; background: #fff; font-size: 0.75rem; color: #64748b; border-bottom: 2px solid #e2e8f0;">BUDGET</th>
                                    <th style="padding: 0.75rem 1rem; text-align: right; background: #fff; font-size: 0.75rem; color: #d4a017; border-bottom: 2px solid #e2e8f0;">ACTUAL</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${rowItems.length > 0 ? rowItems : '<tr><td colspan="5" style="padding: 1rem; text-align: center; color: #94a3b8; font-style: italic;">No items added for this day.</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                `;
            }).join('');

            // To avoid accessing \`totals\` before declaration if it's evaluated later, 
            // recalculate them here identically for the PDF:
            const buckets = { Accommodation: 0, Transport: 0, Activities: 0, Fees: 0, Others: 0 };
            let pdfNetCost = 0; let pdfTotalActualCost = 0;
            rows.forEach(day => {
                day.items.forEach(item => {
                    const cat = CATEGORIES.find(c => c.id === item.category);
                    if (cat) buckets[cat.bucket] += (item.unitCost * item.qty);
                    pdfNetCost += (item.unitCost * item.qty);
                    pdfTotalActualCost += (item.actualCost !== undefined ? item.actualCost : (item.unitCost * item.qty));
                });
            });
            const pdfMarkupVal = pdfNetCost * (params.markupPercent / 100);
            const pdfGrandTotal = pdfNetCost + pdfMarkupVal;
            const pdfPerGuest = pdfGrandTotal / (params.pax || 1);

            tempDiv.innerHTML = `
                <div style="padding: 3rem;">
                    <div style="border-bottom: 2px solid #1a1c1e; padding-bottom: 1.5rem; margin-bottom: 2rem; display: flex; justify-content: space-between; align-items: flex-end;">
                        <div>
                            <h1 style="margin: 0; font-size: 2.2rem; font-weight: 900; letter-spacing: -0.5px; text-transform: uppercase;">SAFARI FINANCIALS</h1>
                            <p style="margin: 0.5rem 0 0 0; color: #64748b; font-size: 1.1rem; font-weight: 600;">${params.tripTitle} ${params.itineraryId ? `(ESU-${params.itineraryId.slice(-4).toUpperCase()})` : ''}</p>
                        </div>
                        <div style="text-align: right;">
                            <div style="font-size: 0.85rem; font-weight: 700; color: #94a3b8; text-transform: uppercase;">Total Guests</div>
                            <div style="font-size: 1.25rem; font-weight: 800;">${params.pax} PAX</div>
                        </div>
                    </div>
                    
                    <div style="display: flex; gap: 2rem; margin-bottom: 3rem;">
                        <div style="flex: 2;">
                            <h3 style="font-size: 1rem; color: #64748b; margin-bottom: 1rem; text-transform: uppercase; letter-spacing: 1px;">Cost Breakdown By Day</h3>
                            ${tableRows}
                        </div>
                        
                        <div style="flex: 1; min-width: 250px;">
                            <div style="background: #fdfaf3; border: 1px solid #f9eecd; border-radius: 12px; padding: 1.5rem;">
                                <h3 style="margin: 0 0 1.5rem 0; font-size: 1rem; color: #1a1c1e;">Summary</h3>
                                
                                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem; font-size: 0.9rem;">
                                    <span style="color: #64748b;">Budget Cost:</span>
                                    <span style="font-weight: 600;">$${pdfNetCost.toLocaleString()}</span>
                                </div>
                                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem; font-size: 0.9rem;">
                                    <span style="color: #d4a017; font-weight: 600;">Actual Cost:</span>
                                    <span style="color: #d4a017; font-weight: 700;">$${pdfTotalActualCost.toLocaleString()}</span>
                                </div>
                                <div style="display: flex; justify-content: space-between; margin-bottom: 1.5rem; font-size: 0.9rem;">
                                    <span style="color: #64748b;">Markup (${params.markupPercent}%):</span>
                                    <span style="font-weight: 600;">$${pdfMarkupVal.toLocaleString()}</span>
                                </div>
                                
                                <div style="border-top: 1px dashed #d6bc71; border-bottom: 1px dashed #d6bc71; padding: 1rem 0; margin: 1.5rem 0; text-align: center;">
                                    <div style="font-size: 0.75rem; color: #64748b; font-weight: 700; margin-bottom: 0.25rem;">GRAND QUOTE</div>
                                    <div style="font-size: 2rem; font-weight: 900; color: #d4a017;">$${pdfGrandTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                                </div>
                                
                                <div style="text-align: center;">
                                    <div style="font-size: 1.25rem; font-weight: 800;">$${pdfPerGuest.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                                    <div style="font-size: 0.7rem; color: #64748b;">PER PERSON RATE</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            document.body.appendChild(tempDiv);
            
            await new Promise(r => setTimeout(r, 100)); // allow render
            
            const canvas = await html2canvas(tempDiv, { scale: 2, backgroundColor: '#ffffff' });
            const imgData = canvas.toDataURL('image/jpeg', 0.95);
            
            const pdf = new jsPDF({
                orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
                unit: 'px',
                format: [canvas.width / 2, canvas.height / 2]
            });
            pdf.addImage(imgData, 'JPEG', 0, 0, canvas.width / 2, canvas.height / 2);
            pdf.save(`Costings_${params.tripTitle.replace(/\s+/g, '_')}.pdf`);
            
            document.body.removeChild(tempDiv);
        } catch (e) {
            console.error('PDF export failed', e);
            notify('error', 'Failed to construct and export PDF.');
        } finally {
            setFetching(false);
        }
    };

    const totals = useMemo(() => {

        const buckets = {
            Accommodation: 0,
            Transport: 0,
            Activities: 0,
            Fees: 0,
            Others: 0
        };

        rows.forEach(day => {
            day.items.forEach(item => {
                const cat = CATEGORIES.find(c => c.id === item.category);
                if (cat) buckets[cat.bucket] += (item.unitCost * item.qty);
            });
        });

        const netCost = Object.values(buckets).reduce((a, b) => a + b, 0);
        
        // Calculate Actuals
        let totalActualCost = 0;
        rows.forEach(day => {
            day.items.forEach(item => {
                totalActualCost += (item.actualCost !== undefined ? item.actualCost : (item.unitCost * item.qty));
            });
        });

        const markupVal = netCost * (params.markupPercent / 100);
        const grandTotal = netCost + markupVal;
        const perGuest = grandTotal / params.pax;
        const markupUGX = Math.round(markupVal * params.exchangeRate);

        // Advanced Metrics
        const gpVariance = totalActualCost - netCost;
        const fxAttrition = (totalActualCost * (params.settlementRate - params.exchangeRate));

        return { 
            ...buckets, 
            netCost, 
            totalActualCost, 
            markupVal, 
            grandTotal, 
            perGuest, 
            markupUGX,
            gpVariance,
            fxAttrition
        };
    }, [rows, params]);

    const updateItinerary = (dayId: string, val: string) => {
        setRows(prev => prev.map(d => d.id === dayId ? { ...d, itinerary: val } : d));
    };

    const addItemToDay = (dayId: string) => {
        setRows(prev => prev.map(d => {
            if (d.id === dayId) {
                const newItem: CostLineItem = {
                    id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
                    label: "New Cost Item",
                    category: "misc",
                    unitCost: 0,
                    qty: 1,
                    status: "Draft"
                };
                return { ...d, items: [...d.items, newItem] };
            }
            return d;
        }));
    };

    const updateItem = (dayId: string, itemId: string, key: keyof CostLineItem, val: any) => {
        setRows(prev => prev.map(d => {
            if (d.id === dayId) {
                return { ...d, items: d.items.map(i => i.id === itemId ? { ...i, [key]: val } : i) };
            }
            return d;
        }));
    };

    const deleteItem = (dayId: string, itemId: string) => {
        setRows(prev => prev.map(d => {
            if (d.id === dayId) {
                return { ...d, items: d.items.filter(i => i.id !== itemId) };
            }
            return d;
        }));
    };

    const addDay = () => {
        const last = rows[rows.length - 1];
        const newDayNum = rows.length + 1;
        const newDate = last ? new Date(new Date(last.date).getTime() + 86400000).toISOString().split('T')[0] : params.startDate;
        setRows([...rows, {
            id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
            day: newDayNum,
            date: newDate,
            itinerary: "",
            items: []
        }]);
    };

    const deleteDay = (dayId: string) => {
        if (confirm("Delete this entire day and all its costs?")) {
            setRows(prev => prev.filter(d => d.id !== dayId).map((d, i) => ({ ...d, day: i + 1 })));
        }
    };

    if (!loaded) return null;

    if (!currentUser && !authLoading) {
        return (
            <div style={{ backgroundColor: COLORS.bg, minHeight: "100vh", display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONTS.sans }}>
                <div style={{ ...cardStyle, padding: '3rem', textAlign: 'center', maxWidth: '400px' }}>
                    <Info size={48} style={{ color: COLORS.accent, marginBottom: '1.5rem' }} />
                    <h2 style={{ fontFamily: FONTS.serif, fontSize: '1.5rem', marginBottom: '1rem' }}>Authentication Required</h2>
                    <p style={{ color: COLORS.textMuted, fontSize: '0.9rem', lineHeight: '1.6' }}>
                        Please sign in to access the financial costing dashboard and manage trip expenses.
                    </p>
                </div>
            </div>
        );
    }


    return (
        <div style={{ backgroundColor: COLORS.bg, minHeight: "100vh", padding: "0.5rem 2rem", color: COLORS.textBody, fontFamily: FONTS.sans }}>
            <div style={{ maxWidth: "1400px", margin: "0 auto", width: "100%" }}>
                {/* Dashboard Top Header - Centered Layout */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: '2.5rem', gap: '1.25rem' }}>
                <div>
                    <h1 style={{ fontFamily: FONTS.serif, fontSize: "2.2rem", color: COLORS.textTitle, margin: 0, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Safari Financial Costings
                    </h1>
                    <p style={{ color: COLORS.textMuted, fontSize: "0.95rem", marginTop: "0.6rem", fontWeight: 500 }}>
                        Manage and track all expenses associated with Itineraries
                    </p>
                </div>

                <div style={{ display: "flex", gap: "1rem", alignItems: "center", justifyContent: 'center', width: '100%', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', position: 'relative' }}>
                        <select
                            value={params.itineraryId || ''}
                            onChange={(e) => {
                                const id = e.target.value;
                                const itin = storedItineraries.find(i => i.id === id);
                                if (itin) {
                                    setParams({
                                        ...params,
                                        itineraryId: id,
                                        tripTitle: itin.name,
                                        pax: itin.guests || params.pax,
                                        startDate: itin.date || params.startDate
                                    });
                                    setRows(mapItineraryToRows(itin));
                                } else {
                                    setParams({ ...params, itineraryId: undefined });
                                    setRows(SEED_DATA);
                                }
                            }}
                            style={{ 
                                appearance: 'none', background: '#fff', border: `1px solid ${COLORS.border}`, 
                                padding: '0.45rem 2.5rem 0.45rem 1rem', borderRadius: '10px', 
                                fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer',
                                color: COLORS.textTitle, boxShadow: '0 2px 6px rgba(0,0,0,0.04)' 
                            }}
                        >
                            <option value="">General Costing (Unlinked)</option>
                            {storedItineraries.map((itin, idx) => (
                                <option key={`itin-${itin.id}-${idx}`} value={itin.id}>{itin.name}</option>
                            ))}
                        </select>
                        <ChevronRight size={14} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%) rotate(90deg)', pointerEvents: 'none', color: COLORS.textMuted }} />
                    </div>

                    <button style={{ ...btnStyle(false), height: '36px', padding: '0 1.25rem', fontSize: '0.8rem', fontWeight: 700, borderRadius: '10px' }} onClick={handleSave} disabled={fetching}>
                        <Save size={16} /> Save Costings
                    </button>
                    <button style={{ ...btnStyle(false), height: '36px', padding: '0 1.25rem', fontSize: '0.8rem', fontWeight: 700, borderRadius: '10px' }} onClick={handleExportPDF} disabled={fetching}>
                        <Download size={16} /> Export PDF
                    </button>
                    <button style={{ ...btnStyle(true), height: '36px', padding: '0 1.25rem', fontSize: '0.8rem', fontWeight: 700, borderRadius: '10px' }} onClick={addDay}>
                        <Plus size={16} /> Add Day
                    </button>
                </div>

                <div style={{ display: "flex", alignItems: 'center', gap: "0.8rem", fontSize: "0.75rem", color: COLORS.textMuted, borderTop: `1px solid ${COLORS.border}`, paddingTop: '1rem', width: 'auto', minWidth: '400px', justifyContent: 'center' }}>
                    <span style={{ textTransform: 'lowercase', letterSpacing: '0.02em' }}>safaris</span> 
                    <span style={{ fontSize: '10px', opacity: 0.6 }}>→</span> 
                    <span style={{ fontWeight: 700, color: COLORS.textTitle }}>{params.tripTitle} {params.itineraryId ? `(ESU-${params.itineraryId.slice(-4).toUpperCase()})` : ''}</span> 
                    <span style={{ fontSize: '10px', opacity: 0.6 }}>→</span> 
                    <span style={{ color: COLORS.accent, fontWeight: 700, letterSpacing: '0.02em' }}>Financials</span>
                </div>
            </div>


            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 850px) 360px", gap: "2.5rem", justifyContent: "center" }}>

                {/* LEFT COLUMN: COST BREAKDOWN BY DAY */}
                <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>

                    <div style={cardStyle}>
                        <div style={{ padding: "1.25rem 1.5rem", borderBottom: `1px solid ${COLORS.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: COLORS.textTitle, margin: 0 }}>Cost Breakdown</h2>
                            <div style={{ display: "flex", gap: "1rem" }}>
                                <MetaInput label="Pax" value={params.pax} onChange={(v) => setParams({ ...params, pax: parseInt(v) || 1 })} />
                                <MetaInput label="Markup %" value={params.markupPercent} onChange={(v) => setParams({ ...params, markupPercent: parseFloat(v) || 0 })} />
                                <MetaInput label="Settlement FX" value={params.settlementRate} onChange={(v) => setParams({ ...params, settlementRate: parseInt(v) || 3650 })} />
                                <div style={{ borderLeft: `1px solid ${COLORS.border}`, paddingLeft: "1rem" }}>
                                    <div style={{ backgroundColor: "#e2f8eb", color: "#27ae60", padding: "4px 10px", borderRadius: "100px", fontSize: "0.75rem", fontWeight: 600 }}>USD Currency</div>
                                </div>
                            </div>
                        </div>

                        <div style={{ padding: "0", position: 'relative' }}>
                            {fetching && (
                                <div style={{ 
                                    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, 
                                    background: 'rgba(255,255,255,0.7)', zIndex: 10,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    borderRadius: '16px'
                                }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                                        <Clock size={32} className="animate-spin" style={{ color: COLORS.accent }} />
                                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: COLORS.textTitle }}>Syncing Costs...</span>
                                    </div>
                                </div>
                            )}
                            {rows.map((day, dayIdx) => (

                                <div key={`day-${day.id}-${dayIdx}`} style={{ borderBottom: `8px solid ${COLORS.bg}` }}>
                                    {/* Day Header */}
                                    <div style={{ padding: "1rem 1.5rem", backgroundColor: "#fcfcfc", borderBottom: `1px solid ${COLORS.border}`, display: "flex", gap: "1.5rem", alignItems: "center" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px", width: "100px" }}>
                                            <div style={{ width: "32px", height: "32px", borderRadius: "8px", backgroundColor: COLORS.darkBlue, color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: "0.8rem" }}>{day.day}</div>
                                            <span style={{ fontWeight: 700, fontSize: "0.85rem" }}>DAY</span>
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <input
                                                value={day.itinerary}
                                                onChange={(e) => updateItinerary(day.id, e.target.value)}
                                                placeholder="Enter day itinerary/destination..."
                                                style={{ border: "none", background: "transparent", outline: "none", width: "100%", fontWeight: 700, fontSize: "1rem", color: COLORS.textTitle }}
                                            />
                                            <div style={{ fontSize: "0.7rem", color: COLORS.textMuted }}>{day.date}</div>
                                        </div>
                                        <div style={{ display: "flex", gap: "10px" }}>
                                            <button onClick={() => deleteDay(day.id)} style={{ color: COLORS.red, background: "none", border: "none", cursor: "pointer", opacity: 0.6 }}><Trash2 size={16} /></button>
                                            <button onClick={() => addItemToDay(day.id)} style={{ ...btnStyle(false), padding: "4px 10px", fontSize: "0.75rem" }}><Plus size={14} /> Add Item</button>
                                        </div>
                                    </div>

                                    {/* Day's Item List */}
                                    <div style={{ padding: "0 1.5rem" }}>
                                        <table style={{ width: "100%", borderCollapse: "collapse" }}>
                                            <thead>
                                                <tr>
                                                    <th style={thStyle}>ITEM / SERVICE</th>
                                                    <th style={thStyle}>CATEGORY</th>
                                                    <th style={thStyle}>UNIT COST</th>
                                                    <th style={thStyle}>QTY</th>
                                                    <th style={{ ...thStyle, textAlign: "right" }}>BUDGET</th>
                                                    <th style={{ ...thStyle, textAlign: "right", color: COLORS.accent }}>ACTUAL</th>
                                                    <th style={{ ...thStyle, textAlign: "center", width: "30px" }}></th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {day.items.map((item, itemIdx) => (
                                                    <tr key={`item-${item.id}-${itemIdx}`} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                                                        <td style={{ padding: "1rem 0" }}>
                                                            <input
                                                                value={item.label}
                                                                onChange={(e) => updateItem(day.id, item.id, 'label', e.target.value)}
                                                                style={tableInputStyle(true)}
                                                            />
                                                        </td>
                                                        <td>
                                                            <select
                                                                value={item.category}
                                                                onChange={(e) => updateItem(day.id, item.id, 'category', e.target.value)}
                                                                style={selectStyle}
                                                            >
                                                                {CATEGORIES.map(cat => <option key={cat.id} value={cat.id}>{cat.label}</option>)}
                                                            </select>
                                                        </td>
                                                        <td>
                                                            <div style={{ display: "flex", alignItems: "center", fontWeight: 600 }}>
                                                                <span>$</span>
                                                                <input
                                                                    type="number"
                                                                    value={item.unitCost}
                                                                    onChange={(e) => updateItem(day.id, item.id, 'unitCost', parseFloat(e.target.value) || 0)}
                                                                    style={{ ...tableInputStyle(), width: "60px" }}
                                                                />
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <input
                                                                type="number"
                                                                value={item.qty}
                                                                onChange={(e) => updateItem(day.id, item.id, 'qty', parseInt(e.target.value) || 1)}
                                                                style={{ ...tableInputStyle(), width: "40px" }}
                                                            />
                                                        </td>
                                                        <td style={{ textAlign: "right", fontWeight: 600, fontSize: "0.85rem" }}>
                                                            ${(item.unitCost * item.qty).toLocaleString()}
                                                        </td>
                                                        <td style={{ textAlign: "right" }}>
                                                            <div style={{ display: "flex", alignItems: "center", justifyContent: 'flex-end', fontWeight: 700, color: COLORS.accent }}>
                                                                <span>$</span>
                                                                <input
                                                                    type="number"
                                                                    value={item.actualCost !== undefined ? item.actualCost : (item.unitCost * item.qty)}
                                                                    onChange={(e) => updateItem(day.id, item.id, 'actualCost', parseFloat(e.target.value) || 0)}
                                                                    style={{ ...tableInputStyle(true), width: "60px", textAlign: 'right', color: COLORS.accent }}
                                                                />
                                                            </div>
                                                        </td>
                                                        <td style={{ textAlign: "center" }}>
                                                            <button onClick={() => deleteItem(day.id, item.id)} style={{ color: COLORS.textMuted, border: "none", background: "none", cursor: "pointer" }}><Trash2 size={14} /></button>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {day.items.length === 0 && (
                                                    <tr>
                                                        <td colSpan={6} style={{ padding: "1.5rem", textAlign: "center", color: COLORS.textMuted, fontSize: "0.8rem", fontStyle: "italic" }}>
                                                            No items added for this day yet. Click "Add Item" to start.
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div style={{ padding: "1.25rem 1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div style={{ fontSize: "0.8rem", color: COLORS.textMuted }}>Total Operational Days: {rows.length}</div>
                            <button onClick={addDay} style={{ ...btnStyle(true), width: "auto" }}><Plus size={16} /> Add Travel Day</button>
                        </div>
                    </div>
                </div>

                {/* RIGHT COLUMN: SIDEBAR SUMMARY */}
                <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", position: "sticky", top: "1.5rem" }}>

                    <div style={{ ...cardStyle, background: "#fefcf5", border: "1px solid #f9eecd" }}>
                        <div style={{ padding: "1.5rem" }}>
                            <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: COLORS.textTitle, marginBottom: "1.5rem" }}>Cost Summary</h2>

                            <div style={summaryRow}>
                                <span>Budgeted Cost</span>
                                <span style={{ fontWeight: 600 }}>${totals.netCost.toLocaleString()}</span>
                            </div>
                            <div style={summaryRow}>
                                <span style={{ color: COLORS.accent }}>Actual Settlement Cost</span>
                                <span style={{ fontWeight: 700, color: COLORS.accent }}>${totals.totalActualCost.toLocaleString()}</span>
                            </div>
                            <div style={summaryRow}>
                                <span style={{ color: totals.gpVariance > 0 ? COLORS.red : COLORS.green }}>GP Variance</span>
                                <span style={{ fontWeight: 600, color: totals.gpVariance > 0 ? COLORS.red : COLORS.green }}>
                                    {totals.gpVariance > 0 ? '+' : ''}${totals.gpVariance.toLocaleString()}
                                </span>
                            </div>
                            <div style={summaryRow}>
                                <span style={{ opacity: 0.7 }}>FX Attrition Est.</span>
                                <span style={{ fontWeight: 500, fontSize: '0.75rem', color: COLORS.textMuted }}>
                                    {totals.fxAttrition.toLocaleString()} UGX
                                </span>
                            </div>
                            <div style={summaryRow}>
                                <span>Markup (%)</span>
                                <input 
                                    type="number" 
                                    value={params.markupPercent} 
                                    onChange={(e) => setParams({ ...params, markupPercent: parseFloat(e.target.value) || 0 })}
                                    style={summaryInputStyle(COLORS.green)}
                                />
                            </div>
                            <div style={summaryRow}>
                                <span>Exchange Rate (UGX)</span>
                                <input 
                                    type="number" 
                                    value={params.exchangeRate} 
                                    onChange={(e) => setParams({ ...params, exchangeRate: parseFloat(e.target.value) || 0 })}
                                    style={summaryInputStyle()}
                                />
                            </div>

                            <div style={{ margin: "1.5rem 0", padding: "1.5rem 0", borderTop: `1px dashed #d6bc71`, borderBottom: `1px dashed #d6bc71`, textAlign: "center" }}>
                                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: COLORS.textMuted, letterSpacing: "1px", marginBottom: "0.5rem" }}>GRAND TOTAL QUOTE</div>
                                <div style={{ fontSize: "2.5rem", fontWeight: 900, color: COLORS.accent, lineHeight: 1 }}>
                                    ${totals.grandTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                                </div>
                                <div style={{ fontSize: "0.8rem", fontWeight: 700, color: COLORS.textMuted, marginTop: "0.5rem" }}>
                                    ≈ {totals.markupUGX.toLocaleString()} UGX MARKUP
                                </div>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <div style={{ color: COLORS.textMuted, fontSize: "0.75rem", fontWeight: 700 }}>
                                    QUOTE FOR {params.pax} GUESTS
                                </div>
                                <div style={{ textAlign: "right" }}>
                                    <div style={{ fontSize: "1.25rem", fontWeight: 900, color: COLORS.textTitle }}>
                                        ${totals.perGuest.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                                    </div>
                                    <div style={{ fontSize: "0.6rem", color: COLORS.textMuted }}>PER PERSON PER SAFARI</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div style={cardStyle}>
                        <div style={{ padding: "1.5rem" }}>
                            <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: COLORS.textTitle, marginBottom: "1.5rem" }}>Resource Distribution</h2>
                            <div style={{ display: "flex", justifyContent: "center", marginBottom: "1rem" }}>
                                <SunburstChart totals={totals} />
                            </div>

                            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                                <LegendItem label="Accommodation" color="#1ce900" pct={Math.round((totals.Accommodation / totals.netCost) * 100) || 0} />
                                <LegendItem label="Transport" color="#ffa500" pct={Math.round((totals.Transport / totals.netCost) * 100) || 0} />
                                <LegendItem label="Activities" color="#ff4500" pct={Math.round((totals.Activities / totals.netCost) * 100) || 0} />
                                <LegendItem label="Fees" color="#0000ff" pct={Math.round((totals.Fees / totals.netCost) * 100) || 0} />
                                <LegendItem label="Others" color="#f92800" pct={Math.round((totals.Others / totals.netCost) * 100) || 0} />
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={() => { if (confirm("Clear all data and reset to seed model?")) setRows(SEED_DATA); }}
                        style={{ ...btnStyle(false), justifyContent: "center", color: COLORS.red, borderStyle: "dashed" }}
                    >
                        <RefreshCcw size={14} /> RESET ALL CALCULATIONS
                    </button>
                </div>
            </div>
            
            </div>

            <style jsx global>{`
        input::-webkit-outer-spin-button,
        input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
        select { -webkit-appearance: none; }
      `}</style>
        </div>
    );
}

// ─────────────────────────────────────
// COMPONENTS
// ─────────────────────────────────────

interface MetaInputProps {
    label: string;
    value: string | number;
    onChange: (v: string) => void;
}

function MetaInput({ label, value, onChange }: MetaInputProps) {
    return (
        <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "0.6rem", fontWeight: 900, color: COLORS.textMuted, textTransform: "uppercase" }}>{label}</div>
            <input
                type="number"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                style={{ border: "none", background: "transparent", outline: "none", textAlign: "right", fontWeight: 800, fontSize: "0.9rem", width: "40px" }}
            />
        </div>
    );
}

interface LegendItemProps {
    label: string;
    color: string;
    pct: number;
}

function LegendItem({ label, color, pct }: LegendItemProps) {
    return (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div style={{ width: "10px", height: "10px", borderRadius: "3px", backgroundColor: color }}></div>
                <span style={{ fontSize: "0.8rem", fontWeight: 500 }}>{label}</span>
            </div>
            <span style={{ fontSize: "0.8rem", fontWeight: 800, color: COLORS.textTitle }}>{pct}%</span>
        </div>
    );
}

// ─────────────────────────────────────
// SUNBURST CHART COMPONENT
// ─────────────────────────────────────

function SunburstChart({ totals }: { totals: any }) {
    const data = [
        { label: "Accommodation", value: totals.Accommodation, color: "#1ce900", icon: Bed },
        { label: "Transport", value: totals.Transport, color: "#ffa500", icon: Car },
        { label: "Activities", value: totals.Activities, color: "#ff4500", icon: Map },
        { label: "Fees", value: totals.Fees, color: "#0000ff", icon: CreditCard },
        { label: "Others", value: totals.Others, color: "#f92800", icon: Box },
    ].filter(d => d.value > 0);

    const total = data.reduce((acc, d) => acc + d.value, 0);
    const size = 280;
    const center = size / 2;
    const radius = 90;
    const thickness = 40;
    const gap = 4; // Degrees between segments

    let cumulativeAngle = 0;

    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {/* Center Decoration */}
            <circle cx={center} cy={center} r={radius - thickness - 5} fill="#fff" filter="drop-shadow(0 4px 6px rgba(0,0,0,0.05))" />
            <Globe size={24} x={center - 12} y={center - 12} style={{ color: COLORS.textMuted, opacity: 0.3 }} />
            
            {data.map((d, i) => {
                const angle = (d.value / total) * (360 - data.length * gap);
                const startAngle = cumulativeAngle;
                const endAngle = cumulativeAngle + angle;
                cumulativeAngle = endAngle + gap;

                // Path calculation for arc
                const x1 = center + radius * Math.cos((startAngle - 90) * Math.PI / 180);
                const y1 = center + radius * Math.sin((startAngle - 90) * Math.PI / 180);
                const x2 = center + radius * Math.cos((endAngle - 90) * Math.PI / 180);
                const y2 = center + radius * Math.sin((endAngle - 90) * Math.PI / 180);

                const ix1 = center + (radius - thickness) * Math.cos((startAngle - 90) * Math.PI / 180);
                const iy1 = center + (radius - thickness) * Math.sin((startAngle - 90) * Math.PI / 180);
                const ix2 = center + (radius - thickness) * Math.cos((endAngle - 90) * Math.PI / 180);
                const iy2 = center + (radius - thickness) * Math.sin((endAngle - 90) * Math.PI / 180);

                const largeArcFlag = angle > 180 ? 1 : 0;
                const pathData = `
                    M ${x1} ${y1}
                    A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}
                    L ${ix2} ${iy2}
                    A ${radius - thickness} ${radius - thickness} 0 ${largeArcFlag} 0 ${ix1} ${iy1}
                    Z
                `;

                // Icon and label positions (middle of the segment)
                const midAngle = (startAngle + endAngle) / 2;
                const iconRadius = radius + 25;
                const labelRadius = radius - (thickness / 2);
                
                const lx = center + labelRadius * Math.cos((midAngle - 90) * Math.PI / 180);
                const ly = center + labelRadius * Math.sin((midAngle - 90) * Math.PI / 180);
                
                const iconX = center + iconRadius * Math.cos((midAngle - 90) * Math.PI / 180);
                const iconY = center + iconRadius * Math.sin((midAngle - 90) * Math.PI / 180);
                
                const IconComp = d.icon;
                const pct = Math.round((d.value / total) * 100);

                return (
                    <g key={d.label}>
                        <path d={pathData} fill={d.color} opacity={0.85} style={{ transition: 'all 0.3s' }} />
                        
                        {/* Percentage Label */}
                        <text 
                            x={lx} y={ly} 
                            fill="#fff" 
                            fontSize="10" 
                            fontWeight="900" 
                            textAnchor="middle" 
                            dominantBaseline="middle"
                        >
                            {pct}%
                        </text>

                        {/* External Icon and Line */}
                        <line 
                            x1={center + radius * Math.cos((midAngle - 90) * Math.PI / 180)}
                            y1={center + radius * Math.sin((midAngle - 90) * Math.PI / 180)}
                            x2={center + (radius + 15) * Math.cos((midAngle - 90) * Math.PI / 180)}
                            y2={center + (radius + 15) * Math.sin((midAngle - 90) * Math.PI / 180)}
                            stroke={d.color}
                            strokeWidth="1"
                            opacity={0.4}
                        />
                        <foreignObject x={iconX - 10} y={iconY - 10} width="20" height="20">
                            <IconComp size={16} style={{ color: d.color }} />
                        </foreignObject>
                    </g>
                );
            })}

            {total === 0 && (
                <text x={center} y={center} textAnchor="middle" fill={COLORS.textMuted} fontSize="12">No items yet</text>
            )}
        </svg>
    );
}

// ─────────────────────────────────────
// STYLES
// ─────────────────────────────────────

const cardStyle: React.CSSProperties = {
    backgroundColor: COLORS.card,
    borderRadius: "16px",
    boxShadow: "0 10px 40px rgba(0,0,0,0.08)",
    border: `1px solid ${COLORS.border}`,
    overflow: "hidden"
};

const thStyle: React.CSSProperties = {
    textAlign: "left",
    padding: "1rem 0",
    fontSize: "0.65rem",
    fontWeight: 900,
    color: COLORS.textMuted,
    letterSpacing: "1px",
    textTransform: "uppercase"
};

const summaryRow: React.CSSProperties = {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "0.85rem",
    marginBottom: "1rem"
};

const tableInputStyle = (bold = false): React.CSSProperties => ({
    border: "none",
    background: "transparent",
    outline: "none",
    width: "100%",
    fontWeight: bold ? 700 : 500,
    fontSize: "0.85rem",
    color: COLORS.textTitle,
    fontFamily: "inherit"
});

const selectStyle: React.CSSProperties = {
    border: "none",
    background: "transparent",
    outline: "none",
    fontSize: "0.8rem",
    color: COLORS.textMuted,
    fontWeight: 600,
    cursor: "pointer",
    fontFamily: "inherit"
};

function btnStyle(primary: boolean): React.CSSProperties {
    return {
        backgroundColor: primary ? COLORS.accent : "white",
        color: primary ? "white" : COLORS.textTitle,
        border: primary ? "none" : `1px solid ${COLORS.border}`,
        borderRadius: "10px",
        padding: "0.6rem 1.2rem",
        fontSize: "0.8rem",
        fontWeight: 700,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
    };
}

const summaryInputStyle = (color?: string): React.CSSProperties => ({
    border: "none",
    background: "rgba(0,0,0,0.03)",
    outline: "none",
    textAlign: "right",
    fontWeight: 700,
    fontSize: "0.85rem",
    width: "80px",
    padding: "4px 8px",
    borderRadius: "6px",
    color: color || COLORS.textTitle,
    fontFamily: FONTS.sans
});

const circleBtn: React.CSSProperties = {
    width: "32px", height: "32px", borderRadius: "50%", border: `1px solid ${COLORS.border}`,
    background: "white", display: "flex", alignItems: "center", justifyContent: "center",
    cursor: "pointer", color: COLORS.textMuted
};

// Custom dark blue color for icons (Deprecated: moved to COLORS)
