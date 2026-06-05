"use client";

import { useState, useEffect, useMemo } from 'react';
import { db } from '@/utils/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { format, startOfWeek, endOfWeek, subWeeks, eachDayOfInterval, isSameDay } from 'date-fns';

// ─── Helpers ───────────────────────────────────────────────
const monthIdx = (dateStr: string): number => {
  if (!dateStr) return -1;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? -1 : d.getMonth(); // 0=Jan
};

const dayOfWeek = (dateStr: string): number => {
  if (!dateStr) return -1;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? -1 : d.getDay(); // 0=Sun
};

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_LABELS_MON = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const parseAmount = (v: any): number => {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') return parseFloat(v.replace(/[^0-9.\-]/g, '')) || 0;
  return 0;
};

const safeDivide = (a: number, b: number, fallback = 0): number => b === 0 ? fallback : a / b;

// ─── Category mapping from costings ───────────────────────
type BucketID = "Accommodation" | "Transport" | "Activities" | "Fees" | "Others";
const CATEGORY_BUCKETS: Record<string, BucketID> = {
  accom: "Accommodation", hCost: "Accommodation",
  fuel: "Transport", guideAll: "Transport", carHire: "Transport", fuel2: "Transport", carEntry: "Transport",
  parkEnt: "Activities", ziwa: "Activities", permits: "Activities", walks: "Activities", boat: "Activities",
  gifts: "Fees", water: "Fees", emergcy: "Fees", meals: "Fees",
  misc: "Others",
};

// ═══════════════════════════════════════════════════════════
// MAIN HOOK
// ═══════════════════════════════════════════════════════════

