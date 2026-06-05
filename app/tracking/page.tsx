"use client";

import React, { useState, useEffect } from "react";
import {
  Plus, Search, Settings, Sun, Map as MapIcon,
  Calendar, Users, Bell, LayoutDashboard,
  Navigation, CheckCircle2, RotateCw, Clock,
  Zap, AlertTriangle,
  MapPin, MessageSquare, FileText, HelpCircle,
  Info, PlayCircle,
  Mail, DollarSign, BookOpen, Hotel, Star, Car
} from "lucide-react";
import Link from 'next/link';
import dynamic from "next/dynamic";
import { db } from "@/utils/firebase";
import { useAuth } from "@/context/AuthContext";
import { collection, doc, getDocs, onSnapshot, setDoc, query, orderBy } from "firebase/firestore";
import FleetTracker from "@/components/fleet/FleetTracker";
import CachedImage from "@/components/common/CachedImage";

// SSR-safe import for the map component
const TrackingMap = dynamic(() => import("@/components/tracking/TrackingMap"), {
  ssr: false,
  loading: () => (
    <div style={{ width: '100%', height: '100%', background: '#f3ead8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <RotateCw size={24} style={{ animation: 'spin 1s linear infinite', color: '#6b7280' }} />
    </div>
  )
});

// ─── Warm Safari Color Scheme (matches reference) ───
const C = {
  bg: "#fdfaf3",
  card: "rgba(255,255,255,0.85)",
  cardSolid: "#ffffff",
  text: "#1a1c1e",
  muted: "#6b7280",
  primary: "#D97706",
  border: "rgba(0,0,0,0.08)",
};

// ─── (No default static trips — all data comes from Firestore tracked_trips) ───

// ─── Safari Location Coordinates (lat, lon, label) ───
const LOCATION_MAP: Record<string, { lat: number; lon: number; label: string }> = {
  // Tanzania
  'serengeti': { lat: -2.3333, lon: 34.8333, label: 'Serengeti National Park' },
  'ngorongoro': { lat: -3.1833, lon: 35.5833, label: 'Ngorongoro Conservation Area' },
  'naabi': { lat: -2.82, lon: 35.10, label: 'Naabi Hill Gate, Serengeti' },
  'southern plains': { lat: -3.00, lon: 35.00, label: 'Southern Serengeti Plains' },
  'migration camp': { lat: -2.25, lon: 34.80, label: 'Migration Camp, Serengeti' },
  'seneto': { lat: -3.16, lon: 35.54, label: 'Seneto Gate, Ngorongoro' },
  'lerai': { lat: -3.19, lon: 35.59, label: 'Lerai Forest, Ngorongoro' },
  'tarangire': { lat: -3.8333, lon: 35.9167, label: 'Tarangire National Park' },
  'lake manyara': { lat: -3.3833, lon: 35.8000, label: 'Lake Manyara National Park' },
  'kilimanjaro': { lat: -3.0674, lon: 37.3556, label: 'Mount Kilimanjaro' },
  'zanzibar': { lat: -6.1659, lon: 39.2026, label: 'Zanzibar' },
  'ruaha': { lat: -7.7500, lon: 34.9167, label: 'Ruaha National Park' },
  'selous': { lat: -8.0000, lon: 37.4000, label: 'Selous Game Reserve' },
  'mikumi': { lat: -7.4167, lon: 37.1667, label: 'Mikumi National Park' },
  'arusha': { lat: -3.3869, lon: 36.6830, label: 'Arusha' },
  'dar es salaam': { lat: -6.7924, lon: 39.2083, label: 'Dar es Salaam' },

  // Specific Safari Destinations (Higher Priority Search)
  'olpajeta': { lat: 0.05, lon: 36.93, label: 'Ol Pejeta Conservancy' },
  'mount kenya': { lat: -0.1508, lon: 37.3084, label: 'Mount Kenya National Park' },
  'hells gate': { lat: -0.87, lon: 36.31, label: "Hell's Gate National Park" },
  'lake naivasha': { lat: -0.72, lon: 36.34, label: 'Lake Naivasha' },
  'lake elmenteita': { lat: -0.45, lon: 36.25, label: 'Lake Elmenteita' },
  'ndutu': { lat: -2.99, lon: 34.99, label: 'Ndutu Region' },
  'seronera': { lat: -2.33, lon: 34.83, label: 'Seronera, Serengeti' },
  'kogatende': { lat: -1.58, lon: 34.87, label: 'Kogatende, Serengeti' },
  'grumeti': { lat: -2.17, lon: 34.33, label: 'Grumeti Game Reserve' },
  'enonkishu': { lat: -1.18, lon: 35.15, label: 'Enonkishu Conservancy' },
  'ol choro': { lat: -1.15, lon: 35.10, label: 'Ol Choro Orogua Conservancy' },

  // Kenya
  'masai mara': { lat: -1.4833, lon: 35.1333, label: 'Masai Mara National Reserve' },
  'mara': { lat: -1.4833, lon: 35.1333, label: 'Masai Mara National Reserve' },
  'amboseli': { lat: -2.6527, lon: 37.2606, label: 'Amboseli National Park' },
  'tsavo': { lat: -2.9833, lon: 38.4667, label: 'Tsavo National Park' },
  'samburu': { lat: 0.6167, lon: 37.5333, label: 'Samburu National Reserve' },
  'nairobi': { lat: -1.2921, lon: 36.8219, label: 'Nairobi' },
  'lake nakuru': { lat: -0.3667, lon: 36.0833, label: 'Lake Nakuru National Park' },
  'diani': { lat: -4.3167, lon: 39.5833, label: 'Diani Beach' },

  // Uganda
  'bwindi': { lat: -1.0500, lon: 29.6167, label: 'Bwindi Impenetrable Forest' },
  'queen elizabeth': { lat: -0.2000, lon: 30.0000, label: 'Queen Elizabeth National Park' },
  'murchison': { lat: 2.2667, lon: 31.6667, label: 'Murchison Falls National Park' },
  'kibale': { lat: 0.4833, lon: 30.3667, label: 'Kibale National Park' },
  'kampala': { lat: 0.3476, lon: 32.5825, label: 'Kampala' },

  // Botswana
  'chobe': { lat: -18.4667, lon: 25.1500, label: 'Chobe National Park' },
  'okavango': { lat: -19.5000, lon: 22.5000, label: 'Okavango Delta' },

  // South Africa
  'kruger': { lat: -23.9884, lon: 31.5547, label: 'Kruger National Park' },

  // Fallback
  'default': { lat: -2.3333, lon: 34.8333, label: 'Serengeti National Park' },
};

// WMO Weather Code → description & emoji
const WMO_CODES: Record<number, { desc: string; emoji: string; gradient: string }> = {
  0: { desc: 'Clear Sky', emoji: '☀️', gradient: 'linear-gradient(135deg, #3b82f6, #1d4ed8)' },
  1: { desc: 'Mainly Clear', emoji: '🌤️', gradient: 'linear-gradient(135deg, #3b82f6, #1d4ed8)' },
  2: { desc: 'Partly Cloudy', emoji: '⛅', gradient: 'linear-gradient(135deg, #6b7280, #374151)' },
  3: { desc: 'Overcast', emoji: '☁️', gradient: 'linear-gradient(135deg, #6b7280, #374151)' },
  45: { desc: 'Foggy', emoji: '🌫️', gradient: 'linear-gradient(135deg, #9ca3af, #6b7280)' },
  48: { desc: 'Rime Fog', emoji: '🌫️', gradient: 'linear-gradient(135deg, #9ca3af, #6b7280)' },
  51: { desc: 'Light Drizzle', emoji: '🌦️', gradient: 'linear-gradient(135deg, #6b7280, #1e3a5f)' },
  53: { desc: 'Moderate Drizzle', emoji: '🌦️', gradient: 'linear-gradient(135deg, #6b7280, #1e3a5f)' },
  55: { desc: 'Dense Drizzle', emoji: '🌧️', gradient: 'linear-gradient(135deg, #4b5563, #1e3a5f)' },
  61: { desc: 'Light Rain', emoji: '🌧️', gradient: 'linear-gradient(135deg, #4b5563, #1e3a5f)' },
  63: { desc: 'Moderate Rain', emoji: '🌧️', gradient: 'linear-gradient(135deg, #374151, #1e293b)' },
  65: { desc: 'Heavy Rain', emoji: '🌧️', gradient: 'linear-gradient(135deg, #374151, #1e293b)' },
  71: { desc: 'Light Snow', emoji: '🌨️', gradient: 'linear-gradient(135deg, #94a3b8, #475569)' },
  73: { desc: 'Moderate Snow', emoji: '🌨️', gradient: 'linear-gradient(135deg, #94a3b8, #475569)' },
  75: { desc: 'Heavy Snow', emoji: '❄️', gradient: 'linear-gradient(135deg, #94a3b8, #475569)' },
  80: { desc: 'Rain Showers', emoji: '🌦️', gradient: 'linear-gradient(135deg, #4b5563, #1e3a5f)' },
  81: { desc: 'Moderate Showers', emoji: '🌧️', gradient: 'linear-gradient(135deg, #374151, #1e293b)' },
  82: { desc: 'Violent Showers', emoji: '⛈️', gradient: 'linear-gradient(135deg, #1f2937, #111827)' },
  95: { desc: 'Thunderstorm', emoji: '⛈️', gradient: 'linear-gradient(135deg, #1f2937, #111827)' },
  96: { desc: 'Thunderstorm + Hail', emoji: '⛈️', gradient: 'linear-gradient(135deg, #1f2937, #111827)' },
  99: { desc: 'Severe Thunderstorm', emoji: '⛈️', gradient: 'linear-gradient(135deg, #1f2937, #111827)' },
};

const getWeatherInfo = (code: number) => WMO_CODES[code] || WMO_CODES[0];

// Wind direction from degrees
const windDir = (deg: number) => {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
};

// Parse "06:30 AM" or "01:00 PM" into minutes from midnight
const parseTimeToMinutes = (timeStr: string) => {
  if (!timeStr || timeStr === '---') return 0;
  const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!match) return 0;
  let hours = parseInt(match[1]);
  const minutes = parseInt(match[2]);
  const ampm = match[3].toUpperCase();
  if (ampm === 'PM' && hours < 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
};

// Helper to get current time hardcoded to GMT+3 (East Africa Time)
const getNowInGMT3 = () => {
  const now = new Date();
  // Offset calculation: UTC + 3 hours
  return new Date(now.getTime() + (now.getTimezoneOffset() * 60000) + (3 * 3600000));
};

// ─── Sub-component Styles ───
const cardStyle: React.CSSProperties = {
  background: C.card,
  borderRadius: 16,
  padding: "1.25rem",
  boxShadow: "0 10px 40px rgba(0,0,0,0.08)",
  border: `1px solid ${C.border}`,
};

export default function TrackingPage() {
  const { currentUser, loading: authLoading } = useAuth();
  // Live trips synced from Firestore tracked_trips collection
  const [liveTrips, setLiveTrips] = useState<any[]>([]);
  const [itineraries, setItineraries] = useState<any[]>([]);
  const [trackedTripsRaw, setTrackedTripsRaw] = useState<any[] | null>(null); // null = not yet loaded
  const [firestoreOnline, setFirestoreOnline] = useState(true);
  const [selectedTrip, setSelectedTrip] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'missions' | 'fleet'>('missions');

  // Refs for auto-scroll and timeline focus
  const timelineRef = React.useRef<HTMLDivElement>(null);
  const todayHeaderRef = React.useRef<HTMLDivElement>(null);

  // Find active activity location from selectedTrip - Memoized to prevent map instability
  const activeLocation = React.useMemo(() => {
    if (!selectedTrip?.activities) return LOCATION_MAP['default'];

    // Find active activity (Ongoing) or Next activity if none are ongoing
    const activeIdx = selectedTrip.activities.findIndex((a: any) => a.active);
    const nextIdx = selectedTrip.activities.findIndex((a: any) => a.isNext);

    // Target index: Prioritize Ongoing, then Next
    const targetIdx = activeIdx !== -1 ? activeIdx : (nextIdx !== -1 ? nextIdx : 0);
    const targetAct = targetIdx !== -1 ? selectedTrip.activities[targetIdx] : null;

    let destinationText = "";
    if (targetIdx !== -1) {
      // Look backwards from the target activity for the first header (Destination/Day)
      for (let i = targetIdx; i >= 0; i--) {
        if (selectedTrip.activities[i].isHeader) {
          // The desc field of a header usually contains the destination (e.g. Serengeti)
          destinationText = selectedTrip.activities[i].desc || "";
          break;
        }
      }

      // If still no destination text from headers, check the activity's own description
      if (!destinationText && targetAct) {
        destinationText = targetAct.desc || "";
      }
    }

    // Combine search terms to increase match probability
    const searchText = (
      (destinationText) + " " +
      (targetAct?.title || "") + " " +
      (selectedTrip.title || "")
    ).toLowerCase();

    // Search through location map for a match, prioritized by specificity (longer keys first)
    let bestMatch = LOCATION_MAP['default'];

    // ── NEW: Look for exact coordinates in headers first ──
    if (targetIdx !== -1) {
      for (let i = targetIdx; i >= 0; i--) {
        if (selectedTrip.activities[i].isHeader && selectedTrip.activities[i].lat !== undefined && selectedTrip.activities[i].lon !== undefined) {
          return { 
            lat: selectedTrip.activities[i].lat, 
            lon: selectedTrip.activities[i].lon, 
            label: selectedTrip.activities[i].desc || "Target Activity Location" 
          };
        }
      }
    }

    const sortedKeys = Object.keys(LOCATION_MAP).sort((a, b) => b.length - a.length);

    for (const key of sortedKeys) {
      if (key === 'default') continue;
      // Use word boundary matching for better precision if possible, 
      // but simple includes is often better for compound names
      if (searchText.includes(key.toLowerCase())) {
        bestMatch = LOCATION_MAP[key];
        break;
      }
    }

    return bestMatch;
  }, [selectedTrip?.id, selectedTrip?.activities, selectedTrip?.title]);

  // Weather state
  const [weather, setWeather] = useState<any>(null);
  const [weatherLocation, setWeatherLocation] = useState('Serengeti National Park');
  const [weatherLoading, setWeatherLoading] = useState(true);

  // Contextual alerts
  const [alerts, setAlerts] = useState<{ type: string; title: string; msg: string; action?: string }[]>([
    { type: 'info', title: 'System Ready', msg: 'Live weather and alerts will update when a trip is selected.' },
  ]);

  // 1. Dual Listeners for real-time synchronization
  useEffect(() => {
    if (!currentUser || authLoading) return;

    const unsubItin = onSnapshot(collection(db, "itineraries"), (snap) => {
      setFirestoreOnline(true);
      setItineraries(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => {
      console.error("Tracking itineraries sync error:", err);
      setFirestoreOnline(false);
    });

    const unsubTracked = onSnapshot(collection(db, "tracked_trips"), (snap) => {
      setFirestoreOnline(true);
      setTrackedTripsRaw(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => {
      console.error("Tracking trips sync error:", err);
      setFirestoreOnline(false);
    });

    return () => {
      unsubItin();
      unsubTracked();
    };
  }, [currentUser, authLoading]);

  // 2. Normalization effect: Merges raw tracked trips with latest itinerary data
  useEffect(() => {
    // null means Firestore hasn't responded yet — keep showing defaults
    if (trackedTripsRaw === null) return;
    // Empty array = Firestore confirmed no tracked trips, so show empty state
    if (trackedTripsRaw.length === 0) {
      setLiveTrips([]);
      return;
    }

    const merged = trackedTripsRaw.map((trip: any) => {
      // Find matching itinerary
      const matchItin = itineraries.find((it: any) =>
        it.code === trip.id || it.id === trip.id || it.id === trip.itineraryId
      );

      let tripToMerge = { ...trip };

      if (matchItin) {
        tripToMerge.title = matchItin.name || matchItin.title || trip.title;
        const itinDays = matchItin.fullData?.days || matchItin.content?.days;

        if (itinDays && itinDays.length > 0) {
          const exactActivities: any[] = [];
          const oldStates = new Map();

          // Preserve existing manual toggles
          (trip.activities || []).forEach((a: any) => {
            if (!a.isHeader) oldStates.set(a.title + a.time, { done: a.done, active: a.active });
          });

          itinDays.forEach((day: any, idx: number) => {
            const dest = day.destination && day.destination !== 'Select Destination' ? day.destination : 'Safari Schedule';
            exactActivities.push({
              title: `DAY ${idx + 1}`,
              desc: dest,
              time: '---',
              isHeader: true,
              date: day.date || '',
              lat: day.lat,
              lon: day.lon
            });

            (day.items || []).forEach((item: any) => {
              const name = item.activity || item.title || '';
              const time = item.time || '';
              const state = oldStates.get(name + time) || { done: false, active: false };
              exactActivities.push({
                title: name,
                desc: item.notes || '',
                time: time,
                done: state.done,
                active: state.active
              });
            });
          });

          tripToMerge.activities = exactActivities;
        }
      }

      // Apply real-time status calculation to ensure 'done' flags are correct for expired trips
      const activitiesWithStatus = calculateActivityStatuses(tripToMerge);
      return { ...tripToMerge, activities: activitiesWithStatus };
    });

    setLiveTrips(merged);
  }, [itineraries, trackedTripsRaw]);

  // 3. Keep selectedTrip context updated when underlying data changes
  useEffect(() => {
    if (selectedTrip?.id) {
      const fresh = liveTrips.find(t => t.id === selectedTrip.id);
      if (fresh) {
        // Stable JSON check to prevent unnecessary re-renders or infinite loops
        if (JSON.stringify(fresh.activities) !== JSON.stringify(selectedTrip.activities)) {
          setSelectedTrip(fresh);
        }
      }
    }
  }, [liveTrips, selectedTrip?.id]);

  // ── Strip undefined values recursively before any Firestore write ──
  const sanitizeForFirestore = (obj: any): any => {
    if (Array.isArray(obj)) {
      return obj.map(sanitizeForFirestore);
    }
    if (obj !== null && typeof obj === 'object') {
      return Object.fromEntries(
        Object.entries(obj)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => [k, sanitizeForFirestore(v)])
      );
    }
    return obj;
  };

  const handleToggleActivity = async (tripId: string, activityIndex: number) => {
    const trip = liveTrips.find(t => t.id === tripId);
    if (!trip || !trip.activities) return;

    const newActivities = [...trip.activities];
    const activity = { ...newActivities[activityIndex] };

    // Toggle done state
    activity.done = !activity.done;

    // If marking as done, move active to next non-header
    if (activity.done) {
      activity.active = false;
      let nextIdx = activityIndex + 1;
      while (nextIdx < newActivities.length && newActivities[nextIdx].isHeader) {
        nextIdx++;
      }
      if (nextIdx < newActivities.length) {
        newActivities[nextIdx] = { ...newActivities[nextIdx], active: true };
      }
    } else {
      // If unmarking as done, maybe make it active again if no other is active
      const hasActive = newActivities.some((a, i) => i !== activityIndex && a.active);
      if (!hasActive) activity.active = true;
    }

    newActivities[activityIndex] = activity;

    try {
      const payload = sanitizeForFirestore({ ...trip, activities: newActivities });
      await setDoc(doc(db, "tracked_trips", tripId), payload);
    } catch (err) {
      console.error("Failed to sync activity toggle", err);
    }
  };

  // ── Parse a date string like "Mar 13, 2026" or "2026-03-13" into a midnight Date ──
  const parseDayDate = (dateStr: string): Date | null => {
    if (!dateStr) return null;
    // Try "MMM dd, yyyy" first (e.g. "Mar 13, 2026")
    let d = new Date(dateStr);
    if (!isNaN(d.getTime())) return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    // Try appending current year for short formats
    d = new Date(`${dateStr}, ${new Date().getFullYear()}`);
    if (!isNaN(d.getTime())) return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return null;
  };

  // Helper to calculate runtime statuses for activities
  const calculateActivityStatuses = (trip: any) => {
    if (!trip || !trip.activities || trip.activities.length === 0) return trip?.activities || [];

    const status = getSafariStatus(trip.dates);
    // If the entire trip is in the past (TRACKED), mark all as completed
    if (status.label === "TRACKED") {
      return trip.activities.map((a: any) => {
        if (a.isHeader) return a;
        return { ...a, done: true, active: false, isNext: false, comingSoon: false };
      });
    }

    const now = getNowInGMT3();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const DEFAULT_DURATION = 150; // minutes – fallback if no next activity

    // ── Strategy A: Use real per-day dates from headers ──
    // Check if any header has a real date attached
    const hasRealDates = trip.activities.some((a: any) => a.isHeader && a.date);

    if (hasRealDates) {
      // Build a map: for each activity index, find its parent header's date
      let currentHeaderDate: Date | null = null;
      let currentHeaderIdx = -1;
      const activityDateMap: { headerDate: Date | null; headerIdx: number }[] = [];

      for (let i = 0; i < trip.activities.length; i++) {
        if (trip.activities[i].isHeader) {
          currentHeaderDate = parseDayDate(trip.activities[i].date);
          currentHeaderIdx = i;
        }
        activityDateMap.push({ headerDate: currentHeaderDate, headerIdx: currentHeaderIdx });
      }

      // Find the header for today (if any)
      const todayHeaderIdx = trip.activities.findIndex((a: any) => {
        if (!a.isHeader || !a.date) return false;
        const hDate = parseDayDate(a.date);
        const isToday = hDate && hDate.getTime() === today.getTime();
        return isToday;
      });

      // Find the boundary of today's activities
      let todayEndIdx = trip.activities.length;
      if (todayHeaderIdx !== -1) {
        const nextH = trip.activities.findIndex((a: any, i: number) => i > todayHeaderIdx && a.isHeader);
        todayEndIdx = nextH !== -1 ? nextH : trip.activities.length;
      }

      // For today's section, find ongoing and next activity
      let ongoingIdx = -1;
      let nextIdx = -1;
      if (todayHeaderIdx !== -1) {
        for (let i = todayHeaderIdx + 1; i < todayEndIdx; i++) {
          if (trip.activities[i].isHeader) continue;
          const actTime = parseTimeToMinutes(trip.activities[i].time);
          const nextAct = trip.activities.slice(i + 1, todayEndIdx).find((a: any) => !a.isHeader);
          const endTime = nextAct ? parseTimeToMinutes(nextAct.time) : actTime + DEFAULT_DURATION;
          if (nowMins >= actTime && nowMins < endTime) ongoingIdx = i;
          if (actTime > nowMins && nextIdx === -1) nextIdx = i;
        }
      }

      return trip.activities.map((a: any, idx: number) => {
        if (a.isHeader) return a;

        const myDate = activityDateMap[idx]?.headerDate;
        const actTime = parseTimeToMinutes(a.time);
        let isDone = false;
        let isLive = false;
        let isNext = false;
        let isComingSoon = false;

        if (!myDate) {
          // No date on parent header — treat as coming soon
          isComingSoon = true;
        } else if (myDate.getTime() < today.getTime()) {
          // Past day → completed
          isDone = true;
        } else if (myDate.getTime() > today.getTime()) {
          // Future day → coming soon
          isComingSoon = true;
        } else {
          // Today → compare by time
          isLive = idx === ongoingIdx;
          isNext = idx === nextIdx;
          if (!isLive && !isNext) {
            const nextAct = trip.activities.slice(idx + 1, todayEndIdx).find((act: any) => !act.isHeader);
            const endTime = nextAct ? parseTimeToMinutes(nextAct.time) : actTime + DEFAULT_DURATION;
            if (nowMins >= endTime) isDone = true;
            else if (nowMins < actTime) isComingSoon = true;
          }
        }

        const displayDate = myDate ? myDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
        const isTodayDate = myDate ? myDate.getTime() === today.getTime() : false;
        return { ...a, active: isLive, isNext, done: isDone, comingSoon: isComingSoon, isToday: idx === todayHeaderIdx, displayDate, isTodayDate };
      });
    }

    // ── Strategy B: Fallback — use relative day arithmetic from trip.dates ──
    const dateParts = (trip.dates || '').split(' - ');
    if (dateParts.length < 1) return trip.activities;

    const startDate = new Date(dateParts[0]);
    const tripStart = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    const isFutureTrip = today < tripStart;

    const diffTime = today.getTime() - tripStart.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;

    const dayHeaderTitle = `DAY ${diffDays}`;
    const todayHeaderIdx = trip.activities.findIndex((a: any) => a.isHeader && a.title.toUpperCase() === dayHeaderTitle.toUpperCase());
    let activeDayHeaderIdx = todayHeaderIdx;
    if (activeDayHeaderIdx === -1) activeDayHeaderIdx = trip.activities.findIndex((a: any) => a.isHeader);

    const nextHeaderIdx = trip.activities.findIndex((a: any, i: number) => i > activeDayHeaderIdx && a.isHeader);
    const dayEndIdx = nextHeaderIdx !== -1 ? nextHeaderIdx : trip.activities.length;

    let ongoingIdx = -1;
    let nextIdx = -1;

    if (!isFutureTrip && activeDayHeaderIdx !== -1) {
      for (let i = activeDayHeaderIdx + 1; i < dayEndIdx; i++) {
        if (trip.activities[i].isHeader) continue;
        const actTime = parseTimeToMinutes(trip.activities[i].time);

        // Find next activity to determine window [Start, NextStart)
        const nextActivity = trip.activities.slice(i + 1, dayEndIdx).find((a: any) => !a.isHeader);
        const endTime = nextActivity ? parseTimeToMinutes(nextActivity.time) : actTime + DEFAULT_DURATION;

        if (nowMins >= actTime && nowMins < endTime) ongoingIdx = i;
        if (actTime > nowMins && nextIdx === -1) nextIdx = i;
      }
    }

    return trip.activities.map((a: any, idx: number) => {
      if (a.isHeader) return a;
      const actTime = parseTimeToMinutes(a.time);
      const isOngoing = !isFutureTrip && idx === ongoingIdx;
      const isNextAct = !isFutureTrip && idx === nextIdx;
      let isDone = false;
      let isComingSoon = false;
      const activityDayIdx = trip.activities.slice(0, idx + 1).filter((act: any) => act.isHeader).length;

      if (isFutureTrip) {
        isComingSoon = true;
      } else if (activityDayIdx < diffDays) {
        isDone = true;
      } else if (activityDayIdx > diffDays) {
        isComingSoon = true;
      } else if (activityDayIdx === diffDays) {
        const nextNonHeader = trip.activities.slice(idx + 1, dayEndIdx).find((act: any) => !act.isHeader);
        const endTime = nextNonHeader ? parseTimeToMinutes(nextNonHeader.time) : actTime + DEFAULT_DURATION;
        if (nowMins >= endTime) isDone = true;
        else if (nowMins < actTime && !isOngoing) isComingSoon = true;
      }

      const activityDate = new Date(tripStart);
      activityDate.setDate(tripStart.getDate() + activityDayIdx - 1);
      const displayDate = activityDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const isTodayDate = activityDate.getTime() === today.getTime();
      return { ...a, active: isOngoing, isNext: isNextAct, done: isDone, comingSoon: isComingSoon, isToday: idx === todayHeaderIdx, displayDate, isTodayDate };
    });
  };

  // Keep selectedTrip synced with latest liveTrips data WITHOUT losing runtime statuses
  useEffect(() => {
    if (!selectedTrip) return;
    const freshTrip = liveTrips.find((t: any) => t.id === selectedTrip.id);
    if (freshTrip) {
      const updatedActs = calculateActivityStatuses(freshTrip);
      if (JSON.stringify(updatedActs) !== JSON.stringify(selectedTrip.activities)) {
        setSelectedTrip({ ...freshTrip, activities: updatedActs });
      }
    }
  }, [liveTrips]);

  // Auto-track current activity based on time for Live trips
  useEffect(() => {
    const autoTrack = () => {
      if (!selectedTrip) return;
      const updatedActs = calculateActivityStatuses(selectedTrip);
      if (JSON.stringify(updatedActs) !== JSON.stringify(selectedTrip.activities)) {
        setSelectedTrip({ ...selectedTrip, activities: updatedActs });
      }
    };
    const timer = setInterval(autoTrack, 30000);
    autoTrack();
    return () => clearInterval(timer);
  }, [selectedTrip?.id, liveTrips, selectedTrip?.dates]);

  // Handle auto-scroll to "Today" on trip selection
  useEffect(() => {
    if (selectedTrip && todayHeaderRef.current) {
      // Small timeout to ensure DOM is ready and layout has settled
      const timer = setTimeout(() => {
        todayHeaderRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [selectedTrip?.id]);


  // Helper to determine if a safari is live, past (tracked) or upcoming (coming soon)
  const getSafariStatus = (dates: string) => {
    try {
      if (!dates) return { live: true, label: "LIVE" };
      const parts = dates.split(' - ').map(s => s.trim());
      if (parts.length < 1) return { live: true, label: "LIVE" };

      let startStr = parts[0];
      let endStr = parts[parts.length - 1];

      // Robust month/year extraction for shared formats like "Mar 10 - 17, 2026"
      const extractMonth = (s: string) => {
        const match = s.match(/([a-zA-Z]{3,})/);
        return match ? match[1] : null;
      };

      const startMonth = extractMonth(startStr);
      const endMonth = extractMonth(endStr);
      const currentYear = new Date().getFullYear();

      // Ensure startStr has a year if possible
      if (!startStr.includes(`${currentYear}`) && !startStr.includes(`${currentYear + 1}`)) {
        startStr = `${startStr}, ${currentYear}`;
      }

      // If end month is missing but start month exists (shared month format)
      if (!endMonth && startMonth && /^\d/.test(endStr)) {
        endStr = `${startMonth} ${endStr}`;
      }

      // Ensure endStr has a year
      if (!endStr.includes(`${currentYear}`) && !endStr.includes(`${currentYear + 1}`)) {
        endStr = `${endStr}, ${currentYear}`;
      }

      const startDate = new Date(startStr);
      const endDate = new Date(endStr);

      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return { live: true, label: "LIVE", comingSoon: false };
      }

      const now = getNowInGMT3();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const tripStart = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
      const tripEnd = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());

      // Fix: Expired trips (TRACKED)
      if (today > tripEnd) return { live: false, label: "TRACKED", comingSoon: false };
      // Upcoming trips
      if (today < tripStart) return { live: false, label: "COMING SOON", comingSoon: true };

      return { live: true, label: "LIVE", comingSoon: false };
    } catch (e) {
      console.error("Safari status parse error:", e);
      return { live: true, label: "LIVE", comingSoon: false };
    }
  };


  // Fetch weather whenever activeLocation changes
  useEffect(() => {
    const location = activeLocation;
    setWeatherLocation(location.label);
    setWeatherLoading(true);

    const fetchWeather = async () => {
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${location.lat}&longitude=${location.lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,uv_index&timezone=auto`
        );
        const data = await res.json();
        if (data.current) {
          setWeather(data.current);
          // Generate contextual alerts
          generateAlerts(data.current, location.label, selectedTrip);
        }
      } catch {
        setWeather(null);
      } finally {
        setWeatherLoading(false);
      }
    };
    fetchWeather();

    // Refresh weather every 5 minutes
    const interval = setInterval(fetchWeather, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [selectedTrip?.id, selectedTrip?.activities]);

  // Generate contextual alerts based on weather + location
  const generateAlerts = (wx: any, locationName: string, trip: any) => {
    const newAlerts: { type: string; title: string; msg: string; action?: string }[] = [];
    const weatherInfo = getWeatherInfo(wx.weather_code);
    const tripLabel = trip?.title || trip?.id || 'Current Trip';

    // Rain alerts
    if ([61, 63, 65, 80, 81, 82].includes(wx.weather_code)) {
      newAlerts.push({
        type: 'danger',
        title: '🌧️ Rain Warning',
        msg: `${weatherInfo.desc} reported at ${locationName}. Road conditions may be affected for ${tripLabel}. Consider route adjustments.`,
        action: 'Notify Guide',
      });
    }
    // Thunderstorm alerts
    if ([95, 96, 99].includes(wx.weather_code)) {
      newAlerts.push({
        type: 'danger',
        title: '⛈️ Severe Weather Alert',
        msg: `${weatherInfo.desc} in the ${locationName} area. Advise guests to seek shelter. Open-vehicle drives should be paused.`,
        action: 'Emergency Protocol',
      });
    }
    // High wind
    if (wx.wind_speed_10m > 30) {
      newAlerts.push({
        type: 'warning',
        title: '💨 High Wind Advisory',
        msg: `Wind speed at ${Math.round(wx.wind_speed_10m)} km/h near ${locationName}. Hot air balloon activities may be cancelled.`,
      });
    }
    // High UV
    if (wx.uv_index >= 8) {
      newAlerts.push({
        type: 'warning',
        title: '☀️ Extreme UV Index',
        msg: `UV index is ${wx.uv_index} at ${locationName}. Ensure guests have sun protection and hydration during game drives.`,
      });
    } else if (wx.uv_index >= 6) {
      newAlerts.push({
        type: 'info',
        title: '🧴 High UV Advisory',
        msg: `UV index is ${wx.uv_index} at ${locationName}. Recommend sunscreen and hats for outdoor activities.`,
      });
    }
    // Fog
    if ([45, 48].includes(wx.weather_code)) {
      newAlerts.push({
        type: 'warning',
        title: '🌫️ Low Visibility',
        msg: `Foggy conditions at ${locationName}. Game viewing may be limited in early hours. Driving with caution advised.`,
      });
    }
    // Humidity
    if (wx.relative_humidity_2m > 85) {
      newAlerts.push({
        type: 'info',
        title: '💧 High Humidity',
        msg: `Humidity is ${wx.relative_humidity_2m}% at ${locationName}. Guests may need extra hydration.`,
      });
    }
    // If clear and all good
    if (newAlerts.length === 0) {
      newAlerts.push({
        type: 'info',
        title: '✅ Conditions Favorable',
        msg: `${weatherInfo.desc} at ${locationName}. Excellent conditions for safari activities. ${tripLabel} is clear to proceed.`,
      });
    }
    setAlerts(newAlerts);
  };

  const sortedLiveTrips = [...liveTrips].sort((a, b) =>
    new Date(b.startedAt || 0).getTime() - new Date(a.startedAt || 0).getTime()
  );

  // ── Calculate Featured Trips (Top 2: Live > Upcoming) ─────
  const featuredTrips = React.useMemo(() => {
    const enriched = liveTrips.map(trip => {
      // In normalization, calculateActivityStatuses was already called, 
      // but featuredTrips might need updated day progress calculations
      const activities = trip.activities || [];
      const status = getSafariStatus(trip.dates);

      // Calculate progress percentage based on completed days
      const dayHeaders = activities.filter((a: any) => a.isHeader);
      const totalDays = dayHeaders.length || 1;
      let completedDays = 0;

      dayHeaders.forEach((header: any, idx: number) => {
        const startIdx = activities.indexOf(header);
        const nextHeader = dayHeaders[idx + 1];
        const endIdx = nextHeader ? activities.indexOf(nextHeader) : activities.length;
        const dayActivities = activities.slice(startIdx + 1, endIdx);
        if (dayActivities.length > 0 && dayActivities.every((a: any) => a.done)) {
          completedDays++;
        }
      });

      const progress = status.label === "TRACKED" ? 100 : (status.label === "COMING SOON" ? 0 : Math.round((completedDays / totalDays) * 100));

      // Real-time activity text
      let activityLabel = "First Activity";
      let activityTitle = activities.find((a: any) => !a.isHeader)?.title || "Planned";
      if (status.live) {
        const current = activities.find((a: any) => a.active);
        if (current) {
          activityLabel = "Ongoing";
          activityTitle = current.title;
        }
      }

      return {
        ...trip,
        activities,
        progress,
        statusLabel: status.label,
        activityLabel,
        activityTitle,
        isLive: status.live,
        isComingSoon: status.comingSoon,
        statusColor: status.label === "LIVE" ? "#16a34a" : (status.label === "COMING SOON" ? "#3b82f6" : "#6b7280"),
        barColor: status.label === "LIVE" ? "#16a34a" : (status.label === "COMING SOON" ? "#3b82f6" : "#6b7280")
      };
    });

    const ranked = enriched.sort((a, b) => {
      if (a.isLive && !b.isLive) return -1;
      if (!a.isLive && b.isLive) return 1;
      if (a.isComingSoon && !b.isComingSoon) return -1;
      if (!a.isComingSoon && b.isComingSoon) return 1;
      return new Date(a.startedAt || 0).getTime() - new Date(b.startedAt || 0).getTime();
    });

    const selected = ranked.slice(0, 2);
    return selected;
  }, [liveTrips]);

  const totalTracked = liveTrips.length;

  return (
    <div style={{ background: C.bg, minHeight: "calc(100vh - 80px)", padding: "1.5rem", fontFamily: "'Inter', sans-serif", overflowX: "hidden", width: "100%", boxSizing: "border-box" }}>

      {/* ── HEADER ────────────────────────────────── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2.5rem" }}>
        <div>
          <h1 style={{ fontSize: "1.875rem", fontWeight: 800, color: "#111827", margin: 0, letterSpacing: "-0.025em" }}>
            {activeTab === 'missions' ? "Live Mission Control & Tracking" : "Fleet Management & Logistics"}
          </h1>
          <p style={{ fontSize: "0.875rem", color: C.muted, marginTop: "0.25rem" }}>
            {activeTab === 'missions' ? "Real-time telemetry and operation oversight" : "Vehicle maintenance, driver assignment, and inventory monitoring"}
          </p>
          {!firestoreOnline && (
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              marginTop: "0.5rem", padding: "4px 12px", borderRadius: 8,
              background: "#fef3c7", border: "1px solid #fcd34d",
              fontSize: "0.75rem", fontWeight: 700, color: "#92400e"
            }}>
              <RotateCw size={12} style={{ animation: "spin 1.5s linear infinite" }} />
              Reconnecting to live data…
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: "0.75rem", background: "rgba(0,0,0,0.04)", padding: 4, borderRadius: 12 }}>
          <button 
            onClick={() => setActiveTab('missions')}
            style={{
              padding: "8px 16px", borderRadius: 10, fontSize: 13, fontWeight: 700,
              background: activeTab === 'missions' ? "#fff" : "transparent",
              color: activeTab === 'missions' ? C.primary : C.muted,
              boxShadow: activeTab === 'missions' ? "0 2px 8px rgba(0,0,0,0.05)" : "none",
              display: "flex", alignItems: "center", gap: 8, border: "none", cursor: "pointer"
            }}
          >
            <Navigation size={14} /> Missions
          </button>
          <button 
            onClick={() => setActiveTab('fleet')}
            style={{
              padding: "8px 16px", borderRadius: 10, fontSize: 13, fontWeight: 700,
              background: activeTab === 'fleet' ? "#fff" : "transparent",
              color: activeTab === 'fleet' ? C.primary : C.muted,
              boxShadow: activeTab === 'fleet' ? "0 2px 8px rgba(0,0,0,0.05)" : "none",
              display: "flex", alignItems: "center", gap: 8, border: "none", cursor: "pointer"
            }}
          >
            <Car size={14} /> Fleet
          </button>
        </div>
      </div>

      {activeTab === 'fleet' ? (
        <FleetTracker trips={liveTrips} itineraries={itineraries} />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: "1.25rem", minWidth: 0 }}>

        {/* ═══ LEFT COLUMN ═══ */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", minWidth: 0 }}>

          {/* ── MAP WIDGET (INTERACTIVE) ───── */}
          <div style={{ position: "relative", height: "320px", flexShrink: 0, borderRadius: "12px", overflow: "hidden", boxShadow: "0 1px 6px rgba(60,64,67,0.28), 0 2px 10px rgba(60,64,67,0.15)", border: "none" }}>
            <TrackingMap
              center={activeLocation}
              zoom={13}
              tripId={selectedTrip?.id}
              activityStatus={selectedTrip?.activities?.find((a: any) => a.active) ? "LIVE" : "PLANNED"}
              activityTitle={selectedTrip?.activities?.find((a: any) => a.active)?.title || selectedTrip?.activities?.find((a: any) => a.isNext)?.title}
            />

            {/* Live Ops Badge — Google Maps style chip */}
            <div style={{ position: "absolute", top: 10, left: 10, zIndex: 1000, background: 'white', padding: '6px 14px', borderRadius: '20px', boxShadow: '0 1px 5px rgba(0,0,0,0.15)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 8, height: 8, background: selectedTrip?.activities?.find((a: any) => a.active) ? '#34A853' : '#FBBC04', borderRadius: '50%', boxShadow: selectedTrip?.activities?.find((a: any) => a.active) ? '0 0 6px #34A853' : 'none' }}></div>
              <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#3c4043', letterSpacing: '0.02em' }}>Live Ops Center</span>
            </div>

            {/* Bottom info bar — Google Maps style */}
            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "8px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", background: 'white', borderTop: '1px solid #e8eaed', zIndex: 1000 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={13} color="#EA4335" />
                <span style={{ fontSize: "0.78rem", fontWeight: 600, color: '#202124' }}>{activeLocation.label}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: "0.62rem", color: '#9aa0a6', fontFamily: "'Roboto Mono', monospace", fontWeight: 500 }}>{activeLocation.lat.toFixed(4)}°, {activeLocation.lon.toFixed(4)}°</span>
                <span style={{ fontSize: "0.6rem", color: '#5f6368', fontWeight: 600, background: '#f1f3f4', padding: '2px 8px', borderRadius: 12 }}>#{selectedTrip?.id}</span>
              </div>
            </div>
          </div>



          {/* ── LIVE TRIPS from Reservations ───── */}
          {liveTrips.length > 0 && (
            <div style={{ ...cardStyle, maxHeight: "560px", overflow: "hidden", display: "flex", flexDirection: "column" }}>
              <h3 style={{ fontSize: "0.85rem", fontWeight: 800, color: C.text, marginBottom: "1.25rem", textTransform: "uppercase", letterSpacing: "1px", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
                <span>🟢 Active — Started from Reservations ({liveTrips.length})</span>
                <span style={{ fontSize: "0.7rem", color: C.muted, fontWeight: 500, textTransform: "none" }}>Sorted by recency</span>
              </h3>
              <div
                style={{
                  maxHeight: "480px",
                  overflowY: "auto",
                  msOverflowStyle: "none",
                  scrollbarWidth: "none",
                  paddingRight: "4px"
                }}
                className="hide-scrollbar"
              >
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "1rem" }}>
                  {sortedLiveTrips.map((trip: any) => {
                    const status = getSafariStatus(trip.dates);
                    return (
                      <div
                        key={trip.id}
                        onClick={() => setSelectedTrip(trip)}
                        style={{
                          ...cardStyle,
                          borderLeft: `4px solid ${status.label === "LIVE" ? "#16a34a" : status.label === "COMING SOON" ? "#3b82f6" : "#6b7280"}`,
                          cursor: "pointer",
                          outline: selectedTrip?.id === trip.id ? `2px solid ${status.label === "LIVE" ? "#16a34a" : status.label === "COMING SOON" ? "#3b82f6" : "#6b7280"}` : "none",
                          outlineOffset: 2,
                          transition: "outline 0.15s",
                          padding: "1.25rem",
                          opacity: status.label === "TRACKED" ? 0.7 : 1
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                          <div style={{ flex: 1 }}>
                            <p style={{ fontSize: "1rem", fontWeight: 800, color: C.text, margin: 0, lineHeight: 1.2 }}>{trip.title || trip.id}</p>
                            <p style={{ fontSize: "0.65rem", fontWeight: 700, color: C.muted, letterSpacing: "1px", margin: "4px 0 0" }}>TRIP #{trip.id}</p>
                          </div>
                          <span style={{
                            fontSize: "0.6rem",
                            fontWeight: 700,
                            padding: "3px 8px",
                            borderRadius: 4,
                            background: status.label === "LIVE" ? "#dcfce7" : status.label === "COMING SOON" ? "#eff6ff" : "#f3f4f6",
                            color: status.label === "LIVE" ? "#16a34a" : status.label === "COMING SOON" ? "#3b82f6" : "#6b7280",
                            whiteSpace: 'nowrap',
                            height: 'fit-content'
                          }}>
                            {status.label}
                          </span>
                        </div>
                        <div style={{ fontSize: "0.75rem", color: C.muted, display: "flex", flexDirection: "column", gap: 2 }}>
                          <span>📅 {trip.dates}</span>
                          <span>👤 {trip.agent} · {trip.totalPax} Pax</span>
                          <span style={{ fontSize: "0.65rem", color: "#9ca3af" }}>Started: {new Date(trip.startedAt).toLocaleString()}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── FEATURED SAFARI CARDS (Dynamic) ───── */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", flexShrink: 0 }}>
            {featuredTrips.map((trip: any, idx: number) => (
              <TripCard
                key={trip.id || idx}
                title={trip.title}
                id={trip.id}
                status={trip.statusLabel || trip.status}
                statusColor={trip.statusColor}
                activityLabel={trip.activityLabel}
                activityTitle={trip.activityTitle}
                day={trip.progress === 100 ? "Completed" : (trip.isComingSoon ? "Starting Soon" : `Day ${Math.max(1, Math.ceil((trip.progress / 100) * (trip.activities?.filter((a: any) => a.isHeader).length || 1)))}`)}
                progress={trip.progress}
                barColor={trip.barColor}
                img={trip.img || (idx === 0 ? "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&q=80&w=400" : "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&q=80&w=400")}
                selected={selectedTrip?.id === trip.id}
                onClick={() => setSelectedTrip(trip)}
              />
            ))}
          </div>

          {/* ── ACTIVITY TIMELINE ───── */}
          <div style={{ ...cardStyle, height: "680px", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 700, color: C.text, marginBottom: "1.25rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span>
                Activity Timeline — Trip #{selectedTrip?.id || "SAF-8821"}
                {selectedTrip && (
                  <span style={{
                    marginLeft: 8,
                    fontSize: "0.65rem",
                    fontWeight: 700,
                    background: getSafariStatus(selectedTrip.dates).live ? "#dcfce7" : "#f3f4f6",
                    color: getSafariStatus(selectedTrip.dates).live ? "#16a34a" : "#6b7280",
                    padding: "2px 8px",
                    borderRadius: 4
                  }}>
                    {getSafariStatus(selectedTrip.dates).label}
                  </span>
                )}
              </span>
              {!selectedTrip?.activities?.some((a: any) => a.active) && getSafariStatus(selectedTrip?.dates).live && (
                <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "#d97706", display: "flex", alignItems: "center", gap: 4 }}>
                  <Clock size={12} /> NO CURRENT ACTIVITY
                </span>
              )}
            </h3>
            <div
              ref={timelineRef}
              style={{
                position: "relative",
                overflowY: "auto",
                scrollBehavior: "smooth",
                flex: 1,
                minHeight: 0
              }}
              className="hide-scrollbar"
            >
              {selectedTrip?.activities ? selectedTrip.activities.map((a: any, i: number) => {
                const isFirstToday = a.isTodayDate && (i === 0 || !selectedTrip.activities[i-1]?.isTodayDate || selectedTrip.activities[i-1]?.isHeader);
                return (
                <TimelineItem
                  key={i}
                  index={i}
                  title={a.title}
                  desc={a.desc}
                  time={a.time}
                  done={a.done}
                  active={a.active}
                  isNext={a.isNext}
                  isHeader={a.isHeader}
                  comingSoon={a.comingSoon}
                  isTodayDate={a.isTodayDate}
                  displayDate={a.displayDate}
                  todayRef={isFirstToday ? todayHeaderRef : null}
                  noOngoing={!selectedTrip?.activities?.some((act: any) => act.active)}
                  onToggle={selectedTrip && !a.isHeader ? () => handleToggleActivity(selectedTrip.id, i) : undefined}
                />
              )}) : (
                <div style={{ padding: '2rem', textAlign: 'center', color: C.muted, fontSize: '0.85rem' }}>
                  <p style={{ fontWeight: 600, marginBottom: 4 }}>No trip selected</p>
                  <p>Start a trip from the Reservations page to see its timeline here.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ═══ RIGHT SIDEBAR ═══ */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>

          {/* ── WEATHER WIDGET (LIVE) ───── */}
          <div style={{ background: weather ? getWeatherInfo(weather.weather_code).gradient : 'linear-gradient(135deg, #3b82f6, #1d4ed8)', borderRadius: 16, padding: '1.5rem', color: 'white', position: 'relative', overflow: 'hidden', transition: 'background 0.5s' }}>
            <div style={{ position: 'absolute', top: -10, right: -10, opacity: 0.15, fontSize: '5rem' }}>
              {weather ? getWeatherInfo(weather.weather_code).emoji : '☀️'}
            </div>
            <p style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: 2, textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>📍 {weatherLocation}</p>
            {weatherLoading ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '1.5rem 0' }}>
                <RotateCw size={18} style={{ animation: 'spin 1s linear infinite' }} />
                <span style={{ fontSize: '0.85rem', opacity: 0.8 }}>Fetching live weather...</span>
              </div>
            ) : weather ? (
              <>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, marginBottom: '1.25rem', marginTop: '0.5rem' }}>
                  <span style={{ fontSize: '3rem', fontWeight: 800, lineHeight: 1 }}>{Math.round(weather.temperature_2m)}°</span>
                  <span style={{ fontSize: '1rem', opacity: 0.85, marginBottom: 4 }}>{getWeatherInfo(weather.weather_code).desc}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', background: 'rgba(255,255,255,0.15)', padding: '10px 14px', borderRadius: 10 }}>
                  <div style={{ textAlign: 'center' }}><div style={{ opacity: 0.7 }}>Humidity</div><div style={{ fontWeight: 700 }}>{weather.relative_humidity_2m}%</div></div>
                  <div style={{ textAlign: 'center' }}><div style={{ opacity: 0.7 }}>Wind</div><div style={{ fontWeight: 700 }}>{Math.round(weather.wind_speed_10m)} km/h {windDir(weather.wind_direction_10m)}</div></div>
                  <div style={{ textAlign: 'center' }}><div style={{ opacity: 0.7 }}>UV Index</div><div style={{ fontWeight: 700 }}>{weather.uv_index >= 8 ? '🔴 ' : weather.uv_index >= 6 ? '🟡 ' : ''}{weather.uv_index}</div></div>
                </div>
              </>
            ) : (
              <p style={{ opacity: 0.7, fontSize: '0.85rem', margin: '1.5rem 0' }}>Weather data unavailable</p>
            )}
          </div>

          {/* ── ALERTS CENTER (DYNAMIC) ───── */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: C.text, margin: 0 }}>
                Alerts Center
                <span style={{ marginLeft: 8, fontSize: '0.6rem', fontWeight: 600, background: '#f3f4f6', color: '#6b7280', padding: '2px 6px', borderRadius: 4, verticalAlign: 'middle' }}>
                  {alerts.length}
                </span>
              </h3>
              <span style={{ fontSize: '0.65rem', color: '#9ca3af', fontWeight: 500 }}>
                {weatherLocation}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {alerts.map((alert, i) => (
                <AlertItem key={i} type={alert.type} title={alert.title} msg={alert.msg} action={alert.action} />
              ))}
            </div>
          </div>

          {/* ── QUICK ACTIONS ───── */}
          <div style={cardStyle}>
            <h3 style={{ fontSize: "1rem", fontWeight: 700, color: C.text, marginBottom: "0.75rem" }}>Quick Actions</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <QABtn icon={<BookOpen size={18} />} label="Itineraries" href="/itineraries" />
              <QABtn icon={<Mail size={18} />} label="Emails" href="/emails" />
              <QABtn icon={<DollarSign size={18} />} label="Costings" href="/costings" />
              <QABtn icon={<FileText size={18} />} label="Reservations" href="/reservations" />
              <QABtn icon={<Hotel size={18} />} label="Accommodation" href="/accommodation" />
              <QABtn icon={<Star size={18} />} label="Evaluations" href="/evaluations" />
            </div>
          </div>
        </div>
      </div>
      )}

      <style jsx global>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;  /* IE and Edge */
          scrollbar-width: none;  /* Firefox */
        }
      `}</style>
    </div>
  );
}

// ─── SUB-COMPONENTS ──────────────────────────────────


function IconBtn({ children }: { children: React.ReactNode }) {
  return (
    <button style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(0,0,0,0.05)", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#555" }}>
      {children}
    </button>
  );
}

function MapBtn({ children }: { children: React.ReactNode }) {
  return (
    <button style={{ width: 30, height: 30, borderRadius: 8, background: "rgba(255,255,255,0.85)", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#333", boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }}>
      {children}
    </button>
  );
}

function TripCard({ title, id, status, statusColor, activityLabel, activityTitle, day, progress, barColor, img, selected, onClick }: any) {
  return (
    <div
      onClick={onClick}
      style={{
        ...cardStyle,
        borderLeft: `4px solid ${barColor}`,
        padding: "1.25rem",
        cursor: "pointer",
        outline: selected ? `2px solid ${barColor}` : "none",
        outlineOffset: 2,
        transition: "outline 0.15s",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        height: "160px",
        boxSizing: "border-box",
        flexShrink: 0,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem" }}>
        <div style={{ flex: 1, paddingRight: 8 }}>
          <h3 style={{ fontSize: "1rem", fontWeight: 700, color: C.text, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</h3>
          <p style={{ fontSize: "0.65rem", fontWeight: 700, color: barColor, letterSpacing: "1px", margin: "2px 0 0" }}>TRIP #{id}</p>
        </div>
        <span style={{ fontSize: "0.6rem", fontWeight: 700, padding: "3px 8px", borderRadius: 4, background: `${statusColor}15`, color: statusColor, whiteSpace: 'nowrap' }}>{status}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "0.75rem" }}>
        <CachedImage src={img} alt="" style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover" }} />
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <p style={{ fontSize: "0.8rem", fontWeight: 600, color: C.text, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{activityLabel}: {activityTitle}</p>
          <p style={{ fontSize: "0.65rem", color: C.muted, margin: 0 }}>Operational Update</p>
        </div>
      </div>
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.65rem", color: C.muted, fontWeight: 600, marginBottom: 4 }}>
          <span>Day {day}</span>
          <span>{progress}% Complete</span>
        </div>
        <div style={{ width: "100%", height: 6, background: "#e5e7eb", borderRadius: 3, overflow: "hidden" }}>
          <div style={{ width: `${progress}%`, height: "100%", background: barColor, borderRadius: 3, transition: "width 1s ease" }} />
        </div>
      </div>
    </div>
  );
}

function TimelineItem({ title, desc, time, done = false, active = false, isNext = false, isHeader = false, index, noOngoing = false, comingSoon = false, isTodayDate = false, displayDate, todayRef, onToggle }: any) {
  const [isExpanded, setIsExpanded] = React.useState(false);

  if (isHeader) {
    // Hide header items in the new layout, as the date is shown on each activity row
    return null;
  }

  const statusLabel = done ? "COMPLETED" : active ? "LIVE" : isNext ? "NEXT" : comingSoon ? "COMING SOON" : null;
  const statusColor = done ? "#16a34a" : active ? "#D97706" : isNext ? "#3b82f6" : comingSoon ? "#94a3b8" : "#6b7280";
  const isSolid = active || (isNext && noOngoing) || done || comingSoon;

  const dateText = isTodayDate ? "TODAY" : (displayDate || "---");

  return (
    <div 
      ref={todayRef}
      onClick={() => setIsExpanded(prev => !prev)}
      style={{ 
        display: "grid", 
        gridTemplateColumns: "100px 1fr 110px", 
        gap: "1rem", 
        padding: "1rem", 
        marginBottom: "0.75rem",
        background: active ? `${C.primary}08` : (isNext && noOngoing) ? "#3b82f608" : "white",
        border: active ? `1px solid ${C.primary}30` : (isNext && noOngoing) ? `1px solid #3b82f630` : `1px solid ${C.border}`,
        borderRadius: 12,
        cursor: "pointer",
        alignItems: "center",
        transition: "all 0.2s ease",
        boxShadow: active ? `0 4px 12px ${C.primary}15` : "0 1px 3px rgba(0,0,0,0.02)"
      }}
    >
      {/* Column 1: Date & Time */}
      <div style={{ display: "flex", flexDirection: "column", borderRight: `1px solid ${C.border}`, paddingRight: "0.75rem", minWidth: 0 }}>
        <span style={{ 
          fontSize: "0.65rem", 
          fontWeight: 800, 
          color: isTodayDate ? "#D97706" : C.muted, 
          textTransform: "uppercase", 
          letterSpacing: "0.5px",
          marginBottom: "4px"
        }}>
          {dateText}
        </span>
        <span style={{ 
          fontSize: "1.1rem", 
          fontWeight: 800, 
          color: active ? C.primary : (isNext && noOngoing) ? "#3b82f6" : C.text,
          letterSpacing: "-0.5px"
        }}>
          {time}
        </span>
      </div>

      {/* Column 2: Details */}
      <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
        <p style={{ 
          fontSize: "0.95rem", 
          fontWeight: 700, 
          color: active ? C.primary : (isNext && noOngoing) ? "#3b82f6" : C.text, 
          margin: 0, 
          whiteSpace: isExpanded ? "normal" : "nowrap", 
          overflow: isExpanded ? "visible" : "hidden", 
          textOverflow: isExpanded ? "clip" : "ellipsis" 
        }}>
          {title}
        </p>
        <p style={isExpanded ? {
          fontSize: "0.75rem", 
          color: C.muted, 
          margin: "4px 0 0", 
          opacity: done ? 0.7 : 1, 
          lineHeight: 1.4, 
        } : {
          fontSize: "0.75rem", 
          color: C.muted, 
          margin: "4px 0 0", 
          opacity: done ? 0.7 : 1, 
          lineHeight: 1.4, 
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden"
        }}>
          {desc || "\u00A0"}
        </p>
      </div>

      {/* Column 3: Status */}
      <div 
        onClick={(e) => {
          if (onToggle) {
            e.stopPropagation();
            onToggle();
          }
        }}
        style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, minWidth: 0, cursor: onToggle ? "pointer" : "default" }}
      >
        {statusLabel && (
          <span style={{
            fontSize: "0.6rem",
            fontWeight: 800,
            padding: "4px 10px",
            borderRadius: 6,
            background: comingSoon ? "#f3f4f6" : (isSolid ? statusColor : `${statusColor}15`),
            color: (isSolid && !comingSoon) ? "white" : (comingSoon ? "#6b7280" : statusColor),
            letterSpacing: "0.5px",
            whiteSpace: "nowrap",
            boxShadow: (isSolid && !comingSoon) ? `0 2px 4px ${statusColor}40` : "none",
            animation: (active || (isNext && noOngoing)) ? "pulse 2s infinite" : "none"
          }}>
            {statusLabel}
          </span>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {done && <CheckCircle2 size={16} color="#22c55e" />}
          {active && <RotateCw size={16} color={C.primary} style={{ animation: "spin 2s linear infinite" }} />}
          
          {isNext && noOngoing ? (
             <button style={{ 
               fontSize: '0.6rem', 
               fontWeight: 800, 
               padding: '6px 12px', 
               borderRadius: 6, 
               background: '#3b82f6', 
               color: 'white', 
               border: 'none', 
               cursor: 'pointer', 
               display: 'flex', 
               alignItems: 'center', 
               gap: 4,
               boxShadow: '0 2px 6px rgba(59, 130, 246, 0.4)'
             }}>
               <PlayCircle size={12} /> START
             </button>
          ) : isNext ? (
            <PlayCircle size={16} color="#3b82f6" />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function AlertItem({ type, title, msg, action }: any) {
  const colors: any = {
    danger: { border: "#ef4444", bg: "#fef2f2", icon: <AlertTriangle size={14} color="#ef4444" /> },
    warning: { border: "#f59e0b", bg: "#fffbeb", icon: <Clock size={14} color="#f59e0b" /> },
    info: { border: "#3b82f6", bg: "#eff6ff", icon: <Info size={14} color="#3b82f6" /> },
  };
  const c = colors[type];
  return (
    <div style={{ borderLeft: `4px solid ${c.border}`, background: c.bg, padding: "0.75rem", borderRadius: "0 8px 8px 0" }}>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
        <div style={{ marginTop: 2 }}>{c.icon}</div>
        <div>
          <p style={{ fontSize: "0.8rem", fontWeight: 700, color: C.text, margin: 0 }}>{title}</p>
          <p style={{ fontSize: "0.7rem", color: C.muted, margin: "4px 0 0", lineHeight: 1.5 }}>{msg}</p>
          {action && (
            <button style={{ marginTop: 8, fontSize: "0.65rem", fontWeight: 700, padding: "4px 12px", borderRadius: 6, background: "#ef4444", color: "white", border: "none", cursor: "pointer" }}>{action}</button>
          )}
        </div>
      </div>
    </div>
  );
}

function QABtn({ icon, label, href }: any) {
  const content = (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "1rem", borderRadius: 12, background: "#f9fafb", border: `1px solid ${C.border}`, cursor: "pointer", transition: "all 0.2s", gap: 6 }}>
      <span style={{ color: C.muted }}>{icon}</span>
      <span style={{ fontSize: "0.7rem", fontWeight: 600, color: C.text }}>{label}</span>
    </div>
  );

  if (href) {
    return (
      <Link href={href} style={{ textDecoration: 'none' }}>
        {content}
      </Link>
    );
  }

  return (
    <button style={{ background: 'none', border: 'none', padding: 0, width: '100%' }}>
      {content}
    </button>
  );
}
