import { db } from "@/utils/firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import { format, startOfWeek, endOfWeek, subWeeks, eachDayOfInterval, isSameDay } from "date-fns";

// --- Types ---
export interface WorkActivity {
  id: string;
  title: string;
  desc: string;
  seconds: number;
  link: string;
  fileUrl: string;
  isMain: boolean;
  status: "pending" | "completed";
}

export interface WorkActivityDoc {
  uid: string;
  userName: string;
  date: string;
  activities: WorkActivity[];
  lastUpdated: string;
}

export interface PerformerEntry {
  uid: string;
  name: string;
  role: string;
  completedTasks: number;
  deltaPercent: number; // week-over-week change
  avatarInitial: string;
}

export interface DayDistribution {
  name: string; // Mon, Tue, etc.
  signals: number;
  additional: number;
  focusHours: number;
}

export interface TodayActivity {
  time: string;
  title: string;
  completed: boolean;
}

export interface WorkMetrics {
  // Row 1 KPIs
  totalFocusHours: number;
  weeklyTarget: number;
  focusPercent: number;
  totalTasksCompleted: number;
  tasksDelta: number; // % vs last week
  pendingSignals: number;
  pendingSignalsList: Array<{ employee: string; title: string; time: string }>;
  activeEmployees: number;
  activeEmployeesDelta: number;
  totalEmployees: number;

  // Row 2 KPIs
  completionRate: number;
  signalCount: number;
  additionalCount: number;
  signalPercent: number;
  additionalPercent: number;
  todayActivities: TodayActivity[];
  todayFocusFormatted: string;
  todayFocusMinutes: number;

  // Row 3 Charts
  dailyDistribution: DayDistribution[];
  topPerformers: PerformerEntry[];
  weeklyGrouped: DayDistribution[];