export function useDashboardMetrics(timeframe = '12m') {
  const [dbData, setDbData] = useState<any>({
    itineraries: [],
    reservations: [],
    costings: [],
    emails: [],
    fleet: [],
    incidents: [],
    evaluations: [],
    properties: [],
    trackedTrips: [],
    workActivities: [],
    loading: true
  });

  useEffect(() => {
    async function fetchAll() {
      try {
        const results = await Promise.allSettled([
          getDocs(collection(db, "itineraries")),        // 0
          getDocs(collection(db, "reservations")),        // 1
          getDocs(collection(db, "costings")),            // 2
          getDocs(collection(db, "emails")),              // 3
          getDocs(collection(db, "fleet_management")),    // 4
          getDocs(collection(db, "incident_reports")),    // 5
          getDocs(collection(db, "evaluations")),         // 6
          getDocs(collection(db, "properties")),          // 7
          getDocs(collection(db, "tracked_trips")),       // 8
          getDocs(collection(db, "work_activities")),     // 9
        ]);

        const extract = (r: PromiseSettledResult<any>) =>
          r.status === 'fulfilled' ? r.value.docs.map((d: any) => ({ id: d.id, ...d.data() })) : [];

        setDbData({
          itineraries: extract(results[0]),
          reservations: extract(results[1]),
          costings: extract(results[2]),
          emails: extract(results[3]),
          fleet: extract(results[4]),
          incidents: extract(results[5]),
          evaluations: extract(results[6]),
          properties: extract(results[7]),
          trackedTrips: extract(results[8]),
          workActivities: extract(results[9]),
          loading: false
        });
      } catch (err) {
        console.error("Dashboard data fetch failed", err);
        setDbData((prev: any) => ({ ...prev, loading: false }));
      }
    }
    fetchAll();
  }, []);

  const metrics = useMemo(() => {
    if (dbData.loading) return { loading: true };

    const now = new Date();
    
    let cutoff = new Date();
    if (timeframe === '12m') cutoff.setMonth(now.getMonth() - 12);
    else if (timeframe === '6m') cutoff.setMonth(now.getMonth() - 6);
    else if (timeframe === '3m') cutoff.setMonth(now.getMonth() - 3);
    else if (timeframe === '1m') cutoff.setMonth(now.getMonth() - 1);
    else if (timeframe === '1w') cutoff.setDate(now.getDate() - 7);
    else cutoff.setFullYear(2000);

    const filterByDate = (arr: any[], dateFields: string[]) => {
      return arr.filter(item => {
        let d: Date | null = null;
        for (const field of dateFields) {
          if (item[field]) {
            d = new Date(item[field]);
            break;
          }
        }
        if (!d || isNaN(d.getTime())) return true;
        return d >= cutoff;
      });
    };

    const data = {
      ...dbData,
      itineraries: filterByDate(dbData.itineraries, ['createdAt', 'date', 'savedAt']),
      reservations: filterByDate(dbData.reservations, ['createdAt', 'startDate']),
      costings: filterByDate(dbData.costings, ['createdAt', 'date']),
      emails: filterByDate(dbData.emails, ['createdAt']),
      incidents: filterByDate(dbData.incidents, ['createdAt', 'date']),
      evaluations: filterByDate(dbData.evaluations, ['createdAt', 'date']),
      trackedTrips: filterByDate(dbData.trackedTrips, ['createdAt', 'date', 'startDate']),
      workActivities: filterByDate(dbData.workActivities, ['date']),
    };

    const currentMonth = now.getMonth();
    const recentMonths = 6; // Show last 6 months

    // ═══════════════════════════════════════════════
    // 01. ITINERARY ANALYSIS
    // ═══════════════════════════════════════════════

    // --- Conversion Trend (monthly generated vs booked) ---
    const monthNamesShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const conversionTrend = Array.from({ length: recentMonths }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (recentMonths - 1 - i), 1);
      return { m: monthNamesShort[d.getMonth()], y: d.getFullYear(), gen: 0, bkd: 0 };
    });

    data.itineraries.forEach((it: any) => {
      const dateStr = it.createdAt || it.date || it.savedAt || '';
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return;
      
      const bucket = conversionTrend.find(t => t.m === monthNamesShort[d.getMonth()] && t.y === d.getFullYear());
      if (bucket) {
        bucket.gen++;
        if (it.status === 'booked' || it.fullData?.status === 'Accepted (Booked)') {
          bucket.bkd++;
        }
      }
    });

    // --- Conversion Rate KPI ---
    const totalItins = data.itineraries.length;
    const totalBooked = data.itineraries.filter((it: any) => it.status === 'booked' || it.fullData?.status === 'Accepted (Booked)').length;
    const conversionRate = safeDivide(totalBooked * 100, totalItins, 0);

    // --- Revision Churn ---
    const revisionCountMap: Record<string, number> = { "1x": 0, "2x": 0, "3x": 0, "4x+": 0 };
    data.itineraries.forEach((it: any) => {
      const rev = it.revisionCount || 0;
      if (rev <= 1) revisionCountMap["1x"]++;
      else if (rev === 2) revisionCountMap["2x"]++;
      else if (rev === 3) revisionCountMap["3x"]++;
      else revisionCountMap["4x+"]++;
    });
    const revisionChurn = Object.entries(revisionCountMap).map(([name, value]) => ({ name, value }));

    // --- Trip Duration Spread ---
    const durationMap: Record<string, number> = { "1-3d": 0, "4-7d": 0, "8-12d": 0, "13-20d": 0, "21d+": 0 };
    data.itineraries.forEach((it: any) => {
      const d = it.days || it.rawDays?.length || it.fullData?.days?.length || 0;
      if (d <= 0) return;
      if (d <= 3) durationMap["1-3d"]++;
      else if (d <= 7) durationMap["4-7d"]++;
      else if (d <= 12) durationMap["8-12d"]++;
      else if (d <= 20) durationMap["13-20d"]++;
      else durationMap["21d+"]++;
    });
    const tripDuration = Object.entries(durationMap).map(([d, n]) => ({ d, n }));

    // --- Avg Delivery Time ---
    let totalDeliveryMs = 0;
    let deliveryCount = 0;
    data.itineraries.forEach((it: any) => {
      if (it.createdAt && it.deliveredAt) {
        const diff = new Date(it.deliveredAt).getTime() - new Date(it.createdAt).getTime();
        if (diff > 0 && diff < 86400000 * 30) { // less than 30 days
          totalDeliveryMs += diff;
          deliveryCount++;
        }
      }
    });
    const avgDeliveryHours = deliveryCount > 0 ? (totalDeliveryMs / deliveryCount / 3600000) : 0;

    // --- Abandonment Rate ---
    const abandonedCount = data.itineraries.filter((it: any) => it.status === 'abandoned' || it.fullData?.status === 'Rejected' || it.fullData?.status === 'Abandoned').length;
    const abandonmentRate = safeDivide(abandonedCount * 100, totalItins, 0);

    // --- Markup Yield ---
    let totalMarkup = 0;
    let markupCount = 0;
    data.itineraries.forEach((it: any) => {
      if (it.price && it.fullData?.totalPrice) {
        const p = parseAmount(it.price);
        const c = parseAmount(it.fullData.totalPrice);
        if (c > 0) {
           totalMarkup += ((p - c) / c) * 100;
           markupCount++;
        }
      }
    });
    const avgMarkupYield = safeDivide(totalMarkup, markupCount, 0);

    // --- Top Destinations ---
    const destCounts: Record<string, number> = {};
    data.itineraries.forEach((it: any) => {
        const loc = it.location || it.fullData?.days?.[0]?.destination || 'Other';
        destCounts[loc] = (destCounts[loc] || 0) + 1;
    });
    const topDestinations = Object.entries(destCounts)
        .map(([name, trips]) => ({ name, trips }))
        .sort((a, b) => b.trips - a.trips)
        .slice(0, 5);

    // --- Feature Embed Utilization ---
    const featureMap: Record<string, number> = {
      "Custom Maps": 0, "Camp Videos": 0, "360 Photos": 0, "Route Overlays": 0, "Pricing Cards": 0,
    };
    data.itineraries.forEach((it: any) => {
      const feats = it.embeddedFeatures || [];
      feats.forEach((f: string) => {
        if (f === 'maps') featureMap["Custom Maps"]++;
        if (f === 'videos') featureMap["Camp Videos"]++;
        if (f === '360photos') featureMap["360 Photos"]++;
        if (f === 'routeOverlays') featureMap["Route Overlays"]++;
        if (f === 'pricingCards') featureMap["Pricing Cards"]++;
      });
    });
    const featureEmbed = Object.entries(featureMap).map(([feat, count]) => ({
      feat,
      pct: totalItins > 0 ? Math.round((count / totalItins) * 100) : 0,
    }));

    // ═══════════════════════════════════════════════
    // 02. COMMUNICATION & CRM
    // ═══════════════════════════════════════════════

    // --- Inbox Volume by Day ---
    const inboxTrend = DAY_LABELS_MON.map(d => ({ d, inn: 0, out: 0 }));
    data.emails.forEach((e: any) => {
      const dateStr = e.createdAt || '';
      const d = new Date(dateStr);
      const dow = isNaN(d.getTime()) ? -1 : d.getDay();
      if (dow < 0) return;
      const dayLabel = DAY_LABELS[dow];
      const idx = inboxTrend.findIndex(t => t.d === dayLabel);
      if (idx >= 0) {
        if (e.direction === 'Incoming') inboxTrend[idx].inn++;
        else inboxTrend[idx].out++;
      }
    });

    // --- Channel Attribution (from reservations.leadSource) ---
    const channelMap: Record<string, number> = {};
    data.reservations.forEach((r: any) => {
      const src = r.leadSource || 'Other';
      channelMap[src] = (channelMap[src] || 0) + 1;
    });
    const channelPerf = Object.entries(channelMap)
      .map(([ch, val]) => ({ ch, val }))
      .sort((a, b) => b.val - a.val);

    // --- Sentiment Data (from emails) ---
    const sentimentMap: Record<string, number> = { Positive: 0, Neutral: 0, Urgent: 0 };
    data.emails.forEach((e: any) => {
      const s = e.sentiment || 'Neutral';
      if (sentimentMap[s] !== undefined) sentimentMap[s]++;
    });
    const sentimentData = Object.entries(sentimentMap).map(([name, value]) => ({
      name,
      value,
      fill: name === 'Urgent' ? '#e11d48' : name === 'Positive' ? '#10b981' : '#64748b'
    }));

    // --- Avg First Response (Customer Response Speed) ---
    const respTimes = data.emails.filter((e: any) => e.firstResponseTime != null).map((e: any) => e.firstResponseTime);
    const avgFirstResponse = respTimes.length > 0 ? Math.round(respTimes.reduce((a: number, b: number) => a + b, 0) / respTimes.length) : 0;

    // --- Daily Inbox Clearance (non-Pending Rate) ---
    const nonPendingEmails = data.emails.filter((e: any) => e.status !== 'Pending').length;
    const inboxZeroRate = data.emails.length > 0 ? Math.round((nonPendingEmails / data.emails.length) * 100) : 0;

    // --- Urgent Client Alerts ---
    const urgentFlags = data.emails.filter((e: any) => e.sentiment === 'Urgent').length;

    // --- Itinerary Link Rate ---
    const linkedEmails = data.emails.filter((e: any) => e.itineraryId != null).length;
    const itineraryLinkRate = data.emails.length > 0 ? Math.round((linkedEmails / data.emails.length) * 100) : 0;

    // --- Inquiry Funnel (Lead-to-Booking Pipeline) ---
    const funnelStages: Record<string, number> = { "New Leads": 0, "Responded": 0, "Negotiating": 0, "Reserved": 0 };
    data.emails.forEach((e: any) => {
        if (e.direction === 'Incoming' && e.status === 'Pending') funnelStages["New Leads"]++;
        if (e.status === 'Responded') funnelStages["Responded"]++;
        if (e.itineraryId && e.status !== 'Reserved') funnelStages["Negotiating"]++;
        if (e.status === 'Reserved') funnelStages["Reserved"]++;
    });
    const funnelData = Object.entries(funnelStages).map(([name, value]) => ({ name, value }));

    // ═══════════════════════════════════════════════
    // 03. FINANCIAL COSTINGS & MARGINS
    // ═══════════════════════════════════════════════

    // --- Total Revenue (from reservations amounts) ---
    let cashCollected = 0;
    let outstanding = 0;
    let totalRevenue = 0;
    data.reservations.forEach((r: any) => {
      const amt = parseAmount(r.amount);
      totalRevenue += amt;
      if (r.paymentStatus === 'Paid All') cashCollected += amt;
      else if (r.paymentStatus === 'Paid Half') { cashCollected += amt / 2; outstanding += amt / 2; }
      else outstanding += amt;
    });

    // --- Projected vs Final Revenue (dynamically computed from costings) ---
    const revenueComparison: { name: string; proj: number; final: number }[] = [];
    let totalProj = 0, totalFinal = 0;
    // Build monthly buckets from costings
    const revMonthMap: Record<string, { proj: number; final: number }> = {};
    data.costings.forEach((c: any) => {
        const rows = c.rows || [];
        const params = c.params || {};
        let netCost = 0, actualCost = 0;
        rows.forEach((r: any) => {
            r.items.forEach((i: any) => {
                netCost += (i.unitCost * i.qty);
                actualCost += (i.actualCost != null ? i.actualCost : (i.unitCost * i.qty));
            });
        });
        const markup = params.markupPercent || 0;
        const projVal = netCost * (1 + markup/100);
        const finalVal = actualCost * (1 + markup/100);
        totalProj += projVal;
        totalFinal += finalVal;

        const dateStr = c.createdAt || c.date || '';
        const d = new Date(dateStr);
        const mKey = !isNaN(d.getTime()) ? MONTH_LABELS[d.getMonth()] : 'Other';
        if (!revMonthMap[mKey]) revMonthMap[mKey] = { proj: 0, final: 0 };
        revMonthMap[mKey].proj += projVal;
        revMonthMap[mKey].final += finalVal;
    });
    Object.entries(revMonthMap).forEach(([name, vals]) => {
        revenueComparison.push({ name, proj: Math.round(vals.proj), final: Math.round(vals.final) });
    });

    // --- Expense Distribution (Donut) ---
    const bucketTotals: Record<string, number> = { Accommodation: 0, Transport: 0, Activities: 0, Fees: 0, Others: 0 };
    data.costings.forEach((c: any) => {
      (c.rows || []).forEach((r: any) => {
        r.items.forEach((i: any) => {
          if (['accom', 'hCost'].includes(i.category)) bucketTotals.Accommodation += (i.actualCost || i.unitCost * i.qty);
          else if (['fuel', 'carHire', 'guideAll'].includes(i.category)) bucketTotals.Transport += (i.actualCost || i.unitCost * i.qty);
          else if (['parkEnt', 'ziwa', 'permits', 'boat'].includes(i.category)) bucketTotals.Activities += (i.actualCost || i.unitCost * i.qty);
          else bucketTotals.Others += (i.actualCost || i.unitCost * i.qty);
        });
      });
    });
    const expenseDistribution = Object.entries(bucketTotals).map(([name, value]) => ({ name, value }));

    // --- Funds In vs Funds Out (Cash Flow) ---
    // --- Funds In vs Funds Out (Cash Flow — dynamically computed from reservations) ---
    const cashFlowMonthMap: Record<string, { in: number; out: number }> = {};
    data.reservations.forEach((r: any) => {
      const dateStr = r.createdAt || r.startDate || '';
      const d = new Date(dateStr);
      const mKey = !isNaN(d.getTime()) ? MONTH_LABELS[d.getMonth()] : null;
      if (!mKey) return;
      if (!cashFlowMonthMap[mKey]) cashFlowMonthMap[mKey] = { in: 0, out: 0 };
      const amt = parseAmount(r.amount);
      if (r.paymentStatus === 'Paid All') cashFlowMonthMap[mKey].in += amt;
      else if (r.paymentStatus === 'Paid Half') { cashFlowMonthMap[mKey].in += amt / 2; cashFlowMonthMap[mKey].out += amt / 2; }
      else cashFlowMonthMap[mKey].out += amt;
    });
    const cashFlowData = Object.entries(cashFlowMonthMap).map(([name, vals]) => ({
      name, in: Math.round(vals.in), out: Math.round(vals.out)
    }));

    // --- Currency Loss Over Time ---
    // --- Currency Loss Over Time (dynamically computed from costings) ---
    const fxLossMap: Record<string, number> = {};
    data.costings.forEach((c: any) => {
      const params = c.params || {};
      const rows = c.rows || [];
      let actual = 0;
      rows.forEach((r: any) => {
        r.items.forEach((item: any) => {
          actual += (item.actualCost != null ? item.actualCost : (item.unitCost || 0) * (item.qty || 1));
        });
      });
      const fxLoss = Math.abs(actual * ((params.settlementRate || 3650) - (params.exchangeRate || 3650)));
      const dateStr = c.createdAt || c.date || '';
      const d = new Date(dateStr);
      const mKey = !isNaN(d.getTime()) ? MONTH_LABELS[d.getMonth()] : null;
      if (mKey) {
        fxLossMap[mKey] = (fxLossMap[mKey] || 0) + fxLoss;
      }
    });
    const fxTrend = Object.entries(fxLossMap).map(([name, loss]) => ({ name, loss: Math.round(loss) }));

    // --- Summary KPIs ---
    const totalPayments = data.reservations.filter((r: any) => ['Confirmed', 'Completed', 'Partially Paid'].includes(r.status)).reduce((acc: number, r: any) => acc + parseAmount(r.amount), 0);
    
    let totalVar = 0, varCount = 0;
    let totalFxLoss = 0;
    let totalPaxProfit = 0, paxCount = 0;

    data.costings.forEach((c: any) => {
        const rows = c.rows || [];
        const params = c.params || {};
        let net = 0, actual = 0;
        rows.forEach((r: any) => {
            r.items.forEach((item: any) => {
                const b = (item.unitCost || 0) * (item.qty || 1);
                net += b;
                actual += (item.actualCost != null ? item.actualCost : b);
            });
        });
        if (net > 0) {
            totalVar += ((actual - net) / net);
            varCount++;
        }
        const fxLoss = (actual * ((params.settlementRate || 3650) - (params.exchangeRate || 3650)));
        totalFxLoss += fxLoss;

        const markupVal = actual * ((params.markupPercent || 0) / 100);
        if (params.pax > 0) {
            totalPaxProfit += (markupVal / params.pax);
            paxCount++;
        }
    });

    const marginAccuracy = varCount > 0 ? Math.round((totalVar / varCount) * 100) : 0;
    const currencyImpact = totalFxLoss;
    const perPersonProfit = paxCount > 0 ? Math.round(totalPaxProfit / paxCount) : 0;

    // ═══════════════════════════════════════════════
    // 04. LIVE SAFARI OPERATIONS
    // ═══════════════════════════════════════════════

    // --- Fleet Status ---
    const activeFleet = data.fleet.filter((v: any) => v.status === 'Active').length;
    const serviceFleet = data.fleet.filter((v: any) => v.status === 'Maintenance' || v.status === 'Service').length;
    const standbyFleet = data.fleet.filter((v: any) => v.status === 'Standby' || v.status === 'Incident').length;
    const fleetStatus = [
      { name: "Active", value: activeFleet, fill: "#10b981" },
      { name: "Service", value: serviceFleet, fill: "#f59e0b" },
      { name: "Standby", value: standbyFleet, fill: "#0ea5e9" },
    ];

    // --- Field Guests (from tracked trips or reservations with active dates) ---
    const today = new Date();
    let fieldGuests = 0;
    let deployedVehicles = 0;
    data.trackedTrips.forEach((t: any) => {
      fieldGuests += t.totalPax || 0;
      deployedVehicles++;
    });
    // Also check reservations with current dates
    if (fieldGuests === 0) {
      data.reservations.forEach((r: any) => {
        if (r.startDate && r.endDate && r.status !== 'Cancelled') {
          const start = new Date(r.startDate);
          const end = new Date(r.endDate);
          if (today >= start && today <= end) {
            fieldGuests += r.totalPax || 0;
            deployedVehicles++;
          }
        }
      });
    }

    // --- Incident Trend (last 7 days) ---
    const incidentTrend = DAY_LABELS_MON.map(d => ({ d, inc: 0 }));
    data.incidents.forEach((inc: any) => {
      const dateStr = inc.createdAt || inc.date || '';
      const d = new Date(dateStr);
      const dow = isNaN(d.getTime()) ? -1 : d.getDay();
      if (dow < 0) return;
      const dayLabel = DAY_LABELS[dow];
      const idx = incidentTrend.findIndex(t => t.d === dayLabel);
      if (idx >= 0) incidentTrend[idx].inc++;
    });

    // --- Active Incidents ---
    const activeIncidents = data.incidents.filter((i: any) => i.status !== 'Resolved' && i.status !== 'Closed').length;

    // --- Logistics Performance (from tracked trips per route) ---
    const routeMap: Record<string, { ontime: number; delayed: number; critical: number }> = {};
    data.trackedTrips.forEach((t: any) => {
      const route = t.routeName || t.title || 'Unknown';
      if (!routeMap[route]) routeMap[route] = { ontime: 0, delayed: 0, critical: 0 };
      const delay = t.delayMinutes || 0;
      if (delay === 0) routeMap[route].ontime++;
      else if (delay <= 30) routeMap[route].delayed++;
      else routeMap[route].critical++;
    });
    const logisticsPerf = Object.entries(routeMap).map(([route, stats]) => {
      const total = stats.ontime + stats.delayed + stats.critical;
      return {
        route,
        ontime: Math.round(safeDivide(stats.ontime * 100, total)),
        delayed: Math.round(safeDivide(stats.delayed * 100, total)),
        critical: Math.round(safeDivide(stats.critical * 100, total)),
      };
    });

    // --- Mission Progress (guests & vehicles per day) ---
    const missionProgress = DAY_LABELS_MON.map(d => ({ day: d, guests: 0, vehicles: 0 }));
    data.trackedTrips.forEach((t: any) => {
      const dateStr = t.date || t.createdAt || '';
      const d = new Date(dateStr);
      const dow = isNaN(d.getTime()) ? -1 : d.getDay();
      if (dow < 0) return;
      const dayLabel = DAY_LABELS[dow];
      const idx = missionProgress.findIndex(mp => mp.day === dayLabel);
      if (idx >= 0) {
        missionProgress[idx].guests += t.totalPax || 0;
        missionProgress[idx].vehicles++;
      }
    });

    // --- On-Time Rate ---
    const totalTrips = data.trackedTrips.length;
    const onTimeTrips = data.trackedTrips.filter((t: any) => !t.delayMinutes || t.delayMinutes === 0).length;
    const onTimeRate = totalTrips > 0 ? Math.round((onTimeTrips / totalTrips) * 100) : 0;

    // ═══════════════════════════════════════════════
    // 05. RESERVATIONS & SALES PIPELINE
    // ═══════════════════════════════════════════════

    // --- Pipeline Stages ---
    const stageMap: Record<string, number> = {};
    data.reservations.forEach((r: any) => {
      const stage = r.status || 'Unknown';
      stageMap[stage] = (stageMap[stage] || 0) + 1;
    });
    const pipelineOrder = ['New Inquiry', 'Pending Deposit', 'Partially Paid', 'Confirmed', 'Completed'];
    const pipelineStages = pipelineOrder
      .filter(stage => stageMap[stage])
      .map(stage => ({ stage, value: stageMap[stage] || 0 }));

    // --- Source Attribution ---
    const sourceMap: Record<string, number> = {};
    data.reservations.forEach((r: any) => {
      const src = r.leadSource || 'Other';
      sourceMap[src] = (sourceMap[src] || 0) + 1;
    });
    const totalSources = Object.values(sourceMap).reduce((a, b) => a + b, 0);
    const sourceAttrib = Object.entries(sourceMap)
      .map(([name, count]) => ({ name, value: totalSources > 0 ? Math.round((count / totalSources) * 100) : 0 }))
      .sort((a, b) => b.value - a.value);

    // --- Agent Performance ---
    const agentMap: Record<string, { won: number; total: number }> = {};
    data.reservations.forEach((r: any) => {
      const agent = r.agent || 'Unassigned';
      if (!agentMap[agent]) agentMap[agent] = { won: 0, total: 0 };
      agentMap[agent].total++;
      if (['Confirmed', 'Completed'].includes(r.status)) agentMap[agent].won++;
    });
    const agentPerf = Object.entries(agentMap)
      .map(([agent, stats]) => ({
        agent: agent.length > 10 ? agent.substring(0, 10) : agent,
        won: stats.won,
        rate: Math.round(safeDivide(stats.won * 100, stats.total)),
      }))
      .sort((a, b) => b.rate - a.rate)
      .slice(0, 4);

    // --- Pipeline Value ---
    const pipelineValue = data.reservations
      .filter((r: any) => r.status !== 'Cancelled')
      .reduce((sum: number, r: any) => sum + parseAmount(r.amount) * (r.probability || 50) / 100, 0);

    // --- Avg Booking Lead Time ---
    let totalLeadDays = 0;
    let leadCount = 0;
    data.reservations.forEach((r: any) => {
      if (r.startDate && r.createdAt) {
        const diffDays = (new Date(r.startDate).getTime() - new Date(r.createdAt).getTime()) / 86400000;
        if (diffDays > 0 && diffDays < 730) {
          totalLeadDays += diffDays;
          leadCount++;
        }
      }
    });
    const avgBookingLead = leadCount > 0 ? Math.round(totalLeadDays / leadCount) : 0;

    // --- Avg Party Size ---
    const avgPartySize = data.reservations.length > 0
      ? (data.reservations.reduce((sum: number, r: any) => sum + (r.totalPax || 0), 0) / data.reservations.length).toFixed(1)
      : '0';

    // --- Conversion Probability (avg) ---
    const avgProbability = data.reservations.length > 0
      ? Math.round(data.reservations.reduce((sum: number, r: any) => sum + (r.probability || 50), 0) / data.reservations.length)
      : 0;

    // --- Repeat Customer Index ---
    const guestCounts: Record<string, number> = {};
    data.reservations.forEach((r: any) => {
      const email = r.guestEmail || r.email || '';
      if (email) guestCounts[email] = (guestCounts[email] || 0) + 1;
    });
    const uniqueGuests = Object.keys(guestCounts).length;
    const repeatGuests = Object.values(guestCounts).filter(count => count > 1).length;
    const repeatIndex = uniqueGuests > 0 ? Math.round((repeatGuests / uniqueGuests) * 100) : 0;

    // --- Payment Fail Rate ---
    const failedPayments = data.reservations.filter((r: any) => 
      r.status === 'Payment Failed' || r.paymentStatus === 'Failed' || r.paymentStatus === 'Declined'
    ).length;
    const paymentFailRate = data.reservations.length > 0 
      ? (failedPayments / data.reservations.length * 100).toFixed(1) 
      : '0.0';

    // ═══════════════════════════════════════════════
    // 06. EVALUATIONS & SATISFACTION (CSAT)
    // ═══════════════════════════════════════════════

    const evals = data.evaluations;

    // --- NPS Score ---
    const npsScores = evals.filter((e: any) => e.npsScore != null).map((e: any) => e.npsScore);
    let npsScore = 0;
    if (npsScores.length > 0) {
      const promoters = npsScores.filter((s: number) => s >= 9).length;
      const detractors = npsScores.filter((s: number) => s <= 6).length;
      npsScore = Math.round(((promoters - detractors) / npsScores.length) * 100);
    } else if (evals.length > 0) {
      // Derive from guideRating: 5=promoter, 3-4=passive, 1-2=detractor
      const promoters = evals.filter((e: any) => e.guideRating >= 5).length;
      const detractors = evals.filter((e: any) => e.guideRating <= 2).length;
      npsScore = Math.round(((promoters - detractors) / evals.length) * 100);
    }

    // --- 5-Star Ratio ---
    const fiveStarCount = evals.filter((e: any) => e.guideRating >= 5).length;
    const fiveStarRatio = evals.length > 0 ? Math.round((fiveStarCount / evals.length) * 100) : 0;

    // --- Avg Guide Rating ---
    const avgGuideRating = evals.length > 0
      ? (evals.reduce((sum: number, e: any) => sum + (e.guideRating || 0), 0) / evals.length).toFixed(1)
      : '0';

    // --- Satisfaction Distribution ---
    const satMap = { Excellent: 0, Good: 0, Average: 0, Poor: 0 };
    evals.forEach((e: any) => {
      const r = e.guideRating || 0;
      if (r >= 5) satMap.Excellent++;
      else if (r >= 4) satMap.Good++;
      else if (r >= 3) satMap.Average++;
      else satMap.Poor++;
    });
    const satisfactionDist = [
      { name: "Excellent", value: evals.length > 0 ? Math.round((satMap.Excellent / evals.length) * 100) : 0, fill: "#10b981" },
      { name: "Good", value: evals.length > 0 ? Math.round((satMap.Good / evals.length) * 100) : 0, fill: "#0ea5e9" },
      { name: "Average", value: evals.length > 0 ? Math.round((satMap.Average / evals.length) * 100) : 0, fill: "#f59e0b" },
      { name: "Poor", value: evals.length > 0 ? Math.round((satMap.Poor / evals.length) * 100) : 0, fill: "#e11d48" },
    ];

    // --- NPS Monthly Trend ---
    const npsMonthly = Array.from({ length: recentMonths }, (_, i) => {
      const mIdx = (currentMonth - recentMonths + 1 + i + 12) % 12;
      return { m: MONTH_LABELS[mIdx], nps: 0, count: 0 };
    });
    evals.forEach((e: any) => {
      const dateStr = e.createdAt || e.date || '';
      const mIdx = monthIdx(dateStr);
      if (mIdx < 0) return;
      const idx = npsMonthly.findIndex(t => t.m === MONTH_LABELS[mIdx]);
      if (idx >= 0) {
        const score = e.npsScore != null ? e.npsScore : (e.guideRating || 0) * 2;
        npsMonthly[idx].nps += score;
        npsMonthly[idx].count++;
      }
    });
    npsMonthly.forEach((m: any) => { m.nps = m.count > 0 ? Math.round(m.nps / m.count * 10) : 0; });

    // --- Negative Keywords (simple word frequency from feedback) ---
    const wordFreq: Record<string, number> = {};
    const negativeWords = ['wifi', 'dust', 'food', 'bed', 'noise', 'transfer', 'dirty', 'cold', 'hot', 'late', 'broken', 'slow', 'rude', 'overpriced', 'bug', 'mosquito', 'road'];
    evals.forEach((e: any) => {
      if (!e.feedback || e.guideRating > 3) return;
      const words = e.feedback.toLowerCase().split(/\s+/);
      words.forEach((w: string) => {
        const clean = w.replace(/[^a-z]/g, '');
        if (negativeWords.includes(clean)) {
          wordFreq[clean] = (wordFreq[clean] || 0) + 1;
        }
      });
    });
    const negKeywords = Object.entries(wordFreq)
      .map(([kw, freq]) => ({ kw: kw.charAt(0).toUpperCase() + kw.slice(1), freq }))
      .sort((a, b) => b.freq - a.freq)
      .slice(0, 6);

    // --- Review Sentiment Weekly ---
    const reviewSentiment = [
      { w: "W1", pos: 0, neg: 0 }, { w: "W2", pos: 0, neg: 0 },
      { w: "W3", pos: 0, neg: 0 }, { w: "W4", pos: 0, neg: 0 },
    ];
    evals.forEach((e: any, i: number) => {
      const weekIdx = i % 4;
      if ((e.guideRating || 0) >= 4) reviewSentiment[weekIdx].pos++;
      else reviewSentiment[weekIdx].neg++;
    });

    // ═══════════════════════════════════════════════
    // 07. VENDOR MANAGEMENT (ACCOMMODATION)
    // ═══════════════════════════════════════════════

    // --- Top Properties by Booking Count ---
    const propBookings: Record<string, number> = {};
    data.reservations.forEach((r: any) => {
      const lodge = r.lodge || '';
      if (lodge) propBookings[lodge] = (propBookings[lodge] || 0) + 1;
    });
    const topProperties = Object.entries(propBookings)
      .map(([prop, bkd]) => ({ prop, bkd }))
      .sort((a, b) => b.bkd - a.bkd)
      .slice(0, 5);

    // --- Market Share by Property Type ---
    const typeMap: Record<string, number> = {};
    data.properties.forEach((p: any) => {
      const type = p.propertyType || (p.price > 600 ? 'Luxury' : p.price > 350 ? 'Mid-Range' : 'Budget');
      typeMap[type] = (typeMap[type] || 0) + 1;
    });
    const totalProps = Object.values(typeMap).reduce((a, b) => a + b, 0);
    const marketShare = Object.entries(typeMap).map(([name, count], i) => ({
      name,
      value: totalProps > 0 ? Math.round((count / totalProps) * 100) : 0,
      fill: ['#4f46e5', '#7c3aed', '#0ea5e9'][i % 3],
    }));

    // --- Supplier Radar (from accommodation ratings in evaluations) ---
    const supplierScores: Record<string, number[]> = {};
    evals.forEach((e: any) => {
      if (e.accommodationRatings) {
        e.accommodationRatings.forEach((ar: any) => {
          const name = ar.lodgeName || 'Unknown';
          if (!supplierScores[name]) supplierScores[name] = [];
          supplierScores[name].push(...(ar.ratings || [ar.average || 0]));
        });
      }
    });
    // Build radar comparing top 2 suppliers or Premium vs Budget
    const supplierRadar = [
      { axis: "Reliability", A: 0, B: 0 },
      { axis: "Pricing", A: 0, B: 0 },
      { axis: "Comms", A: 0, B: 0 },
      { axis: "Quality", A: 0, B: 0 },
      { axis: "Compliance", A: 0, B: 0 },
    ];
    // Derive from properties if explicit scores exist
    data.properties.forEach((p: any, i: number) => {
      if (i < 2) {
        const target = i === 0 ? 'A' : 'B';
        supplierRadar[0][target] = p.reliabilityScore || Math.round((p.rating || 4) * 20);
        supplierRadar[1][target] = p.pricingScore || Math.round(80 - (p.price || 400) / 15);
        supplierRadar[2][target] = p.communicationScore || Math.round((p.rating || 4) * 18);
        supplierRadar[3][target] = p.qualityScore || Math.round((p.rating || 4) * 20);
        supplierRadar[4][target] = p.complianceScore || Math.round((p.rating || 4) * 17);
      }
    });

    // --- Rejection Rate ---
    const cancelledRes = data.reservations.filter((r: any) => r.status === 'Cancelled').length;
    const rejectionRatePct = data.reservations.length > 0
      ? (cancelledRes / data.reservations.length * 100).toFixed(1)
      : '0';

    // --- Liability Exposure ---
    const liabilityExposure = data.reservations
      .filter((r: any) => r.paymentStatus === 'Refund Pending' || r.status === 'Refund Pending')
      .reduce((sum: number, r: any) => sum + parseAmount(r.amount), 0);

    // ═══════════════════════════════════════════════
    // 08. INTERNAL WORKBOARD MECHANICS
    // ═══════════════════════════════════════════════

    const todayStr = format(new Date(), "yyyy-MM-dd");
    let totalTasksCompleted = 0;
    let totalTasksPending = 0;
    let totalTasksInProgress = 0;
    let totalOverdue = 0;
    let totalSeconds = 0;
    const agentHours: Record<string, { online: number; away: number }> = {};
    const activeAgents = new Set();

    data.workActivities.forEach((wa: any) => {
      const acts = wa.activities || [];
      const userName = wa.userName || 'Unknown';
      const isPast = wa.date < todayStr;
      if (wa.uid) activeAgents.add(wa.uid);
      if (!agentHours[userName]) agentHours[userName] = { online: 0, away: 0 };

      acts.forEach((a: any) => {
        if (a.status === 'completed') totalTasksCompleted++;
        else {
          if (a.seconds > 0) totalTasksInProgress++;
          else totalTasksPending++;
          if (isPast) totalOverdue++;
        }
        totalSeconds += a.seconds || 0;
        agentHours[userName].online += (a.seconds || 0) / 3600;
      });
    });

    const systemUtilization = activeAgents.size > 0 
      ? Math.min(100, Math.round((totalSeconds / (activeAgents.size * 8 * 3600)) * 100))
      : 0;

    const taskDist = [
      { name: "Completed", value: totalTasksCompleted, fill: "#10b981" },
      { name: "In Progress", value: totalTasksInProgress, fill: "#0ea5e9" },
      { name: "Pending", value: totalTasksPending, fill: "#f59e0b" },
    ];

    // --- Throughput by day ---
    const throughputWeekly = DAY_LABELS_MON.map(d => ({ d, tasks: 0 }));
    data.workActivities.forEach((wa: any) => {
      const dateStr = wa.date || '';
      const d = new Date(dateStr);
      const dow = isNaN(d.getTime()) ? -1 : d.getDay();
      if (dow < 0) return;
      const dayLabel = DAY_LABELS[dow];
      const idx = throughputWeekly.findIndex(t => t.d === dayLabel);
      if (idx >= 0) {
        const completed = (wa.activities || []).filter((a: any) => a.status === 'completed').length;
        throughputWeekly[idx].tasks += completed;
      }
    });

    // --- Team Collaboration ---
    const teamCollab = Object.entries(agentHours)
      .map(([agent, hours]) => ({
        agent: agent.length > 10 ? agent.substring(0, 10) : agent,
        online: parseFloat(hours.online.toFixed(1)),
        away: parseFloat(Math.max(0, 8 - hours.online).toFixed(1)),
      }))
      .slice(0, 4);

    // ═══════════════════════════════════════════════
    // ADDITIONAL COMPUTED METRICS
    // ═══════════════════════════════════════════════

    // --- Period helper: split data by current month vs last month ---
    const curMonthItins = data.itineraries.filter((it: any) => {
      const d = new Date(it.createdAt || it.date || it.savedAt || '');
      return !isNaN(d.getTime()) && d.getMonth() === currentMonth && d.getFullYear() === now.getFullYear();
    });
    const prevMonthItins = data.itineraries.filter((it: any) => {
      const d = new Date(it.createdAt || it.date || it.savedAt || '');
      const pm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return !isNaN(d.getTime()) && d.getMonth() === pm.getMonth() && d.getFullYear() === pm.getFullYear();
    });
    const curMonthRes = data.reservations.filter((r: any) => {
      const d = new Date(r.createdAt || r.startDate || '');
      return !isNaN(d.getTime()) && d.getMonth() === currentMonth && d.getFullYear() === now.getFullYear();
    });
    const prevMonthRes = data.reservations.filter((r: any) => {
      const d = new Date(r.createdAt || r.startDate || '');
      const pm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return !isNaN(d.getTime()) && d.getMonth() === pm.getMonth() && d.getFullYear() === pm.getFullYear();
    });

    // --- Delta helper ---
    const computeDelta = (cur: number, prev: number): number => {
      if (prev === 0) return cur > 0 ? 100 : 0;
      return parseFloat(((cur - prev) / prev * 100).toFixed(1));
    };

    // --- 01 Deltas ---
    const prevBooked = prevMonthItins.filter((it: any) => it.status === 'booked' || it.fullData?.status === 'Accepted (Booked)').length;
    const prevConvRate = prevMonthItins.length > 0 ? (prevBooked / prevMonthItins.length) * 100 : 0;
    const prevAbandoned = prevMonthItins.filter((it: any) => it.status === 'abandoned' || it.fullData?.status === 'Rejected' || it.fullData?.status === 'Abandoned').length;
    const prevAbandonRate = prevMonthItins.length > 0 ? (prevAbandoned / prevMonthItins.length) * 100 : 0;
    const itinDeltas = {
      convRate: computeDelta(conversionRate, prevConvRate),
      abandon: computeDelta(abandonmentRate, prevAbandonRate),
      delivery: 0, // Not enough prev-period data to compute
      markup: 0,
    };

    // --- 02 Deltas ---
    const curMonthEmails = data.emails.filter((e: any) => {
      const d = new Date(e.createdAt || '');
      return !isNaN(d.getTime()) && d.getMonth() === currentMonth;
    });
    const prevMonthEmails = data.emails.filter((e: any) => {
      const d = new Date(e.createdAt || '');
      const pm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return !isNaN(d.getTime()) && d.getMonth() === pm.getMonth();
    });
    const prevRespTimes = prevMonthEmails.filter((e: any) => e.firstResponseTime != null).map((e: any) => e.firstResponseTime);
    const prevAvgResp = prevRespTimes.length > 0 ? Math.round(prevRespTimes.reduce((a: number, b: number) => a + b, 0) / prevRespTimes.length) : 0;
    const prevNonPending = prevMonthEmails.filter((e: any) => e.status !== 'Pending').length;
    const prevClearance = prevMonthEmails.length > 0 ? Math.round((prevNonPending / prevMonthEmails.length) * 100) : 0;
    const prevLinked = prevMonthEmails.filter((e: any) => e.itineraryId != null).length;
    const prevLinkRate = prevMonthEmails.length > 0 ? Math.round((prevLinked / prevMonthEmails.length) * 100) : 0;
    const prevUrgent = prevMonthEmails.filter((e: any) => e.sentiment === 'Urgent').length;
    const commDeltas = {
      response: computeDelta(avgFirstResponse, prevAvgResp),
      clearance: computeDelta(inboxZeroRate, prevClearance),
      link: computeDelta(itineraryLinkRate, prevLinkRate),
      urgent: computeDelta(urgentFlags, prevUrgent),
    };

    // --- Domain Health proxy metrics ---
    const totalSent = data.emails.filter((e: any) => e.direction === 'Outgoing').length;
    const bouncedEmails = data.emails.filter((e: any) => e.status === 'Bounced' || e.status === 'Failed').length;
    const spamFlagged = data.emails.filter((e: any) => e.status === 'Spam' || e.isSpam === true).length;
    const templatedEmails = data.emails.filter((e: any) => e.templateId || e.isTemplate).length;
    const openedEmails = data.emails.filter((e: any) => e.opened === true || e.status === 'Opened' || e.status === 'Read').length;
    const domainHealth = {
      spamRate: totalSent > 0 ? (spamFlagged / totalSent * 100).toFixed(1) : '0.0',
      bounceRate: totalSent > 0 ? (bouncedEmails / totalSent * 100).toFixed(1) : '0.0',
      templateUsage: data.emails.length > 0 ? Math.round((templatedEmails / data.emails.length) * 100) : 0,
      openRate: totalSent > 0 ? Math.round((openedEmails / totalSent) * 100) : 0,
      spamOk: totalSent === 0 || (spamFlagged / totalSent) < 0.05,
      bounceOk: totalSent === 0 || (bouncedEmails / totalSent) < 0.05,
      templateOk: data.emails.length === 0 || (templatedEmails / data.emails.length) > 0.5,
      openOk: totalSent === 0 || (openedEmails / totalSent) > 0.3,
    };

    // --- 03 Deltas ---
    const prevPayments = prevMonthRes.filter((r: any) => ['Confirmed', 'Completed', 'Partially Paid'].includes(r.status)).reduce((acc: number, r: any) => acc + parseAmount(r.amount), 0);
    const finDeltas = {
      payments: computeDelta(totalPayments, prevPayments),
      margin: 0,
      fx: 0,
      pax: 0,
    };

    // --- 04 Deltas and sub-texts ---
    const opsDelayedPct = logisticsPerf.length > 0 ? Math.round(logisticsPerf.reduce((s: number, l: any) => s + l.delayed, 0) / logisticsPerf.length) : 0;
    const opsCriticalPct = logisticsPerf.length > 0 ? Math.round(logisticsPerf.reduce((s: number, l: any) => s + l.critical, 0) / logisticsPerf.length) : 0;
    const opsLogisticsSubText = `Delayed ${opsDelayedPct}% · Critical ${opsCriticalPct}%`;
    const fleetServiceCount = serviceFleet;
    const fleetStandbyCount = standbyFleet;
    const fleetSubText = `${fleetServiceCount} service · ${fleetStandbyCount} standby`;
    const criticalIncidents = data.incidents.filter((i: any) => i.severity === 'Critical' || i.priority === 'Critical').length;
    const warningIncidents = data.incidents.filter((i: any) => i.severity === 'Warning' || i.priority === 'Medium' || i.severity === 'Medium').length;
    const incidentSubText = `${criticalIncidents} critical · ${warningIncidents} warning`;
    const opsDeltas = {
      guests: 0,
      ontime: 0,
      fleet: 0,
      emergency: 0,
    };

    // --- 05 Deltas and Payment Velocity ---
    const prevPipelineVal = prevMonthRes
      .filter((r: any) => r.status !== 'Cancelled')
      .reduce((sum: number, r: any) => sum + parseAmount(r.amount) * (r.probability || 50) / 100, 0);
    const prevAvgParty = prevMonthRes.length > 0
      ? prevMonthRes.reduce((sum: number, r: any) => sum + (r.totalPax || 0), 0) / prevMonthRes.length
      : 0;
    const prevRepeatGuests_map: Record<string, number> = {};
    prevMonthRes.forEach((r: any) => {
      const email = r.guestEmail || r.email || '';
      if (email) prevRepeatGuests_map[email] = (prevRepeatGuests_map[email] || 0) + 1;
    });
    const prevUniqueGuests = Object.keys(prevRepeatGuests_map).length;
    const prevRepeatGuests = Object.values(prevRepeatGuests_map).filter(c => c > 1).length;
    const prevRepeatIdx = prevUniqueGuests > 0 ? Math.round((prevRepeatGuests / prevUniqueGuests) * 100) : 0;
    const resDeltas = {
      pipeline: computeDelta(pipelineValue, prevPipelineVal),
      lead: 0,
      repeat: computeDelta(repeatIndex, prevRepeatIdx),
      payFail: 0,
    };

    // Payment Velocity: compute DSO per weekday from reservations with createdAt and paid status
    const paymentVelocity = DAY_LABELS_MON.map(d => ({ d, dso: 0, count: 0 }));
    data.reservations.forEach((r: any) => {
      if (r.paymentStatus === 'Paid All' && r.createdAt) {
        const created = new Date(r.createdAt);
        // Find status history for payment date
        const paidEntry = (r.statusHistory || []).find((h: any) => h.status === 'Confirmed' || h.status === 'Completed');
        const paidDate = paidEntry ? new Date(paidEntry.timestamp) : created;
        const dsoDays = Math.max(0, (paidDate.getTime() - created.getTime()) / 86400000);
        const dow = created.getDay();
        if (dow >= 0 && dow <= 6) {
          const dayLabel = DAY_LABELS[dow];
          const idx = paymentVelocity.findIndex(t => t.d === dayLabel);
          if (idx >= 0) {
            paymentVelocity[idx].dso += dsoDays;
            paymentVelocity[idx].count++;
          }
        }
      }
    });
    const paymentVelocityFinal = paymentVelocity.map(v => ({
      d: v.d,
      dso: v.count > 0 ? parseFloat((v.dso / v.count).toFixed(1)) : 0,
    }));

    // --- 06 Deltas and Avg Resolution ---
    const prevMonthEvals = evals.filter((e: any) => {
      const d = new Date(e.createdAt || e.date || '');
      const pm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return !isNaN(d.getTime()) && d.getMonth() === pm.getMonth();
    });
    const prevFiveStar = prevMonthEvals.filter((e: any) => e.guideRating >= 5).length;
    const prevFiveStarRatio = prevMonthEvals.length > 0 ? Math.round((prevFiveStar / prevMonthEvals.length) * 100) : 0;
    const csatDeltas = {
      nps: 0,
      fiveStar: computeDelta(fiveStarRatio, prevFiveStarRatio),
      survey: 0,
    };

    // Avg Resolution time from evaluations with resolvedAt or feedback turnaround
    let totalResolutionHours = 0;
    let resolutionCount = 0;
    evals.forEach((e: any) => {
      if (e.resolvedAt && e.createdAt) {
        const diff = new Date(e.resolvedAt).getTime() - new Date(e.createdAt).getTime();
        if (diff > 0 && diff < 86400000 * 30) {
          totalResolutionHours += diff / 3600000;
          resolutionCount++;
        }
      }
    });
    const avgResolution = resolutionCount > 0 ? Math.round(totalResolutionHours / resolutionCount) : 0;

    // --- 07 Deltas and Rejection Trend ---
    const prevCancelled = prevMonthRes.filter((r: any) => r.status === 'Cancelled').length;
    const prevRejRate = prevMonthRes.length > 0 ? (prevCancelled / prevMonthRes.length * 100) : 0;
    const vendorDeltas = {
      rejection: computeDelta(parseFloat(rejectionRatePct), prevRejRate),
      liability: 0,
      topBookings: 0,
    };

    // Rejection Rate Trend: compute monthly
    const rejectionTrendMap: Record<string, { cancelled: number; total: number }> = {};
    data.reservations.forEach((r: any) => {
      const dateStr = r.createdAt || r.startDate || '';
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return;
      const mKey = MONTH_LABELS[d.getMonth()];
      if (!rejectionTrendMap[mKey]) rejectionTrendMap[mKey] = { cancelled: 0, total: 0 };
      rejectionTrendMap[mKey].total++;
      if (r.status === 'Cancelled') rejectionTrendMap[mKey].cancelled++;
    });
    const rejectionTrend = Object.entries(rejectionTrendMap).map(([m, data]) => ({
      m,
      rate: data.total > 0 ? parseFloat((data.cancelled / data.total * 100).toFixed(1)) : 0,
    }));

    // Lodge Availability Density Grid (4 weeks x 7 days)
    // Compute how many reservations overlap each day in the next 28 days
    const availabilityGrid: number[] = [];
    const gridStart = new Date();
    gridStart.setHours(0, 0, 0, 0);
    for (let i = 0; i < 28; i++) {
      const dayDate = new Date(gridStart.getTime() + i * 86400000);
      let overlapping = 0;
      data.reservations.forEach((r: any) => {
        if (r.startDate && r.endDate && r.status !== 'Cancelled') {
          const start = new Date(r.startDate);
          const end = new Date(r.endDate);
          if (dayDate >= start && dayDate <= end) overlapping++;
        }
      });
      availabilityGrid.push(overlapping);
    }
    const maxOverlap = Math.max(1, ...availabilityGrid);

    // --- 08 Deltas and Workload Intensity ---
    const wbDeltas = {
      tasks: 0,
      overdue: 0,
      response: 0,
      util: 0,
    };

    // Avg Response Time from workboard (time between task creation and first activity)
    let totalWbResponseMinutes = 0;
    let wbResponseCount = 0;
    data.workActivities.forEach((wa: any) => {
      (wa.activities || []).forEach((a: any) => {
        if (a.seconds > 0 && a.status === 'completed') {
          // Use average seconds as a proxy for response time
          totalWbResponseMinutes += a.seconds / 60;
          wbResponseCount++;
        }
      });
    });
    const avgWbResponseMin = wbResponseCount > 0 ? Math.round(totalWbResponseMinutes / wbResponseCount) : 0;

    // Workload Intensity by hour of day
    const hourBuckets: Record<string, number> = { '8am': 0, '10am': 0, '12pm': 0, '2pm': 0, '4pm': 0, '6pm': 0 };
    data.workActivities.forEach((wa: any) => {
      const dateStr = wa.lastUpdated || wa.date || '';
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return;
      const hour = d.getHours();
      const totalHrs = (wa.activities || []).reduce((s: number, a: any) => s + (a.seconds || 0), 0) / 3600;
      if (hour >= 7 && hour < 9) hourBuckets['8am'] += totalHrs;
      else if (hour >= 9 && hour < 11) hourBuckets['10am'] += totalHrs;
      else if (hour >= 11 && hour < 13) hourBuckets['12pm'] += totalHrs;
      else if (hour >= 13 && hour < 15) hourBuckets['2pm'] += totalHrs;
      else if (hour >= 15 && hour < 17) hourBuckets['4pm'] += totalHrs;
      else if (hour >= 17 && hour < 19) hourBuckets['6pm'] += totalHrs;
    });
    const workloadIntensity = Object.entries(hourBuckets).map(([h, hrs]) => ({
      h,
      hrs: parseFloat(hrs.toFixed(1)),
    }));

    // ═══════════════════════════════════════════════
    // RETURN ALL METRICS
    // ═══════════════════════════════════════════════

    const finalMetrics = {
      // --- 01. Itinerary ---
      itinerary: {
        total: totalItins,
        conversionRate: conversionRate.toFixed(1),
        conversionTrend,
        revisionChurn,
        tripDuration,
        featureEmbed,
        topDestinations,
        avgDeliveryHours: avgDeliveryHours.toFixed(1),
        abandonmentRate: abandonmentRate.toFixed(1),
        markupYield: avgMarkupYield.toFixed(1),
        deltas: itinDeltas,
      },
      // --- 02. Communication ---
      communication: {
        totalEmails: data.emails.length,
        inboxTrend,
        channelPerf,
        sentimentData,
        funnelData,
        avgFirstResponse,
        inboxZeroRate,
        urgentFlags,
        itineraryLinkRate,
        deltas: commDeltas,
        domainHealth,
      },
      // --- 03. Finance ---
      finance: {
        revenueComparison,
        expenseDistribution,
        cashFlowData,
        fxTrend,
        totalPayments,
        marginAccuracy,
        currencyImpact,
        perPersonProfit,
        deltas: finDeltas,
      },
      // --- 04. Live Ops ---
      ops: {
        fieldGuests,
        deployedVehicles,
        onTimeRate,
        fleetTotal: data.fleet.length,
        fleetActive: activeFleet,
        fleetStatus,
        logisticsPerf,
        missionProgress,
        incidentTrend,
        activeIncidents,
        fleetSubText,
        incidentSubText,
        opsLogisticsSubText,
        deltas: opsDeltas,
        fleetServiceCount,
        fleetStandbyCount,
      },
      // --- 05. Reservations ---
      reservations: {
        total: data.reservations.length,
        pipelineValue: Math.round(pipelineValue),
        avgBookingLead,
        avgPartySize,
        avgProbability,
        pipelineStages,
        sourceAttrib,
        agentPerf,
        repeatIndex,
        paymentFailRate,
        paymentVelocity: paymentVelocityFinal,
        deltas: resDeltas,
      },
      // --- 06. CSAT ---
      csat: {
        npsScore,
        fiveStarRatio,
        avgGuideRating,
        totalEvals: evals.length,
        satisfactionDist,
        npsMonthly: npsMonthly.map(({ m, nps }) => ({ m, nps })),
        negKeywords,
        reviewSentiment,
        avgResolution,
        deltas: csatDeltas,
      },
      // --- 07. Vendor ---
      vendor: {
        totalProperties: data.properties.length,
        topProperties,
        marketShare,
        supplierRadar,
        rejectionRate: rejectionRatePct,
        liabilityExposure,
        rejectionTrend,
        availabilityGrid,
        maxOverlap,
        deltas: vendorDeltas,
      },
      // --- 08. Workboard ---
      workboard: {
        totalTasksCompleted,
        totalTasks: totalTasksCompleted + totalTasksInProgress + totalTasksPending,
        taskDist,
        throughputWeekly,
        teamCollab,
        totalFocusHours: (totalSeconds / 3600).toFixed(1),
        totalOverdue,
        systemUtilization,
        avgResponseMin: avgWbResponseMin,
        workloadIntensity,
        deltas: wbDeltas,
      },
      // --- Meta ---
      loading: false,
      hasData: {
        itineraries: data.itineraries.length > 0,
        reservations: data.reservations.length > 0,
        costings: data.costings.length > 0,
        emails: data.emails.length > 0,
        fleet: data.fleet.length > 0,
        incidents: data.incidents.length > 0,
        evaluations: data.evaluations.length > 0,
        properties: data.properties.length > 0,
        trackedTrips: data.trackedTrips.length > 0,
        workActivities: data.workActivities.length > 0,
      }
    };

    return finalMetrics;
  }, [dbData, timeframe]);

  return metrics;
}
