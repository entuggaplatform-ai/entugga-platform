import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, collection, query, onSnapshot, updateDoc, deleteDoc, addDoc, serverTimestamp, orderBy, where } from 'firebase/firestore';
import { Plus, Check, Clock, Edit3, Trash2, BookOpen, BarChart, ChevronLeft, ChevronRight, X, Loader2, Percent, List } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart as RechartBarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';

// --- Global Firebase Variables (Provided by Canvas Environment) ---
const appId = typeof __app_id !== 'undefined' ? __app_id : 'dost-productivity-app';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

// --- Firebase Initialization and Services ---
let db = null;
let auth = null;

if (firebaseConfig) {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    // setLogLevel('debug'); // Uncomment for debugging
}

// Utility to get the user's base path in Firestore
const getBasePath = (userId) => `/artifacts/${appId}/users/${userId}`;

// Task Pace Options
const PACE_OPTIONS = ['Fast', 'Medium', 'Slow'];

// Days of the Week (Used for internal storage consistency)
const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Chart Colors (Black and White Theme)
const COLORS = {
    Completed: '#000000',
    InProgress: '#808080',
    Todo: '#D3D3D3',
    Unfinished: '#555555',
    Principal: '#000000',
    Other: '#333333',
};

// --- Date Utility Functions ---
// Formats a Date object to a YYYY-MM-DD string for database keys
const formatDateKey = (date) => date.toISOString().split('T')[0];
// Formats a Date object for the main header display
const formatDisplayDate = (date) => date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
// Formats a Date object for the daily task view header
const formatDateHeader = (date) => date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });


// Component for a styled button
const Button = ({ children, onClick, className = '', disabled = false, type = 'button' }) => (
    <button
        type={type}
        onClick={onClick}
        disabled={disabled}
        className={`px-4 py-2 text-sm font-semibold rounded-md transition duration-200 shadow-md
            ${disabled ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-black text-white hover:bg-gray-800 active:bg-gray-900'}
            ${className}`}
    >
        {children}
    </button>
);

// Component for a simple Modal (Message Box)
const Modal = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white border-2 border-black rounded-lg w-full max-w-lg shadow-2xl p-6 relative">
                <h3 className="text-xl font-bold mb-4 border-b pb-2 border-black">{title}</h3>
                {children}
                <button onClick={onClose} className="absolute top-3 right-3 text-black hover:text-gray-700">
                    <X size={20} />
                </button>
            </div>
        </div>
    );
};