  // Radar
  radarThisWeek: number[];
  radarLastWeek: number[];
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKLY_TARGET_HOURS = 40;

/**
 * Aggregate all work_activities documents and compute dashboard metrics.
 * @param uid - If provided, filter to this user only. If null, aggregate across all users.
 * @param employees - Optional list of employee records for name/role resolution.
 */
export async function aggregateWorkMetrics(
  uid: string | null,
  employees: Array<{ id: string; name?: string; displayLabel?: string; role?: string }> = []
): Promise<WorkMetrics> {
  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 }); // Monday
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
  const lastWeekStart = subWeeks(weekStart, 1);
  const lastWeekEnd = subWeeks(weekEnd, 1);

  // Fetch work_activities documents — scoped for non-admin, full collection for admin
  let allDocs: WorkActivityDoc[] = [];
  try {
    if (uid) {
      // Non-admin: fetch only documents where the doc ID starts with the user's uid
      // Documents are keyed as `{uid}_{yyyy-MM-dd}`, so we query by uid field
      const q = query(collection(db, "work_activities"), where("uid", "==", uid));
      const snap = await getDocs(q);
      allDocs = snap.docs.map(d => ({ ...(d.data() as WorkActivityDoc) }));
    } else {
      // Admin: fetch all documents
      const snap = await getDocs(collection(db, "work_activities"));
      allDocs = snap.docs.map(d => ({ ...(d.data() as WorkActivityDoc) }));
    }
  } catch (err) {
    console.warn("[aggregateWorkMetrics] Firestore fetch error:", err);
  }

  // Filter by uid if not admin
  const docs = uid ? allDocs.filter(d => d.uid === uid) : allDocs;

  // Split into this week vs last week
  const thisWeekDocs = docs.filter(d => {
    const dt = new Date(d.date);
    return dt >= weekStart && dt <= weekEnd;
  });

  const lastWeekDocs = docs.filter(d => {
    const dt = new Date(d.date);
    return dt >= lastWeekStart && dt <= lastWeekEnd;
  });

  // --- Compute metrics ---

  // Total focus hours this week
  const totalFocusSeconds = thisWeekDocs.reduce((sum, d) =>
    sum + d.activities.reduce((s, a) => s + (a.seconds || 0), 0), 0);
  const totalFocusHours = parseFloat((totalFocusSeconds / 3600).toFixed(1));
  const focusPercent = Math.min(Math.round((totalFocusHours / WEEKLY_TARGET_HOURS) * 100), 100);

  // Tasks completed this week
  const thisWeekCompleted = thisWeekDocs.reduce((sum, d) =>
    sum + d.activities.filter(a => a.status === "completed").length, 0);
  const lastWeekCompleted = lastWeekDocs.reduce((sum, d) =>
    sum + d.activities.filter(a => a.status === "completed").length, 0);
  const tasksDelta = lastWeekCompleted > 0
    ? parseFloat((((thisWeekCompleted - lastWeekCompleted) / lastWeekCompleted) * 100).toFixed(1))
    : 0;

  // Pending signals
  const allPendingSignals: Array<{ employee: string; title: string; time: string }> = [];
  thisWeekDocs.forEach(d => {
    d.activities
      .filter(a => a.isMain && a.status === "pending" && a.title.trim())
      .forEach(a => {
        allPendingSignals.push({
          employee: d.userName || "Unknown",
          title: a.title || "Untitled Signal",
          time: d.date,
        });
      });
  });

  // Active employees (distinct UIDs with data today)
  const todayStr = format(now, "yyyy-MM-dd");
  const todayDocs = docs.filter(d => d.date === todayStr);
  const activeUids = new Set(todayDocs.map(d => d.uid));
  const allUids = new Set(allDocs.map(d => d.uid));
  const lastWeekActiveUids = new Set(
    lastWeekDocs.filter(d => d.date === format(subWeeks(now, 1), "yyyy-MM-dd")).map(d => d.uid)
  );
  const activeEmployeesDelta = lastWeekActiveUids.size > 0
    ? parseFloat((((activeUids.size - lastWeekActiveUids.size) / lastWeekActiveUids.size) * 100).toFixed(1))
    : 0;

  // Completion rate
  const totalTasks = thisWeekDocs.reduce((sum, d) => sum + d.activities.length, 0);
  const completionRate = totalTasks > 0 ? Math.round((thisWeekCompleted / totalTasks) * 100) : 0;

  // Signal vs Additional split
  const signalCount = thisWeekDocs.reduce((sum, d) =>
    sum + d.activities.filter(a => a.isMain).length, 0);
  const additionalCount = thisWeekDocs.reduce((sum, d) =>
    sum + d.activities.filter(a => !a.isMain).length, 0);
  const totalSignalAdditional = signalCount + additionalCount;
  const signalPercent = totalSignalAdditional > 0 ? Math.round((signalCount / totalSignalAdditional) * 100) : 50;
  const additionalPercent = 100 - signalPercent;

  // Today's activities
  const todayActivities: TodayActivity[] = [];
  todayDocs.forEach(d => {
    d.activities.forEach(a => {
      if (a.title.trim()) {
        const hrs = Math.floor(a.seconds / 3600);
        const mins = Math.floor((a.seconds % 3600) / 60);
        todayActivities.push({
          time: `${hrs}h ${mins}m`,
          title: a.title,
          completed: a.status === "completed",
        });
      }
    });
  });

  // Today's focus
  const todayFocusSeconds = todayDocs.reduce((sum, d) =>
    sum + d.activities.reduce((s, a) => s + (a.seconds || 0), 0), 0);
  const todayHrs = Math.floor(todayFocusSeconds / 3600);
  const todayMins = Math.floor((todayFocusSeconds % 3600) / 60);
  const todayFocusFormatted = `${todayHrs}hr ${todayMins}m`;

  // Daily distribution (Mon-Sun)
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });
  const dailyDistribution: DayDistribution[] = weekDays.map(day => {
    const dayStr = format(day, "yyyy-MM-dd");
    const dayDocs = thisWeekDocs.filter(d => d.date === dayStr);
    const signals = dayDocs.reduce((s, d) => s + d.activities.filter(a => a.isMain && a.status === "completed").length, 0);
    const additional = dayDocs.reduce((s, d) => s + d.activities.filter(a => !a.isMain && a.status === "completed").length, 0);
    const focusSec = dayDocs.reduce((s, d) => s + d.activities.reduce((ss, a) => ss + (a.seconds || 0), 0), 0);
    return {
      name: DAY_NAMES[day.getDay()],
      signals,
      additional,
      focusHours: parseFloat((focusSec / 3600).toFixed(1)),
    };
  });

  // Top performers (admin only — across all users)
  const performerMap: Record<string, { completed: number; total: number; seconds: number }> = {};
  thisWeekDocs.forEach(d => {
    if (!performerMap[d.uid]) performerMap[d.uid] = { completed: 0, total: 0, seconds: 0 };
    d.activities.forEach(a => {
      performerMap[d.uid].total++;
      if (a.status === "completed") performerMap[d.uid].completed++;
      performerMap[d.uid].seconds += a.seconds || 0;
    });
  });

  const lastWeekPerformerMap: Record<string, { completed: number }> = {};
  lastWeekDocs.forEach(d => {
    if (!lastWeekPerformerMap[d.uid]) lastWeekPerformerMap[d.uid] = { completed: 0 };
    d.activities.forEach(a => {
      if (a.status === "completed") lastWeekPerformerMap[d.uid].completed++;
    });
  });

  const topPerformers: PerformerEntry[] = Object.entries(performerMap)
    .sort(([, a], [, b]) => b.completed - a.completed)
    .slice(0, 4)
    .map(([pUid, data]) => {
      const emp = employees.find(e => e.id === pUid);
      const prevCompleted = lastWeekPerformerMap[pUid]?.completed || 0;
      const delta = prevCompleted > 0
        ? parseFloat((((data.completed - prevCompleted) / prevCompleted) * 100).toFixed(1))
        : 0;
      return {
        uid: pUid,
        name: emp?.displayLabel || emp?.name || "Employee",
        role: emp?.role || "Team Member",
        completedTasks: data.completed,
        deltaPercent: delta,
        avatarInitial: (emp?.displayLabel || emp?.name || "E").charAt(0).toUpperCase(),
      };
    });

  // Radar metrics (normalized 0-100)
  const computeRadar = (weekDocs: WorkActivityDoc[]) => {
    const totalActs = weekDocs.reduce((s, d) => s + d.activities.length, 0);
    const completedActs = weekDocs.reduce((s, d) => s + d.activities.filter(a => a.status === "completed").length, 0);
    const signalsDone = weekDocs.reduce((s, d) => s + d.activities.filter(a => a.isMain && a.status === "completed").length, 0);
    const totalSignals = weekDocs.reduce((s, d) => s + d.activities.filter(a => a.isMain).length, 0);
    const withEvidence = weekDocs.reduce((s, d) => s + d.activities.filter(a => a.fileUrl || a.link).length, 0);
    const focusSec = weekDocs.reduce((s, d) => s + d.activities.reduce((ss, a) => ss + (a.seconds || 0), 0), 0);
    const focusScore = Math.min(Math.round((focusSec / (WEEKLY_TARGET_HOURS * 3600)) * 100), 100);
    const completionScore = totalActs > 0 ? Math.round((completedActs / totalActs) * 100) : 0;
    const consistencyDays = new Set(weekDocs.map(d => d.date)).size;
    const consistencyScore = Math.round((consistencyDays / 5) * 100); // 5 working days
    const signalScore = totalSignals > 0 ? Math.round((signalsDone / totalSignals) * 100) : 0;
    const qualityScore = completedActs > 0 ? Math.round((withEvidence / completedActs) * 100) : 0;
    return [focusScore, completionScore, consistencyScore, signalScore, qualityScore];
  };

  return {
    totalFocusHours,
    weeklyTarget: WEEKLY_TARGET_HOURS,
    focusPercent,
    totalTasksCompleted: thisWeekCompleted,
    tasksDelta,
    pendingSignals: allPendingSignals.length,
    pendingSignalsList: allPendingSignals.slice(0, 3),
    activeEmployees: activeUids.size,
    activeEmployeesDelta,
    totalEmployees: uid ? 1 : allUids.size,

    completionRate,
    signalCount,
    additionalCount,
    signalPercent,
    additionalPercent,
    todayActivities,
    todayFocusFormatted,
    todayFocusMinutes: todayFocusSeconds / 60,

    dailyDistribution,
    topPerformers,
    weeklyGrouped: dailyDistribution, // same data, different rendering

    radarThisWeek: computeRadar(thisWeekDocs),
    radarLastWeek: computeRadar(lastWeekDocs),
  };
}