// Utility function to format time (HH:MM:SS)
const formatTime = (seconds) => {
    const h = String(Math.floor(seconds / 3600)).padStart(2, '0');
    const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
    const s = String(seconds % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
};

// --- Progress Tag Logic (NEW/UPDATED) ---

// Function to determine color and label based on completion percentage
const getPercentageStyle = (percentage) => {
    if (percentage === 100) {
        return { tagClass: 'bg-green-100 text-green-700 border-green-300', label: 'Completed' };
    } else if (percentage >= 75) {
        return { tagClass: 'bg-teal-100 text-teal-700 border-teal-300', label: '75-100% Done' };
    } else if (percentage >= 50) {
        return { tagClass: 'bg-blue-100 text-blue-700 border-blue-300', label: '50-75% Done' };
    } else if (percentage >= 25) {
        return { tagClass: 'bg-yellow-100 text-yellow-700 border-yellow-300', label: '25-50% Done' };
    } else if (percentage > 0) {
        return { tagClass: 'bg-red-100 text-red-700 border-red-300', label: '0-25% Done' };
    } else {
        return { tagClass: 'bg-gray-100 text-gray-500 border-gray-300', label: 'Not Started' };
    }
};

// Component to render the styled progress tag
const ProgressTag = ({ percentage, status }) => {
    if (status === 'done') {
        const { tagClass, label } = getPercentageStyle(percentage);
        return (
            <div className={`text-xs font-semibold px-2 py-1 rounded-full border ${tagClass}`}>
                {label} ({percentage}%)
            </div>
        );
    } else if (status === 'in-progress') {
        return (
            <div className="text-xs font-semibold px-2 py-1 rounded-full border border-yellow-500 bg-yellow-100 text-yellow-700 flex items-center gap-1">
                <Clock size={12} /> In Progress
            </div>
        );
    } else {
        return (
             <div className="text-xs font-semibold px-2 py-1 rounded-full border border-gray-300 bg-gray-100 text-gray-500">
                To Do
            </div>
        );
    }
};

// Main Application Component
export default function App() {
    const [goals, setGoals] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [userId, setUserId] = useState(null);
    const [isAuthReady, setIsAuthReady] = useState(false);
    
    // REFACTOR: Use a full Date object to track the currently viewed day
    const [currentDate, setCurrentDate] = useState(new Date()); 
    
    // Task Tracking State
    const [trackingTask, setTrackingTask] = useState(null); // { id, duration (seconds) }
    const [modal, setModal] = useState({ isOpen: false, type: null, data: null });
    const [loading, setLoading] = useState(true);

    // Get the specific date key for the currently selected date
    const currentDateKey = formatDateKey(currentDate);

    // Function to navigate the displayed date forward or backward
    const navigateDate = (days) => {
        setCurrentDate(prevDate => {
            const newDate = new Date(prevDate);
            newDate.setDate(newDate.getDate() + days);
            return newDate;
        });
    };

    // --- Firebase Auth & Setup ---
    useEffect(() => {
        if (!auth || !db) return;

        // Sign in logic
        const authenticate = async () => {
            try {
                if (initialAuthToken) {
                    await signInWithCustomToken(auth, initialAuthToken);
                } else {
                    await signInAnonymously(auth);
                }
            } catch (error) {
                console.error("Firebase Auth Error:", error);
            }
        };

        // Auth state listener
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                setUserId(user.uid);
            }
            setIsAuthReady(true);
        });

        authenticate();

        return () => unsubscribe();
    }, []);

    // --- Firestore Data Listeners (Goals and Tasks) ---
    useEffect(() => {
        if (!isAuthReady || !userId) {
            if (isAuthReady) setLoading(false);
            return;
        }

        setLoading(true);

        const goalsRef = collection(db, `${getBasePath(userId)}/goals`);
        const tasksRef = collection(db, `${getBasePath(userId)}/tasks`);

        // Listener for Goals
        const unsubscribeGoals = onSnapshot(goalsRef, (snapshot) => {
            const loadedGoals = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
            }));
            setGoals(loadedGoals);
        }, (error) => console.error("Goals Listener Error:", error));

        // Listener for Tasks (get all tasks, sorted by date/time if available)
        const unsubscribeTasks = onSnapshot(query(tasksRef), (snapshot) => {
            const loadedTasks = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                // Ensure completionPercentage is a number and dateKey is present
                completionPercentage: doc.data().completionPercentage === undefined ? 0 : Number(doc.data().completionPercentage),
                dateKey: doc.data().dateKey || '1970-01-01', // Fallback for old data
            }));
            setTasks(loadedTasks);
            setLoading(false);
        }, (error) => console.error("Tasks Listener Error:", error));

        return () => {
            unsubscribeGoals();
            unsubscribeTasks();
        };
    }, [isAuthReady, userId]);

    // --- Timer Logic ---
    useEffect(() => {
        if (!trackingTask) return;

        const interval = setInterval(() => {
            setTrackingTask(prev => {
                if (!prev) return null;
                
                // Update Firestore every minute to save progress
                if ((prev.duration + 1) % 60 === 0) {
                     try {
                        const taskRef = doc(db, `${getBasePath(userId)}/tasks`, prev.id);
                        updateDoc(taskRef, { duration: prev.duration + 1 });
                    } catch (e) {
                        console.error("Error auto-saving task duration:", e);
                    }
                }
                
                return ({ ...prev, duration: prev.duration + 1 });
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [trackingTask, userId]);


    // --- CRUD Handlers ---
    
    const handleAddGoal = async (name) => {
        if (!userId || !db || !name) return;
        try {
            await addDoc(collection(db, `${getBasePath(userId)}/goals`), {
                name,
                createdAt: serverTimestamp(),
            });
        } catch (e) {
            console.error("Error adding goal: ", e);
        }
    };

    const handleDeleteGoal = async (goalId) => {
        if (!userId || !db) return;
        try {
            await deleteDoc(doc(db, `${getBasePath(userId)}/goals`, goalId));
            const tasksToDelete = tasks.filter(t => t.goalId === goalId);
            tasksToDelete.forEach(async (task) => {
                await deleteDoc(doc(db, `${getBasePath(userId)}/tasks`, task.id));
            });
        } catch (e) {
            console.error("Error deleting goal: ", e);
        }
    };

    // Task Handlers
    const handleAddTask = async (title, goalId, type) => {
        if (!userId || !db || !title || !goalId) return;

        // Use the date key of the currently selected date
        const dateKey = formatDateKey(currentDate); 
        const dayName = DAYS_OF_WEEK[currentDate.getDay()];
        
        // Filter tasks by the specific date key
        const tasksTodayOfType = tasks.filter(t => t.dateKey === dateKey && t.type === type && t.status !== 'done');
        
        // Enforce the 3 Principal Tasks limit
        if (type === 'principal' && tasksTodayOfType.length >= 3) {
            console.log("A maximum of 3 Principal Tasks per day is enforced.");
            return;
        }

        try {
            await addDoc(collection(db, `${getBasePath(userId)}/tasks`), {
                title,
                goalId,
                day: dayName, // Day name is preserved, but filtering uses dateKey
                dateKey: dateKey, // NEW: Specific date string (YYYY-MM-DD)
                type: type, // 'principal' or 'other'
                status: 'todo',
                duration: 0,
                review: '',
                pace: '',
                completionPercentage: 0,
                createdAt: serverTimestamp(),
            });
            setModal({ isOpen: false, type: null, data: null });
        } catch (e) {
            console.error("Error adding task: ", e);
        }
    };

    const handleDeleteTask = async (taskId) => {
        if (!userId || !db) return;
        try {
            await deleteDoc(doc(db, `${getBasePath(userId)}/tasks`, taskId));
        } catch (e) {
            console.error("Error deleting task: ", e);
        }
    };
    
    // --- Task Actions ---

    const handleStartTask = (task) => {
        if (trackingTask && trackingTask.id !== task.id) {
            console.log('Please complete or pause the current task before starting another.');
            return;
        }
        
        setTrackingTask({ id: task.id, duration: task.duration || 0 });
        
        if (task.status === 'todo') {
             try {
                const taskRef = doc(db, `${getBasePath(userId)}/tasks`, task.id);
                updateDoc(taskRef, { status: 'in-progress' });
            } catch (e) {
                console.error("Error updating task status to in-progress:", e);
            }
        }
    };
    
    const handleOpenCompleteTask = (task) => {
        // First, check if the task is currently tracked and stop the timer
        if (trackingTask && trackingTask.id === task.id) {
            // Save the final duration before stopping
            try {
                const taskRef = doc(db, `${getBasePath(userId)}/tasks`, task.id);
                updateDoc(taskRef, { 
                    duration: trackingTask.duration, 
                    status: trackingTask.duration > 0 ? 'in-progress' : 'todo' // Keep status as 'in-progress' if time was tracked
                });
            } catch (e) {
                console.error("Error saving final duration:", e);
            }
        }
        
        setTrackingTask(null); // Stop the timer

        setModal({
            isOpen: true,
            type: 'completeTask',
            data: task,
        });
    };

    const handleCompleteTask = async (taskId, review, pace, totalDuration, completionPercentage) => {
        if (!userId || !db) return;
        try {
            const taskRef = doc(db, `${getBasePath(userId)}/tasks`, taskId);
            await updateDoc(taskRef, {
                status: 'done',
                review: review,
                pace: pace,
                duration: totalDuration,
                completionPercentage: Number(completionPercentage),
                completedAt: serverTimestamp(),
            });
            setModal({ isOpen: false, type: null, data: null });
        } catch (e) {
            console.error("Error completing task: ", e);
        }
    };

    const handleTaskClick = (task) => {
        if (task.status === 'done') return; 

        if (trackingTask && trackingTask.id === task.id) {
            // If tracking, open modal to pause/complete
            handleOpenCompleteTask(task); 
        } else {
            // If not tracking, start tracking
            handleStartTask(task);
        }
    };
    
    // --- Derived State & Computations (Reports) ---

    const {
        principalTasks,
        otherTasks,
        dailyReport,
        weeklyReport,
        monthlyReport
    } = useMemo(() => {
        
        // Filter tasks based on the specific dateKey
        const todayTasks = tasks.filter(t => t.dateKey === currentDateKey);
        const pTasks = todayTasks.filter(t => t.type === 'principal');
        const oTasks = todayTasks.filter(t => t.type === 'other');

        // --- Report Generation ---

        const getReportData = (timeframeTasks) => {
            const totalTasks = timeframeTasks.length;
            const completedTasks = timeframeTasks.filter(t => t.status === 'done');
            const unfinishedTasks = timeframeTasks.filter(t => t.status !== 'done');
            const totalTime = timeframeTasks.reduce((sum, t) => sum + (t.duration || 0), 0);
            
            // Goal Performance
            const goalData = goals.map(goal => {
                const goalTasks = completedTasks.filter(t => t.goalId === goal.id);
                // Calculate effective time: duration * (completionPercentage / 100)
                const goalTime = goalTasks.reduce((sum, t) => sum + ((t.duration || 0) * (t.completionPercentage / 100)), 0); 
                return {
                    name: goal.name,
                    tasksCompleted: goalTasks.length,
                    timeSpentEffective: goalTime,
                    fill: COLORS.Completed,
                };
            }).filter(g => g.tasksCompleted > 0);
            
            // Task Type Breakdown
            const principalDone = completedTasks.filter(t => t.type === 'principal').length;
            const otherDone = completedTasks.filter(t => t.type === 'other').length;
            
            // Pace Breakdown
            const paceData = PACE_OPTIONS.map(pace => ({
                name: pace,
                value: completedTasks.filter(t => t.pace === pace).length
            })).filter(p => p.value > 0);
            
            // Average Completion
            const totalCompletion = completedTasks.reduce((sum, t) => sum + (t.completionPercentage || 0), 0);
            const averageCompletion = completedTasks.length > 0 ? totalCompletion / completedTasks.length : 0;

            return {
                summary: {
                    totalTasks,
                    completed: completedTasks.length,
                    unfinished: unfinishedTasks.length,
                    totalTime,
                    averageCompletion,
                    completionRate: totalTasks > 0 ? (completedTasks.length / totalTasks) * 100 : 0
                },
                goalData,
                paceData,
                typeData: [
                    { name: 'Principal Tasks', value: principalDone, fill: COLORS.Principal },
                    { name: 'Other Tasks', value: otherDone, fill: COLORS.Other },
                ].filter(t => t.value > 0)
            };
        };
        
        // Helper to filter tasks by date range
        const getTasksInDateRange = (start, end) => {
            return tasks.filter(task => {
                if (!task.completedAt) return false;
                const completedDate = task.completedAt.toDate();
                return completedDate >= start && completedDate <= end;
            });
        };

        const now = new Date();
        now.setHours(0, 0, 0, 0);
        
        // 1. Daily Report (Completed tasks for the actual calendar day today only)
        const dayStart = new Date();
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date();
        dayEnd.setHours(23, 59, 59, 999);
        const dailyTasksCompleted = getTasksInDateRange(dayStart, dayEnd);
        const dailyReport = getReportData(dailyTasksCompleted);
        
        // 2. Weekly Report (Last 7 days, Sunday to Saturday)
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay()); 
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 7);
        weekEnd.setMilliseconds(weekEnd.getMilliseconds() - 1);
        const weeklyTasksCompleted = getTasksInDateRange(weekStart, weekEnd);
        const weeklyReport = getReportData(weeklyTasksCompleted);

        // 3. Monthly Report (Current calendar month)
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        const monthlyTasksCompleted = getTasksInDateRange(monthStart, monthEnd);
        const monthlyReport = getReportData(monthlyTasksCompleted);

        return {
            principalTasks: pTasks,
            otherTasks: oTasks,
            dailyReport,
            weeklyReport,
            monthlyReport,
        };
    }, [tasks, currentDateKey, goals]); // Changed dependency to currentDateKey

    // 1. Goal Management UI (Unchanged)
    const GoalManager = () => {
        const [newGoalName, setNewGoalName] = useState('');
        
        const handleSubmit = (e) => {
            e.preventDefault();
            if (newGoalName.trim()) {
                handleAddGoal(newGoalName.trim());
                setNewGoalName('');
            }
        };

        return (
            <div className="p-4 border border-black rounded-lg mb-6">
                <h3 className="text-lg font-bold mb-3">Goals ({goals.length})</h3>
                <form onSubmit={handleSubmit} className="flex gap-2 mb-4">
                    <input
                        type="text"
                        value={newGoalName}
                        onChange={(e) => setNewGoalName(e.target.value)}
                        placeholder="Create new goal name..."
                        className="flex-grow p-2 border border-black rounded-md focus:ring-0 focus:outline-none"
                    />
                    <Button type="submit" className="flex items-center gap-1">
                        <Plus size={16} /> Add
                    </Button>
                </form>
                <div className="max-h-40 overflow-y-auto">
                    {goals.length === 0 ? (
                        <p className="text-sm text-gray-600">No goals defined yet.</p>
                    ) : (
                        goals.map(goal => (
                            <div key={goal.id} className="flex justify-between items-center text-sm p-2 border-b border-gray-200 last:border-b-0">
                                <span>{goal.name}</span>
                                <button onClick={() => handleDeleteGoal(goal.id)} className="text-black hover:text-red-600 p-1 rounded-full">
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>
        );
    };

    // 2. Task Item Component (REFRESHED to look like a clean table row)
    const TaskItem = ({ task, currentTrackingTask }) => {
        const goal = goals.find(g => g.id === task.goalId);
        const isTracking = currentTrackingTask && currentTrackingTask.id === task.id;
        const currentDuration = isTracking ? currentTrackingTask.duration : task.duration;
        
        const baseClass = 'py-3 px-2 flex items-center border-b border-gray-200 transition-colors duration-200';
        const trackingClass = isTracking ? 'bg-yellow-50 shadow-md' : 'hover:bg-gray-50';
        
        const handleClick = () => {
            // Prevent clicking on done tasks
            if (task.status === 'done') return;
            handleTaskClick(task);
        };

        return (
            <div 
                className={`${baseClass} ${trackingClass} ${task.status === 'done' ? 'opacity-80 cursor-default' : 'cursor-pointer'}`}
                style={{ gridTemplateColumns: '3fr 2fr 2fr 1.5fr' }}
                onClick={handleClick}
            >
                {/* 1. Title (Main Task / Principal/Other) */}
                <div className="truncate text-sm font-medium pr-2">
                    <span className={`font-bold ${task.type === 'principal' ? 'text-black' : 'text-gray-700'}`}>{task.title}</span>
                </div>

                {/* 2. Goal Name (Reference) */}
                <div className="truncate text-sm text-gray-600 pr-2">
                    {goal ? goal.name : 'No Goal'}
                </div>

                {/* 3. Progress Tag (Status / Percentage) */}
                <div className="pr-2">
                    <ProgressTag percentage={task.completionPercentage} status={task.status} />
                </div>

                {/* 4. Time Tracked (Duration) and Action Icon */}
                <div className="flex justify-end items-center gap-2">
                    <div className={`font-mono text-sm ${isTracking ? 'text-black font-bold' : 'text-gray-500'}`}>
                        {formatTime(currentDuration || 0)}
                    </div>
                    {/* Visual indicator for current action */}
                    {task.status !== 'done' && (
                        <div className={`p-1 rounded-full ${isTracking ? 'bg-black text-white' : 'bg-gray-100 text-black'}`}>
                            {isTracking ? <Edit3 size={14} /> : <Clock size={14} />}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    // 3. Task List Section (Updated with column headers)
    const TaskListSection = ({ title, tasks, type }) => {
        const [newTaskTitle, setNewTaskTitle] = useState('');
        const [newTaskGoal, setNewTaskGoal] = useState(goals[0]?.id || '');
        const currentDayDisplay = formatDateHeader(currentDate);

        const handleAdd = (e) => {
            e.preventDefault();
            if (newTaskTitle && newTaskGoal) {
                handleAddTask(newTaskTitle, newTaskGoal, type);
                setNewTaskTitle('');
            }
        };

        return (
            <div className="mb-8 p-4 border border-black rounded-lg">
                <h3 className="text-xl font-bold mb-3 border-b border-black pb-2">{title}</h3>
                
                {/* List Headers (Mimicking Table Headers from reference image) */}
                <div className="text-xs font-bold text-gray-700 uppercase mb-2 mt-4 grid border-b border-black pb-1" style={{ gridTemplateColumns: '3fr 2fr 2fr 1.5fr' }}>
                    <span className="truncate">Task Title</span>
                    <span className="truncate">Goal Reference</span>
                    <span className="truncate">Progress Status</span>
                    <span className="text-right">Time Tracked</span>
                </div>

                <div className="min-h-[100px] divide-y divide-gray-100">
                    {tasks.map(task => (
                        <TaskItem key={task.id} task={task} currentTrackingTask={trackingTask} />
                    ))}
                    {tasks.length === 0 && <p className="text-gray-500 text-center py-4 text-sm">No {title.toLowerCase()} scheduled for {currentDayDisplay}.</p>}
                </div>

                <form onSubmit={handleAdd} className="mt-4 pt-4 border-t border-black flex flex-col gap-2">
                    <input
                        type="text"
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        placeholder={`Add new ${type} task...`}
                        className="p-2 border border-black rounded-md focus:ring-0 focus:outline-none w-full"
                        maxLength={type === 'principal' && tasks.filter(t => t.status !== 'done').length >= 3 ? 0 : 100}
                        disabled={type === 'principal' && tasks.filter(t => t.status !== 'done').length >= 3}
                    />
                    <div className="flex gap-2">
                        <select
                            value={newTaskGoal}
                            onChange={(e) => setNewTaskGoal(e.target.value)}
                            className="p-2 border border-black rounded-md flex-grow focus:ring-0 focus:outline-none"
                            disabled={goals.length === 0}
                        >
                            {goals.length === 0 && <option value="">No goals to select</option>}
                            {goals.map(goal => (
                                <option key={goal.id} value={goal.id}>{goal.name}</option>
                            ))}
                        </select>
                        <Button type="submit" disabled={!newTaskTitle || !newTaskGoal || (type === 'principal' && tasks.filter(t => t.status !== 'done').length >= 3)}>
                            <Plus size={16} /> Add Task
                        </Button>
                    </div>
                     {type === 'principal' && tasks.filter(t => t.status !== 'done').length >= 3 && (
                        <p className="text-red-600 text-xs mt-1">Maximum of 3 Principal Tasks reached.</p>
                    )}
                </form>
            </div>
        );
    };

    // 4. Task Completion Modal (Unchanged)
    const CompleteTaskModal = () => {
        const task = modal.data;
        if (!task) return null;

        const [review, setReview] = useState(task.review || '');
        const [pace, setPace] = useState(task.pace || PACE_OPTIONS[1]);
        const [completionPercentage, setCompletionPercentage] = useState(task.completionPercentage || 100);
        
        const currentDuration = trackingTask?.id === task.id ? trackingTask.duration : task.duration;

        const handleSubmit = () => {
            if (!review) {
                console.log("Please provide a review of what you have done.");
                return;
            }
            if (completionPercentage < 0 || completionPercentage > 100) {
                 console.log("Completion percentage must be between 0 and 100.");
                return;
            }
            handleCompleteTask(task.id, review, pace, currentDuration, completionPercentage);
        };
        
        const handlePercentageChange = (e) => {
            let value = Number(e.target.value);
            if (value > 100) value = 100;
            if (value < 0) value = 0;
            setCompletionPercentage(value);
        }

        return (
            <Modal isOpen={modal.isOpen} onClose={() => setModal({ isOpen: false, type: null, data: null })} title={`Complete Task: ${task.title}`}>
                <p className="text-lg font-mono mb-4">Time Spent: <span className="font-bold">{formatTime(currentDuration || 0)}</span></p>
                
                {/* Completion Percentage Input */}
                <div className="mb-4 p-3 border border-gray-300 rounded-md bg-gray-50">
                    <label className="block text-sm font-bold mb-2 flex items-center gap-1">
                        <Percent size={16} /> Completion Percentage (0-100%)
                    </label>
                    <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        value={completionPercentage}
                        onChange={handlePercentageChange}
                        className="p-2 border border-black rounded-md w-full text-xl text-center focus:ring-0 focus:outline-none"
                    />
                    <div className="flex justify-between text-xs text-gray-600 mt-1">
                        <span>0%</span>
                        <span>100% Complete</span>
                    </div>
                </div>

                <div className="mb-4">
                    <label className="block text-sm font-medium mb-1">Pace (How fast did you complete this task?)</label>
                    <div className="flex gap-2">
                        {PACE_OPTIONS.map(p => (
                            <button
                                key={p}
                                type="button"
                                onClick={() => setPace(p)}
                                className={`flex-grow p-2 border border-black rounded-md transition-colors ${pace === p ? 'bg-black text-white' : 'bg-white hover:bg-gray-100'}`}
                            >
                                {p}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="mb-6">
                    <label className="block text-sm font-medium mb-1">Review (What did you achieve?)</label>
                    <textarea
                        value={review}
                        onChange={(e) => setReview(e.target.value)}
                        placeholder="Write a simple text to review what you have done..."
                        rows="4"
                        className="p-2 border border-black rounded-md w-full focus:ring-0 focus:outline-none"
                    ></textarea>
                </div>

                <Button onClick={handleSubmit} className="w-full">
                    <Check size={16} className="inline mr-2" /> Mark as Completed
                </Button>
            </Modal>
        );
    };

    // 5. Reports Dashboard (Unchanged)
    const ReportsDashboard = () => {
        const [reportPeriod, setReportPeriod] = useState('daily'); // daily, weekly, monthly
        
        const reportMap = {
            daily: dailyReport,
            weekly: weeklyReport,
            monthly: monthlyReport,
        };
        const activeReport = reportMap[reportPeriod];
        const { summary, goalData, paceData, typeData } = activeReport;

        // Custom Tooltip for Recharts
        const CustomTooltip = ({ active, payload, label }) => {
            if (active && payload && payload.length) {
                return (
                    <div className="p-2 bg-white border border-black text-black text-sm rounded-md shadow-lg">
                        <p className="font-bold">{payload[0].payload.name || label}</p>
                        <p>Value: {payload[0].value}</p>
                    </div>
                );
            }
            return null;
        };
        
        const CustomPieTooltip = ({ active, payload }) => {
            if (active && payload && payload.length) {
                return (
                    <div className="p-2 bg-white border border-black text-black text-sm rounded-md shadow-lg">
                        <p className="font-bold">{payload[0].name}</p>
                        <p>{payload[0].value.toFixed(2)} {payload[0].name.includes('Time') ? 'Minutes' : 'Tasks'}</p>
                    </div>
                );
            }
            return null;
        };

        const PieChartGoalProgress = ({ data }) => (
            <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                    <Pie
                        data={data}
                        dataKey="timeSpentEffective"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        fill="#000000"
                        labelLine={false}
                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS.Completed} stroke="#000" />
                        ))}
                    </Pie>
                    <Tooltip content={<CustomPieTooltip />} />
                    <Legend iconType="circle" layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{ paddingLeft: '20px' }} />
                </PieChart>
            </ResponsiveContainer>
        );
        
        const BarChartTaskPace = ({ data }) => (
            <ResponsiveContainer width="100%" height={250}>
                <RechartBarChart data={data}>
                    <XAxis dataKey="name" stroke="#000" />
                    <YAxis stroke="#000" allowDecimals={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="value" fill={COLORS.Completed} name="Tasks" radius={[4, 4, 0, 0]} />
                </RechartBarChart>
            </ResponsiveContainer>
        );
        
        const TaskStatusPie = ({ completed, unfinished }) => {
            const statusData = [
                { name: 'Completed', value: completed, fill: COLORS.Completed },
                { name: 'Unfinished', value: unfinished, fill: COLORS.Unfinished },
            ].filter(d => d.value > 0);
            
            if (statusData.length === 0) return <p className="text-center text-gray-500 py-10">No tasks tracked yet.</p>;

            return (
                <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                        <Pie
                            data={statusData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            labelLine={false}
                            label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                        >
                            {statusData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.fill} stroke="#000" />
                            ))}
                        </Pie>
                        <Tooltip content={<CustomPieTooltip />} />
                        <Legend iconType="circle" />
                    </PieChart>
                </ResponsiveContainer>
            );
        };


        return (
            <div className="p-4 border border-black rounded-lg">
                <h3 className="text-xl font-bold mb-4 border-b border-black pb-2">Productivity Reports</h3>
                
                <div className="flex justify-center gap-2 mb-4">
                    {['daily', 'weekly', 'monthly'].map(period => (
                        <button
                            key={period}
                            onClick={() => setReportPeriod(period)}
                            className={`px-4 py-2 text-sm font-semibold rounded-full border border-black transition-colors 
                                ${reportPeriod === period ? 'bg-black text-white' : 'bg-white text-black hover:bg-gray-100'}`}
                        >
                            {period.charAt(0).toUpperCase() + period.slice(1)}
                        </button>
                    ))}
                </div>

                {summary.totalTasks === 0 ? (
                    <div className="text-center py-10 text-gray-600">
                        <BarChart size={48} className="mx-auto mb-3" />
                        <p>No tasks completed in this {reportPeriod} period to generate reports.</p>
                    </div>
                ) : (
                    <div>
                        {/* Summary Infographics */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                            <div className="p-3 border border-black rounded-md text-center">
                                <p className="text-2xl font-bold">{summary.completed}</p>
                                <p className="text-xs">Completed Tasks</p>
                            </div>
                            <div className="p-3 border border-black rounded-md text-center">
                                <p className="text-2xl font-bold">{summary.unfinished}</p>
                                <p className="text-xs">Unfinished Tasks (Remaining)</p>
                            </div>
                            <div className="p-3 border border-black rounded-md text-center">
                                <p className="text-2xl font-bold">{summary.averageCompletion.toFixed(1)}%</p>
                                <p className="text-xs">Average Completion</p>
                            </div>
                            <div className="p-3 border border-black rounded-md text-center">
                                <p className="text-2xl font-bold">{formatTime(summary.totalTime)}</p>
                                <p className="text-xs">Total Time Tracked</p>
                            </div>
                        </div>

                        {/* Graphs Section */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="p-4 border border-black rounded-lg">
                                <h4 className="font-bold mb-3">Task Status Breakdown</h4>
                                <TaskStatusPie completed={summary.completed} unfinished={summary.unfinished} />
                            </div>
                            
                            <div className="p-4 border border-black rounded-lg">
                                <h4 className="font-bold mb-3">Effective Time Spent by Goal (Minutes)</h4>
                                {goalData.length > 0 ? (
                                    <PieChartGoalProgress data={goalData.map(g => ({ ...g, timeSpentEffective: g.timeSpentEffective / 60 }))} />
                                ) : (
                                    <p className="text-center text-gray-500 py-10">No goal tasks completed.</p>
                                )}
                            </div>

                            <div className="p-4 border border-black rounded-lg">
                                <h4 className="font-bold mb-3">Pace Distribution</h4>
                                {paceData.length > 0 ? (
                                    <BarChartTaskPace data={paceData} />
                                ) : (
                                    <p className="text-center text-gray-500 py-10">No pace recorded.</p>
                                )}
                            </div>
                            
                            <div className="p-4 border border-black rounded-lg">
                                <h4 className="font-bold mb-3">Principal vs. Other Task Completion</h4>
                                {typeData.length > 0 ? (
                                    <TaskStatusPie completed={typeData[0]?.value || 0} unfinished={typeData[1]?.value || 0} />
                                ) : (
                                    <p className="text-center text-gray-500 py-10">No task types completed.</p>
                                )}
                            </div>
                            
                        </div>
                    </div>
                )}
            </div>
        );
    };


    // --- Main Layout ---
    const [view, setView] = useState('tasks'); // 'tasks' or 'reports'

    if (!isAuthReady || loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-white text-black">
                <Loader2 className="animate-spin mr-3" size={24} />
                <p>Loading Dost App and authenticating...</p>
            </div>
        );
    }

    // Display dates
    const realTodayDateDisplay = formatDisplayDate(new Date());
    const currentDayHeader = formatDateHeader(currentDate);

    return (
        <div className="min-h-screen bg-white text-black p-4 sm:p-8 font-sans">
            <header className="mb-6 border-b-2 border-black pb-4 flex flex-col md:flex-row justify-between items-start md:items-center">
                <h1 className="text-4xl font-extrabold tracking-tight mb-2 md:mb-0">DOST <span className="text-xl font-normal">Productivity</span></h1>
                <div className="text-sm font-medium">
                    <p>Today is: {realTodayDateDisplay}</p>
                    <p className="text-xs text-gray-600">User ID: {userId}</p>
                </div>
            </header>

            {/* View Selector Tabs */}
            <div className="flex gap-4 mb-6 border-b border-black">
                <button 
                    onClick={() => setView('tasks')} 
                    className={`pb-2 font-semibold transition-all ${view === 'tasks' ? 'border-b-2 border-black text-black' : 'text-gray-500 hover:text-black'}`}
                >
                    <List size={18} className="inline mr-1" /> Daily Tasks & Goals
                </button>
                <button 
                    onClick={() => setView('reports')} 
                    className={`pb-2 font-semibold transition-all ${view === 'reports' ? 'border-b-2 border-black text-black' : 'text-gray-500 hover:text-black'}`}
                >
                    <BarChart size={18} className="inline mr-1" /> Performance Reports
                </button>
            </div>

            {view === 'tasks' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Column 1: Goals */}
                    <div className="lg:col-span-1">
                        <GoalManager />
                    </div>

                    {/* Column 2 & 3: Daily Tasks */}
                    <div className="lg:col-span-2">
                        {/* Day Selector (Updated to use full dates) */}
                        <div className="flex justify-between items-center mb-6 p-2 border-b border-t border-black bg-gray-50">
                            <button onClick={() => navigateDate(-1)} className="p-1 hover:bg-gray-200 rounded-full">
                                <ChevronLeft size={24} />
                            </button>
                            <div className="text-center">
                                <h2 className="text-2xl font-extrabold">{currentDayHeader}</h2>
                                {formatDateKey(currentDate) !== formatDateKey(new Date()) && (
                                    <button 
                                        onClick={() => setCurrentDate(new Date())} 
                                        className="text-xs text-gray-600 underline mt-1 block"
                                    >
                                        (Jump to Today)
                                    </button>
                                )}
                            </div>
                            <button onClick={() => navigateDate(1)} className="p-1 hover:bg-gray-200 rounded-full">
                                <ChevronRight size={24} />
                            </button>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <TaskListSection title="Principal Tasks (Max 3)" tasks={principalTasks} type="principal" />
                            <TaskListSection title="Other Tasks" tasks={otherTasks} type="other" />
                        </div>
                    </div>
                </div>
            )}

            {view === 'reports' && (
                <ReportsDashboard />
            )}
            
            <CompleteTaskModal />
        </div>
    );
}