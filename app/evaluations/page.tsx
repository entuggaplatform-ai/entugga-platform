"use client";

import React, { useState } from 'react';
import {
    Search,
    Plus,
    Star,
    MessageSquare,
    FileText,
    Filter,
    MoreHorizontal,
    User,
    Calendar,
    Hotel,
    TrendingUp,
    Award,
    Clock,
    X,
    Check,
    Download,
    Printer,
    Eye
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { db } from '@/utils/firebase';
import { collection, doc, setDoc, getDocs } from 'firebase/firestore';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';

interface SummaryStat {
    label: string;
    value: string;
    change: string;
    icon: any;
    color: string;
    status?: string;
}

interface AccommodationRating {
    lodgeId: string | null;
    lodgeName: string;
    ratings: number[];
    average: number;
    isAutoFilled?: boolean;
}

interface EvaluationFormData {
    id: string;
    date: string;
    endDate: string;
    guide: string;
    agent: string;
    pax: number;
    guideRating: number;
    accRating: number;
    feedback: string;
    accommodationRatings: AccommodationRating[];
    npsScore?: number; // 0-10 Net Promoter Score for dashboard CSAT
}

interface Guide {
    name: string;
    avgRating: number;
    reviewCount: number;
}


export default function Evaluations() {
    const { notify } = useNotification();
    const [activeTab, setActiveTab] = useState('All Feedback');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentEvaluation, setCurrentEvaluation] = useState<any>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [itineraries, setItineraries] = useState<any[]>([]);
    const [isReportOpen, setIsReportOpen] = useState(false);
    const [reportingEvaluation, setReportingEvaluation] = useState<any>(null);

    const [evaluations, setEvaluations] = useState<any[]>([]);

    const { currentUser } = useAuth();

    React.useEffect(() => {
        // Don't fetch before authentication has settled
        if (!currentUser) {
            setEvaluations([]);
            return;
        }

        const fetchEvals = async () => {
            try {
                const snap = await getDocs(collection(db, "evaluations"));
                const loadedEvals = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setEvaluations(loadedEvals);
            } catch (err) {
                console.error("Error fetching evals", err);
                setEvaluations([]);
            }
        };

        const fetchItins = async () => {
            try {
                const snap = await getDocs(collection(db, "itineraries"));
                setItineraries(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            } catch (err) {
                console.error("Error fetching itineraries", err);
            }
        };

        fetchEvals();
        fetchItins();
    }, [currentUser]);

    const filteredEvaluations = evaluations.filter(evalItem => {
        const lowSearch = searchTerm.toLowerCase();
        const matchesSearch = !searchTerm ||
            evalItem.id?.toLowerCase().includes(lowSearch) ||
            evalItem.guide?.toLowerCase().includes(lowSearch) ||
            evalItem.feedback?.toLowerCase().includes(lowSearch);

        if (!matchesSearch) return false;

        if (activeTab === 'All Feedback') return evalItem.status !== 'ARCHIVED';
        if (activeTab === 'Top Performing') return evalItem.guideRating >= 4.5 && evalItem.status !== 'ARCHIVED';
        if (activeTab === 'Low Performing') return evalItem.guideRating <= 3 && evalItem.status !== 'ARCHIVED';
        if (activeTab === 'Recent') {
            const date = new Date(evalItem.date);
            const now = new Date();
            const diffInDays = (now.getTime() - date.getTime()) / (1000 * 3600 * 24);
            return diffInDays <= 30 && evalItem.status !== 'ARCHIVED';
        }
        if (activeTab === 'Archive') return evalItem.status === 'ARCHIVED';
        return true;
    }).sort((a, b) => {
        if (activeTab === 'Recent') {
            return new Date(b.date).getTime() - new Date(a.date).getTime();
        }
        return 0;
    });

    const guides = React.useMemo(() => {
        const guideStats: Record<string, { total: number, count: number }> = {};
        evaluations.forEach(e => {
            if (!e.guide) return;
            if (!guideStats[e.guide]) guideStats[e.guide] = { total: 0, count: 0 };
            guideStats[e.guide].total += e.guideRating || 0;
            guideStats[e.guide].count += 1;
        });

        const lowSearch = searchTerm.toLowerCase();
        return Object.entries(guideStats)
            .map(([name, stats]): Guide => ({
                name,
                avgRating: parseFloat((stats.total / stats.count).toFixed(1)),
                reviewCount: stats.count
            }))
            .filter(g => !searchTerm || g.name.toLowerCase().includes(lowSearch))
            .sort((a, b) => b.avgRating - a.avgRating);
    }, [evaluations, searchTerm]);

    // Calculate Summary Stats from evaluations state
    const avgGuideRating = evaluations.length > 0 
        ? (evaluations.reduce((sum, e) => sum + (e.guideRating || 0), 0) / evaluations.length).toFixed(1) 
        : '0.0';

    const getTopPerforming = () => {
        if (evaluations.length === 0) return { name: 'None', reviews: 0 };
        const guideStats: Record<string, { total: number, count: number }> = {};
        evaluations.forEach(e => {
            if (!e.guide) return;
            if (!guideStats[e.guide]) guideStats[e.guide] = { total: 0, count: 0 };
            guideStats[e.guide].total += e.guideRating || 0;
            guideStats[e.guide].count += 1;
        });
        
        let bestGuide = 'None';
        let bestAvg = 0;
        let bestCount = 0;

        Object.entries(guideStats).forEach(([name, stats]) => {
            const avg = stats.total / stats.count;
            if (avg > bestAvg || (avg === bestAvg && stats.count > bestCount)) {
                bestAvg = avg;
                bestGuide = name;
                bestCount = stats.count;
            }
        });
        return { name: bestGuide, reviews: bestCount };
    };

    const topPerformer = getTopPerforming();

    const summaryStats: SummaryStat[] = [
        { label: 'Total evaluations', value: evaluations.length.toString(), change: '+12%', icon: FileText, color: '#3b82f6' },
        { label: 'Avg. Guide Rating', value: avgGuideRating, change: parseFloat(avgGuideRating) >= 4.5 ? 'Excellent' : 'Good', icon: Star, color: '#fbbf24' },
        { label: 'Top Performing', value: topPerformer.name, change: `${topPerformer.reviews} reviews`, icon: Award, color: '#10b981' },
    ];


    const tabs = ['All Feedback', 'Top Performing', 'Low Performing', 'Recent', 'Archive'];

    const handleNewEvaluation = () => {
        setCurrentEvaluation(null);
        setIsModalOpen(true);
    };

    const handleManageEvaluation = (evalItem: any) => {
        setCurrentEvaluation(evalItem);
        setIsModalOpen(true);
    };

    const handleSave = async (formData: any) => {
        let updatedEvaluations;
        let evalToSave = { ...formData };
        
        try {
            if (currentEvaluation) {
                // Update existing
                await setDoc(doc(db, "evaluations", currentEvaluation.id), { ...evalToSave, updatedAt: new Date().toISOString() }, { merge: true });
                updatedEvaluations = evaluations.map(e => e.id === currentEvaluation.id ? { ...e, ...evalToSave } : e);
            } else {
                // Add new
                const newId = formData.id || `INQ-${Math.floor(Math.random() * 90000) + 10000}`;
                evalToSave = {
                    ...formData,
                    id: newId,
                    status: 'NEW FEEDBACK',
                    color: '#3b82f6',
                    createdAt: new Date().toISOString(),
                };
                await setDoc(doc(db, "evaluations", newId), evalToSave);
                updatedEvaluations = [evalToSave, ...evaluations];
            }
            setEvaluations(updatedEvaluations);

            // Sync with accommodations in Firestore
            if (formData.accommodationRatings && formData.accommodationRatings.length > 0) {
                const propSnap = await getDocs(collection(db, "properties"));
                const properties = propSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                
                for (const evalRating of formData.accommodationRatings) {
                    const propIdx = properties.findIndex((p: any) => p.id === evalRating.lodgeId);
                    if (propIdx !== -1) {
                        const prop: any = properties[propIdx];
                        const currentReviews = prop.reviews || 0;
                        const currentRating = prop.rating || 0;

                        const newRatingsCount = evalRating.ratings.length;
                        const newRatingsSum = evalRating.ratings.reduce((a: number, b: number) => a + b, 0);

                        const updatedCount = currentReviews + newRatingsCount;
                        const updatedRating = ((currentRating * currentReviews) + newRatingsSum) / updatedCount;

                        await setDoc(doc(db, "properties", prop.id), {
                            ...prop,
                            reviews: updatedCount,
                            rating: parseFloat(updatedRating.toFixed(1))
                        }, { merge: true });
                    }
                }
            }
        } catch (err) {
            console.error("Failed to save evaluation:", err);
        }

        setIsModalOpen(false);
    };

    const handleViewReport = (evalItem: any) => {
        setReportingEvaluation(evalItem);
        setIsReportOpen(true);
    };

    return (
        <div className="evaluations-container">
            <header className="board-header">
                <div className="header-left">
                    <h1>Evaluations Board</h1>
                    <p className="subtitle">Manage safari feedback, guide performance, and guest satisfaction.</p>
                </div>
                <div className="header-right">
                    <div className="search-wrapper">
                        <Search size={18} className="search-icon" />
                        <input 
                            type="text" 
                            placeholder="Search by Trip ID, Guide..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button className="btn-new" onClick={handleNewEvaluation}>
                        <Plus size={18} />
                        <span>New Evaluation</span>
                    </button>
                </div>
            </header>

            <section className="stats-grid">
                {summaryStats.map((stat: SummaryStat, idx) => (
                    <div key={idx} className="stat-card">
                        <div className="stat-header">
                            <div className="stat-icon-wrapper" style={{ backgroundColor: `${stat.color}10` }}>
                                <stat.icon size={20} color={stat.color} />
                            </div>
                            {stat.status ? <span className="stat-badge">{stat.status}</span> : <span className="stat-change">{stat.change}</span>}
                        </div>
                        <div className="stat-body">
                            <span className="stat-value">{stat.value}</span>
                            <span className="stat-label">{stat.label}</span>
                        </div>
                    </div>
                ))}
                <div className="active-filter-card">
                    <div className="filter-header">
                        <span className="filter-title">Active Filter</span>
                        <Filter size={16} />
                    </div>
                    <div className="filter-chips">
                        <span className="chip">May 2025</span>
                        <span className="chip">Kenya</span>
                    </div>
                </div>
            </section>

            <nav className="board-tabs">
                {tabs.map(tab => (
                    <button
                        key={tab}
                        className={`tab-item ${activeTab === tab ? 'active' : ''}`}
                        onClick={() => setActiveTab(tab)}
                    >
                        {tab}
                    </button>
                ))}
            </nav>

            <div className="evaluation-scroll-container">
                <div className="evaluation-list">
                    {filteredEvaluations.length > 0 ? (
                        filteredEvaluations.map((evalItem) => (
                            <div key={evalItem.id} className="eval-card" style={{ borderLeftColor: evalItem.color }}>
                                <div className="eval-main-info">
                                    <div className="eval-id-group">
                                        <span className="eval-status" style={{ color: evalItem.color }}>{evalItem.status} •</span>
                                        <h3 className="eval-id">Trip #{evalItem.id}</h3>
                                        <div className="eval-meta">
                                            <span><Calendar size={14} /> {evalItem.date} {evalItem.endDate ? `- ${evalItem.endDate}` : ''}</span>
                                            <span><User size={14} /> Agent: {evalItem.agent}</span>
                                        </div>
                                    </div>

                                    <div className="eval-pax">
                                        <span className="label">GUESTS</span>
                                        <div className="pax-avatars">
                                            {[...Array(Math.min(evalItem.pax, 3))].map((_, i) => (
                                                <div key={i} className="mini-avatar"><User size={12} /></div>
                                            ))}
                                            {evalItem.pax > 3 && <div className="pax-more">+{evalItem.pax - 3}</div>}
                                        </div>
                                        <span className="total-pax">Total: {evalItem.pax} Pax</span>
                                    </div>

                                    <div className="eval-ratings">
                                        <div className="rating-row">
                                            <span className="label">GUIDE PERFORMANCE</span>
                                            <div className="stars">
                                                {[...Array(5)].map((_, i) => (
                                                    <Star key={i} size={14} fill={i < evalItem.guideRating ? "#fbbf24" : "none"} color={i < evalItem.guideRating ? "#fbbf24" : "#ddd"} />
                                                ))}
                                            </div>
                                            <span className="guide-name">{evalItem.guide}</span>
                                        </div>
                                        <div className="rating-row">
                                            <span className="label">ACCOMMODATION</span>
                                            <div className="stars">
                                                {(() => {
                                                    const rating = evalItem.accommodationRatings?.length > 0 
                                                        ? evalItem.accommodationRatings.reduce((sum: number, item: any) => sum + item.average, 0) / evalItem.accommodationRatings.length
                                                        : evalItem.accRating || 0;
                                                    return [...Array(5)].map((_, i) => (
                                                        <Star key={i} size={14} fill={i < Math.round(rating) ? "#fbbf24" : "none"} color={i < Math.round(rating) ? "#fbbf24" : "#ddd"} />
                                                    ));
                                                })()}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="eval-feedback">
                                        <span className="label">FEEDBACK</span>
                                        <p>"{evalItem.feedback}"</p>
                                    </div>

                                    <div className="eval-actions">
                                        <button className="btn-icon"><MoreHorizontal size={18} /></button>
                                        <div className="action-buttons">
                                            <button className="btn-outline" onClick={() => handleViewReport(evalItem)}>
                                                <FileText size={16} /> Report
                                            </button>
                                            <button className="btn-primary" onClick={() => handleManageEvaluation(evalItem)}>Manage</button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="no-data">
                            <MessageSquare size={48} color="#cbd5e1" />
                            <p>No evaluations found for the selected category.</p>
                        </div>
                    )}
                </div>
            </div>

            <section className="guides-section">
                <div className="section-header">
                    <h2>Our Experts (Guides)</h2>
                    <p>Performance results based on guest feedback</p>
                </div>
                <div className="guide-grid-container">
                    <div className="guide-grid">
                        {guides.map((guide, idx) => (
                            <div key={idx} className="guide-card">
                                <div className="guide-avatar">
                                    <User size={24} color="#1a1c1e" />
                                </div>
                                <div className="guide-info">
                                    <h3>{guide.name}</h3>
                                    <div className="guide-rating">
                                        <div className="stars">
                                            {[...Array(5)].map((_, i) => (
                                                <Star key={i} size={12} fill={i < Math.round(guide.avgRating) ? "#fbbf24" : "none"} color={i < Math.round(guide.avgRating) ? "#fbbf24" : "#ddd"} />
                                            ))}
                                        </div>
                                        <span className="avg-score">{guide.avgRating}</span>
                                    </div>
                                    <span className="review-count">{guide.reviewCount} Reviews</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {isModalOpen && (
                <EvaluationModal
                    evaluation={currentEvaluation}
                    itineraries={itineraries}
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleSave}
                />
            )}

            {isReportOpen && (
                <ReportModal 
                    evaluation={reportingEvaluation} 
                    onClose={() => setIsReportOpen(false)} 
                />
            )}

            <style jsx>{`
                .evaluations-container {
                    color: #1a1c1e;
                    display: flex;
                    flex-direction: column;
                    gap: 2rem;
                }

                .evaluation-scroll-container {
                    max-height: 800px;
                    overflow-y: auto;
                    scrollbar-width: none;
                    -ms-overflow-style: none;
                }
                .evaluation-scroll-container::-webkit-scrollbar {
                    display: none;
                }

                .guides-section {
                    margin-top: 1rem;
                    padding-top: 2rem;
                    border-top: 1px solid #f1f5f9;
                }
                .section-header {
                    margin-bottom: 1.5rem;
                }
                .section-header h2 {
                    font-size: 1.4rem;
                    font-weight: 700;
                    margin-bottom: 0.25rem;
                }
                .section-header p {
                    color: #64748b;
                    font-size: 0.9rem;
                }

                .guide-grid-container {
                    max-height: 500px;
                    overflow-y: auto;
                    scrollbar-width: none;
                    -ms-overflow-style: none;
                }
                .guide-grid-container::-webkit-scrollbar {
                    display: none;
                }

                .guide-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 1.25rem;
                    padding-bottom: 1rem;
                }

                .guide-card {
                    background: #fff;
                    border: 1px solid #f1f5f9;
                    border-radius: 12px;
                    padding: 1.25rem;
                    display: flex;
                    align-items: center;
                    gap: 1rem;
                    transition: all 0.2s;
                }
                .guide-card:hover {
                    box-shadow: 0 4px 12px rgba(0,0,0,0.05);
                    border-color: #e2e8f0;
                }
                .guide-avatar {
                    width: 48px;
                    height: 48px;
                    background: #f8fafc;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .guide-info h3 {
                    font-size: 0.95rem;
                    font-weight: 700;
                    margin: 0;
                }
                .guide-rating {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    margin: 0.25rem 0;
                }
                .avg-score {
                    font-size: 0.85rem;
                    font-weight: 700;
                    color: #1e293b;
                }
                .review-count {
                    font-size: 0.75rem;
                    color: #64748b;
                }

                .board-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 1rem;
                }
                .board-header h1 {
                    font-size: 1.8rem;
                    font-weight: 700;
                    margin-bottom: 0.25rem;
                }
                .subtitle {
                    color: #666;
                    font-size: 0.95rem;
                }
                .header-right {
                    display: flex;
                    gap: 1rem;
                    align-items: center;
                }
                .search-wrapper {
                    position: relative;
                    display: flex;
                    align-items: center;
                }
                .search-icon {
                    position: absolute;
                    left: 12px;
                    color: #999;
                }
                .search-wrapper input {
                    padding: 0.6rem 1rem 0.6rem 2.5rem;
                    border: 1px solid #eee;
                    border-radius: 8px;
                    width: 300px;
                    background: #fff;
                    font-size: 0.9rem;
                    outline: none;
                }
                .btn-new {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    background: #1a1c1e;
                    color: #fff;
                    border: none;
                    padding: 0.6rem 1.2rem;
                    border-radius: 8px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: background 0.2s;
                }
                .btn-new:hover {
                    background: #000000;
                }

                .stats-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 1.5rem;
                }
                .stat-card {
                    background: #fff;
                    border-radius: 12px;
                    padding: 1.25rem;
                    border: 1px solid #f0f0f0;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }
                .stat-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 1rem;
                }
                .stat-icon-wrapper {
                    padding: 8px;
                    border-radius: 8px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .stat-change {
                    font-size: 0.75rem;
                    font-weight: 600;
                    color: #10b981;
                    padding: 2px 8px;
                    background: #ecfdf5;
                    border-radius: 12px;
                }
                .stat-value {
                    display: block;
                    font-size: 1.5rem;
                    font-weight: 700;
                    color: #1a1c1e;
                }
                .stat-label {
                    font-size: 0.85rem;
                    color: #666;
                    font-weight: 500;
                }
                .active-filter-card {
                    background: #f8fafc;
                    border-radius: 12px;
                    padding: 1.25rem;
                    border: 1px dashed #cbd5e1;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    gap: 8px;
                }
                .filter-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    color: #64748b;
                }
                .filter-title {
                    font-size: 0.8rem;
                    font-weight: 700;
                    text-transform: uppercase;
                }
                .filter-chips {
                    display: flex;
                    gap: 6px;
                }
                .chip {
                    padding: 4px 10px;
                    background: #fff;
                    border: 1px solid #e2e8f0;
                    border-radius: 6px;
                    font-size: 0.75rem;
                    font-weight: 600;
                    color: #1e293b;
                }

                .board-tabs {
                    display: flex;
                    gap: 2rem;
                    border-bottom: 1px solid #eee;
                    padding-bottom: 2px;
                }
                .tab-item {
                    background: none;
                    border: none;
                    padding: 0.75rem 0.25rem;
                    font-weight: 600;
                    color: #999;
                    cursor: pointer;
                    position: relative;
                    font-size: 0.9rem;
                    transition: all 0.2s;
                }
                .tab-item.active {
                    color: #1a1c1e;
                }
                .tab-item.active::after {
                    content: '';
                    position: absolute;
                    bottom: -1px;
                    left: 0;
                    right: 0;
                    height: 2px;
                    background: #1a1c1e;
                }

                .evaluation-list {
                    display: flex;
                    flex-direction: column;
                    gap: 1.25rem;
                }
                .eval-card {
                    background: #fff;
                    border-radius: 12px;
                    padding: 1.5rem;
                    border: 1px solid #f0f0f0;
                    border-left: 4px solid #ddd;
                    box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);
                }
                .eval-main-info {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                .eval-id-group {
                    flex: 1.2;
                }
                .eval-status {
                    font-size: 0.7rem;
                    font-weight: 800;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    margin-bottom: 4px;
                    display: block;
                }
                .eval-id {
                    font-size: 1.1rem;
                    font-weight: 700;
                    margin-bottom: 0.5rem;
                }
                .eval-meta {
                    display: flex;
                    gap: 1rem;
                    color: #666;
                    font-size: 0.8rem;
                }
                .eval-meta span {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                }

                .eval-pax {
                    flex: 0.8;
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                    border-right: 1px solid #f0f0f0;
                    padding-right: 2rem;
                }
                .label {
                    font-size: 0.65rem;
                    font-weight: 700;
                    color: #999;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
                .pax-avatars {
                    display: flex;
                    margin-bottom: 2px;
                }
                .mini-avatar, .pax-more {
                    width: 24px;
                    height: 24px;
                    border-radius: 50%;
                    background: #0a3a3a;
                    color: #fff;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border: 2px solid #fff;
                    margin-left: -8px;
                }
                .mini-avatar:first-child { margin-left: 0; }
                .pax-more {
                    font-size: 0.6rem;
                    font-weight: 700;
                    background: #eee;
                    color: #666;
                    border-color: #f0f0f0;
                }
                .total-pax {
                    font-size: 0.75rem;
                    color: #666;
                }

                .eval-ratings {
                    flex: 1.5;
                    border-right: 1px solid #f0f0f0;
                    padding: 0 2rem;
                    display: flex;
                    flex-direction: column;
                    gap: 0.75rem;
                }
                .rating-row {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }
                .stars {
                    display: flex;
                    gap: 2px;
                }
                .guide-name {
                    font-size: 0.8rem;
                    color: #444;
                    font-weight: 500;
                }

                .eval-feedback {
                    flex: 1.5;
                    padding: 0 2rem;
                }
                .eval-feedback p {
                    font-size: 0.85rem;
                    color: #444;
                    font-style: italic;
                    margin-top: 4px;
                    display: -webkit-box;
                    -webkit-line-clamp: 2;
                    -webkit-box-orient: vertical;
                    overflow: hidden;
                }

                .eval-actions {
                    flex: 1.2;
                    display: flex;
                    flex-direction: column;
                    align-items: flex-end;
                    gap: 1rem;
                }
                .btn-icon {
                    background: none;
                    border: none;
                    color: #999;
                    cursor: pointer;
                }
                .action-buttons {
                    display: flex;
                    gap: 8px;
                }
                .btn-outline {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    background: none;
                    border: 1px solid #eee;
                    padding: 0.4rem 0.8rem;
                    border-radius: 6px;
                    font-size: 0.8rem;
                    font-weight: 600;
                    color: #666;
                    cursor: pointer;
                }
                .btn-primary {
                    background: #1a1c1e;
                    color: #fff;
                    border: none;
                    padding: 0.4rem 1rem;
                    border-radius: 6px;
                    font-size: 0.8rem;
                    font-weight: 600;
                    cursor: pointer;
                }
                .no-data {
                    text-align: center;
                    padding: 5rem 0;
                    color: #cbd5e1;
                }
                .no-data p {
                    margin-top: 1rem;
                    font-size: 0.95rem;
                    font-weight: 500;
                }
            `}</style>
        </div>
    );
}

function EvaluationModal({ evaluation, itineraries, onClose, onSave }: any) {
    const { notify } = useNotification();
    const [selectedItineraryId, setSelectedItineraryId] = useState('');
    const [formData, setFormData] = useState<EvaluationFormData>(evaluation ? {
        ...evaluation,
        accommodationRatings: evaluation.accommodationRatings || []
    } : {
        id: '',
        date: new Date().toISOString().split('T')[0],
        endDate: '',
        guide: '',
        agent: 'Sarah J.',
        pax: 1,
        guideRating: 5,
        accRating: 5,
        feedback: '',
        accommodationRatings: [],
        npsScore: 0
    });

    const [availableLodges, setAvailableLodges] = useState<any[]>([]);
    const [selectedLodgeId, setSelectedLodgeId] = useState<string>('');
    const [clientRatingsInput, setClientRatingsInput] = useState<string>('');

    React.useEffect(() => {
        const fetchProperties = async () => {
            try {
                const propSnap = await getDocs(collection(db, "properties"));
                const propsList = propSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setAvailableLodges(propsList);
            } catch (e) {
                console.error("Failed to load lodges", e);
            }
        };
        fetchProperties();
    }, []);

    const handleItinerarySelect = (itineraryId: string) => {
        setSelectedItineraryId(itineraryId);
        if (!itineraryId) return;

        const itin = itineraries.find((i: any) => i.id === itineraryId);
        if (!itin) return;

        let startDateStr = "";
        let endDateStr = "";

        if (itin.dates) {
            const parts = itin.dates.split(' - ');
            if (parts.length > 0) {
                const startD = new Date(parts[0]);
                if (!isNaN(startD.getTime())) {
                    startDateStr = startD.toISOString().split('T')[0];
                }
                if (parts.length > 1) {
                    const endD = new Date(parts[1]);
                    if (!isNaN(endD.getTime())) {
                        endDateStr = endD.toISOString().split('T')[0];
                    }
                }
            }
        }

        const accomEntries: any[] = [];
        if (itin.fullData && itin.fullData.days) {
            const seenLodges = new Set();
            itin.fullData.days.forEach((day: any) => {
                const lodgeName = day.accommodation;
                if (lodgeName && !seenLodges.has(lodgeName) && lodgeName.toLowerCase() !== 'tba') {
                    seenLodges.add(lodgeName);
                    
                    const lodge = availableLodges.find(l => 
                        l.name?.toLowerCase() === lodgeName.toLowerCase() ||
                        lodgeName.toLowerCase().includes(l.name?.toLowerCase()) ||
                        l.name?.toLowerCase().includes(lodgeName.toLowerCase())
                    );
                    
                    accomEntries.push({
                        lodgeId: lodge ? lodge.id : null,
                        lodgeName: lodge ? lodge.name : lodgeName,
                        ratings: [],
                        average: 0,
                        isAutoFilled: true
                    });
                }
            });
        }

        setFormData((prev: EvaluationFormData) => ({
            ...prev,
            id: itin.code || itin.id,
            date: startDateStr || prev.date,
            endDate: endDateStr || prev.endDate,
            guide: itin.mainGuide || itin.assignedGuide || prev.guide,
            pax: parseInt(itin.pax) || prev.pax,
            accommodationRatings: accomEntries
        }));
    };

    const addLodgeEvaluation = () => {
        if (!selectedLodgeId) return;
        const lodge = availableLodges.find(l => l.id.toString() === selectedLodgeId);
        if (!lodge) return;

        const ratingsArray = clientRatingsInput.split(',')
            .map(r => parseInt(r.trim()))
            .filter(r => !isNaN(r) && r >= 1 && r <= 5);

        if (ratingsArray.length === 0) {
            notify("warning", "Please enter valid ratings between 1 and 5 (e.g. 5, 4, 3)");
            return;
        }

        const avg = ratingsArray.reduce((a, b) => a + b, 0) / ratingsArray.length;

        const newEntry = {
            lodgeId: lodge.id,
            lodgeName: lodge.name,
            ratings: ratingsArray,
            average: parseFloat(avg.toFixed(1))
        };

        setFormData({
            ...formData,
            accommodationRatings: [...formData.accommodationRatings, newEntry]
        });

        setSelectedLodgeId('');
        setClientRatingsInput('');
    };

    const removeLodgeEvaluation = (index: number) => {
        const updated = [...formData.accommodationRatings];
        updated.splice(index, 1);
        setFormData({ ...formData, accommodationRatings: updated });
    };

    const handleChange = (e: any) => {
        const { name, value } = e.target;
        if (name === 'pax') {
            const parsed = parseInt(value);
            setFormData({ ...formData, [name]: isNaN(parsed) ? "" : parsed });
        } else {
            setFormData({ ...formData, [name]: value });
        }
    };

    const handleRatingChange = (field: string, rating: number) => {
        setFormData({ ...formData, [field]: rating });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <div className="modal-header">
                    <h2>{evaluation ? `Manage Evaluation #${evaluation.id}` : 'New Evaluation'}</h2>
                    <button className="close-btn" onClick={onClose}><X size={20} /></button>
                </div>
                <form onSubmit={handleSubmit} className="modal-form">
                    <div className="modal-body">
                        <div className="form-grid">
                            <div className="form-group full-width" style={{ marginBottom: '1rem', padding: '1rem', background: '#f0f9ff', borderRadius: '12px', border: '1px solid #bae6fd' }}>
                                <label style={{ color: '#0369a1' }}>Pre-fill from Itinerary</label>
                                <select 
                                    value={selectedItineraryId} 
                                    onChange={(e) => handleItinerarySelect(e.target.value)}
                                    style={{ borderColor: '#7dd3fc' }}
                                >
                                    <option value="">-- Select an Itinerary to set defaults --</option>
                                    {itineraries.map((itin: any) => (
                                        <option key={itin.id} value={itin.id}>{itin.code || itin.id} - {itin.name} ({itin.dates})</option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Trip ID / Code</label>
                                <input
                                    type="text"
                                    name="id"
                                    value={formData.id}
                                    onChange={handleChange}
                                    placeholder="e.g. ESU-101126-P4"
                                    disabled={!!evaluation}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Arrival Date</label>
                                <input
                                    type="date"
                                    name="date"
                                    value={formData.date}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Departure Date</label>
                                <input
                                    type="date"
                                    name="endDate"
                                    value={formData.endDate || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="form-group">
                                <label>Tour Guide</label>
                                <input
                                    type="text"
                                    name="guide"
                                    value={formData.guide}
                                    onChange={handleChange}
                                    list="guides-list"
                                    placeholder="Select or enter guide name"
                                    required
                                />
                                <datalist id="guides-list">
                                    {Array.from(new Set(itineraries.map((i: any) => i.mainGuide || i.assignedGuide).filter(Boolean))).map((name: any) => (
                                        <option key={name} value={name} />
                                    ))}
                                </datalist>
                            </div>
                            <div className="form-group">
                                <label>Pax Count</label>
                                <input
                                    type="number"
                                    name="pax"
                                    value={formData.pax}
                                    onChange={handleChange}
                                    min="1"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Assigned Agent</label>
                                <select name="agent" value={formData.agent} onChange={handleChange}>
                                    <option>Sarah J.</option>
                                    <option>Mike R.</option>
                                    <option>Unassigned</option>
                                </select>
                            </div>
                            <div className="form-group rating-group">
                                <label>Guide Rating</label>
                                <div className="star-picker">
                                    {[1, 2, 3, 4, 5].map(star => (
                                        <button
                                            type="button"
                                            key={star}
                                            onClick={() => handleRatingChange('guideRating', star)}
                                        >
                                            <Star
                                                size={20}
                                                fill={star <= formData.guideRating ? "#fbbf24" : "none"}
                                                color={star <= formData.guideRating ? "#fbbf24" : "#ccc"}
                                            />
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="form-group rating-group">
                                <label>Overall Experience</label>
                                <div className="star-picker">
                                    {[1, 2, 3, 4, 5].map(star => (
                                        <button
                                            type="button"
                                            key={star}
                                            onClick={() => handleRatingChange('accRating', star)}
                                        >
                                            <Star
                                                size={20}
                                                fill={star <= formData.accRating ? "#fbbf24" : "none"}
                                                color={star <= formData.accRating ? "#fbbf24" : "#ccc"}
                                            />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="accommodation-eval-section">
                            <h3 className="section-title">Per-Accommodation Ratings</h3>

                            <div className="add-lodge-eval">
                                <div className="form-group">
                                    <label>Select Lodge / Camp</label>
                                    <select
                                        value={selectedLodgeId}
                                        onChange={(e) => setSelectedLodgeId(e.target.value)}
                                    >
                                        <option value="">-- Choose Accommodation --</option>
                                        {availableLodges.map(lodge => (
                                            <option key={lodge.id} value={lodge.id}>{lodge.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Guest Ratings (e.g. 5, 4, 5)</label>
                                    <input
                                        type="text"
                                        placeholder="Comma separated ratings (1-5)"
                                        value={clientRatingsInput}
                                        onChange={(e) => setClientRatingsInput(e.target.value)}
                                    />
                                </div>
                                <button type="button" className="btn-add-lodge" onClick={addLodgeEvaluation}>Add Lodge</button>
                            </div>

                            <div className="lodge-eval-list">
                                {formData.accommodationRatings.map((item: any, idx: number) => (
                                    <div key={idx} className="lodge-eval-item">
                                        <div className="lodge-info">
                                            <h4>{item.lodgeName}</h4>
                                            <div className="lodge-meta">
                                                <span>{item.ratings.length} Guest Ratings</span>
                                                <span className="avg-badge">Avg: {item.average}</span>
                                            </div>
                                        </div>
                                        <div className="lodge-ratings-visual">
                                            {item.ratings.map((r: number, i: number) => (
                                                <span key={i} className={`mini-rate rate-${r}`}>{r}</span>
                                            ))}
                                        </div>
                                        <button type="button" className="btn-remove" onClick={() => removeLodgeEvaluation(idx)}>
                                            <X size={14} />
                                        </button>
                                    </div>
                                ))}
                                {formData.accommodationRatings.length === 0 && (
                                    <div className="empty-lodges">No specific lodge evaluations added yet.</div>
                                )}
                            </div>
                        </div>

                        <div className="form-group full-width" style={{ marginTop: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '1.5rem' }}>
                            <label>Net Promoter Score (NPS)</label>
                            <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '8px' }}>On a scale of 0-10, how likely is the guest to recommend Entugga Safaris?</p>
                            <div className="nps-picker" style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(score => (
                                    <button
                                        type="button"
                                        key={score}
                                        onClick={() => handleRatingChange('npsScore', score)}
                                        style={{
                                            width: '32px', height: '32px', borderRadius: '4px', 
                                            border: `1px solid ${formData.npsScore === score ? '#0ea5e9' : '#e2e8f0'}`,
                                            background: formData.npsScore === score ? '#e0f2fe' : '#fff',
                                            color: formData.npsScore === score ? '#0369a1' : '#475569',
                                            fontWeight: formData.npsScore === score ? 700 : 500,
                                            cursor: 'pointer', fontSize: '14px'
                                        }}
                                    >
                                        {score}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="form-group full-width" style={{ marginTop: '1.5rem' }}>
                            <label>Guest Feedback</label>
                            <textarea
                                name="feedback"
                                value={formData.feedback}
                                onChange={handleChange}
                                placeholder="Share detailed guest feedback or internal notes..."
                                required
                            ></textarea>
                        </div>
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn-save">
                            <Check size={18} />
                            <span>{evaluation ? 'Update Review' : 'Submit Evaluation'}</span>
                        </button>
                    </div>
                </form>
            </div>
            <style jsx>{`
                .modal-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0,0,0,0.5);
                    display: flex;
                    align-items: flex-start;
                    justify-content: center;
                    z-index: 1000;
                    backdrop-filter: blur(4px);
                    padding: 2rem 1rem;
                    overflow-y: auto;
                }
                .modal-content {
                    background: #fff;
                    width: 100%;
                    max-width: 650px;
                    border-radius: 16px;
                    overflow: hidden;
                    box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04);
                    margin: auto;
                    max-height: calc(100vh - 4rem);
                    display: flex;
                    flex-direction: column;
                }
                .modal-header {
                    padding: 1.5rem 2rem;
                    background: #f8fafc;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    border-bottom: 1px solid #e2e8f0;
                    flex-shrink: 0;
                }
                .modal-header h2 {
                    font-size: 1.25rem;
                    font-weight: 700;
                    color: #0f172a;
                    margin: 0;
                }
                .close-btn {
                    background: none;
                    border: none;
                    color: #64748b;
                    cursor: pointer;
                    padding: 4px;
                    border-radius: 50%;
                }
                .close-btn:hover { background: #f1f5f9; }

                .modal-form { 
                    display: flex;
                    flex-direction: column;
                    overflow: hidden;
                    flex: 1;
                }
                .modal-body {
                    padding: 2rem;
                    overflow-y: auto;
                    flex: 1;
                }
                .form-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 1.5rem;
                }
                .form-group {
                    display: flex;
                    flex-direction: column;
                    gap: 0.5rem;
                }
                .form-group label {
                    font-size: 0.85rem;
                    font-weight: 600;
                    color: #475569;
                }
                .form-group input, .form-group select, .form-group textarea {
                    padding: 0.75rem;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 0.9rem;
                    outline: none;
                    transition: border-color 0.2s;
                }
                .form-group input:focus, .form-group select:focus, .form-group textarea:focus {
                    border-color: #1a1c1e;
                }
                .full-width {
                    grid-column: 1 / -1;
                }
                .form-group textarea { height: 120px; resize: none; }

                .star-picker {
                    display: flex;
                    gap: 8px;
                }
                .star-picker button {
                    background: none;
                    border: none;
                    cursor: pointer;
                    padding: 0;
                    transition: transform 0.1s;
                }
                .star-picker button:hover { transform: scale(1.1); }

                .accommodation-eval-section {
                    margin-top: 2rem;
                    padding-top: 2rem;
                    border-top: 1px solid #e2e8f0;
                }
                .section-title {
                    font-size: 1rem;
                    font-weight: 700;
                    margin-bottom: 1.25rem;
                    color: #0f172a;
                }
                .add-lodge-eval {
                    display: grid;
                    grid-template-columns: 1fr 1fr auto;
                    gap: 1rem;
                    align-items: flex-end;
                    background: #f8fafc;
                    padding: 1rem;
                    border-radius: 12px;
                    border: 1px solid #e2e8f0;
                    margin-bottom: 1.5rem;
                }
                .btn-add-lodge {
                    background: #0f172a;
                    color: white;
                    border: none;
                    padding: 0.75rem 1.25rem;
                    border-radius: 8px;
                    font-weight: 600;
                    cursor: pointer;
                }
                .lodge-eval-list {
                    display: flex;
                    flex-direction: column;
                    gap: 0.75rem;
                }
                .lodge-eval-item {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 1rem;
                    background: #fff;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                }
                .lodge-info h4 {
                    font-size: 0.95rem;
                    font-weight: 600;
                    margin: 0 0 0.25rem 0;
                }
                .lodge-meta {
                    display: flex;
                    gap: 1rem;
                    font-size: 0.8rem;
                    color: #64748b;
                }
                .avg-badge {
                    background: #fef3c7;
                    color: #92400e;
                    padding: 1px 8px;
                    border-radius: 4px;
                    font-weight: 700;
                }
                .lodge-ratings-visual {
                    display: flex;
                    gap: 4px;
                    flex: 1;
                    justify-content: center;
                }
                .mini-rate {
                    width: 20px;
                    height: 20px;
                    border-radius: 4px;
                    font-size: 0.75rem;
                    font-weight: 800;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                }
                .rate-5 { background: #10b981; }
                .rate-4 { background: #34d399; }
                .rate-3 { background: #fbbf24; }
                .rate-2 { background: #f87171; }
                .rate-1 { background: #ef4444; }
                .btn-remove {
                    background: none;
                    border: none;
                    color: #94a3b8;
                    cursor: pointer;
                    padding: 4px;
                }
                .empty-lodges {
                    text-align: center;
                    padding: 2rem;
                    color: #94a3b8;
                    font-size: 0.9rem;
                    font-style: italic;
                    background: #f8fafc;
                    border-radius: 12px;
                    border: 1px dashed #e2e8f0;
                }

                .modal-footer {
                    padding: 1.5rem 2rem;
                    background: #f8fafc;
                    display: flex;
                    justify-content: flex-end;
                    gap: 1rem;
                    border-top: 1px solid #e2e8f0;
                    flex-shrink: 0;
                }
                .btn-cancel {
                    background: #f1f5f9;
                    color: #475569;
                    border: none;
                    padding: 0.75rem 1.5rem;
                    border-radius: 8px;
                    font-weight: 600;
                    cursor: pointer;
                }
                .btn-save {
                    background: #1a1c1e;
                    color: #fff;
                    border: none;
                    padding: 0.75rem 1.75rem;
                    border-radius: 8px;
                    font-weight: 700;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    cursor: pointer;
                    transition: background 0.2s;
                }
                .btn-save:hover { background: #000000; }
            `}</style>
        </div>
    );
}

function ReportModal({ evaluation, onClose }: any) {
    const reportRef = React.useRef<HTMLDivElement>(null);
    const [isGenerating, setIsGenerating] = useState(false);

    const handleDownload = async () => {
        if (!reportRef.current) return;
        setIsGenerating(true);
        
        try {
            const canvas = await html2canvas(reportRef.current, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff'
            });
            
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });
            
            const imgProps = pdf.getImageProperties(imgData);
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
            
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`Evaluation-Report-${evaluation.id}.pdf`);
        } catch (error) {
            console.error('PDF generation failed:', error);
        } finally {
            setIsGenerating(false);
        }
    };

    if (!evaluation) return null;

    const calculatedAccRating = evaluation.accommodationRatings?.length > 0 
        ? parseFloat((evaluation.accommodationRatings.reduce((sum: number, item: any) => sum + item.average, 0) / evaluation.accommodationRatings.length).toFixed(1))
        : evaluation.accRating || 0;

    return (
        <div className="modal-overlay">
            <div className="modal-content report-modal">
                <div className="modal-header">
                    <div className="header-info">
                        <h2>Evaluation Report</h2>
                        <span className="subtitle">Trip ID: #{evaluation.id}</span>
                    </div>
                    <div className="header-actions">
                        <button className="btn-save" onClick={handleDownload} disabled={isGenerating}>
                            {isGenerating ? <div className="spinner" /> : <Download size={18} />}
                            <span>{isGenerating ? 'Generating...' : 'Download PDF'}</span>
                        </button>
                        <button className="close-btn" onClick={onClose}><X size={20} /></button>
                    </div>
                </div>
                
                <div className="modal-body printable-area" ref={reportRef}>
                    <div className="report-container">
                        {/* Report Header */}
                        <div className="report-header">
                            <div className="branding">
                                <img src="/images/logo.png" alt="Entugga Safaris" className="report-logo" />
                                <div className="company-info">
                                    <h3>Entugga Safaris</h3>
                                    <p>Official Evaluation Report</p>
                                </div>
                            </div>
                            <div className="report-meta">
                                <div className="meta-item">
                                    <span className="label">Generated On:</span>
                                    <span className="value">{new Date().toLocaleDateString()}</span>
                                </div>
                                <div className="meta-item">
                                    <span className="label">Status:</span>
                                    <span className="value status-pill" style={{ backgroundColor: `${evaluation.color}20`, color: evaluation.color }}>
                                        {evaluation.status}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <hr className="divider" />

                        {/* Trip Details Section */}
                        <div className="report-section">
                            <h4 className="section-title">Trip Overview</h4>
                            <div className="info-grid">
                                <div className="info-box">
                                    <span className="label">Tour Guide</span>
                                    <span className="value">{evaluation.guide}</span>
                                </div>
                                <div className="info-box">
                                    <span className="label">Assigned Agent</span>
                                    <span className="value">{evaluation.agent}</span>
                                </div>
                                <div className="info-box">
                                    <span className="label">Guest Count</span>
                                    <span className="value">{evaluation.pax} Guests</span>
                                </div>
                                <div className="info-box">
                                    <span className="label">Travel Period</span>
                                    <span className="value">{evaluation.date} {evaluation.endDate ? `to ${evaluation.endDate}` : ''}</span>
                                </div>
                            </div>
                        </div>

                        {/* Performance Ratings Section */}
                        <div className="report-section">
                            <h4 className="section-title">Key Performance Indicators</h4>
                            <div className="metrics-grid">
                                <div className="metric-card">
                                    <div className="metric-header">
                                        <Star size={18} color="#fbbf24" fill="#fbbf24" />
                                        <span>Guide Performance</span>
                                    </div>
                                    <div className="metric-value">
                                        <span className="score">{evaluation.guideRating}</span>
                                        <span className="max-score">/ 5.0</span>
                                    </div>
                                    <div className="stars-row">
                                        {[...Array(5)].map((_, i) => (
                                            <Star key={i} size={14} fill={i < evaluation.guideRating ? "#fbbf24" : "none"} color={i < evaluation.guideRating ? "#fbbf24" : "#ddd"} />
                                        ))}
                                    </div>
                                </div>
                                <div className="metric-card">
                                    <div className="metric-header">
                                        <Hotel size={18} color="#3b82f6" fill="#3b82f6" />
                                        <span>Accommodation Exp.</span>
                                    </div>
                                    <div className="metric-value">
                                        <span className="score">{calculatedAccRating}</span>
                                        <span className="max-score">/ 5.0</span>
                                    </div>
                                    <div className="stars-row">
                                        {[...Array(5)].map((_, i) => (
                                            <Star key={i} size={14} fill={i < Math.round(calculatedAccRating) ? "#fbbf24" : "none"} color={i < Math.round(calculatedAccRating) ? "#fbbf24" : "#ddd"} />
                                        ))}
                                    </div>
                                </div>
                                <div className="metric-card highlight">
                                    <div className="metric-header">
                                        <TrendingUp size={18} color="#10b981" />
                                        <span>NPS Score</span>
                                    </div>
                                    <div className="metric-value">
                                        <span className="score">{evaluation.npsScore || 'N/A'}</span>
                                        <span className="max-score">/ 10</span>
                                    </div>
                                    <div className="nps-gauge">
                                        <div className="nps-bar-bg">
                                            <div className="nps-bar-fill" style={{ width: `${(evaluation.npsScore || 0) * 10}%`, backgroundColor: (evaluation.npsScore || 0) >= 9 ? '#10b981' : (evaluation.npsScore || 0) >= 7 ? '#fbbf24' : '#ef4444' }}></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Accommodation Breakdown */}
                        {evaluation.accommodationRatings && evaluation.accommodationRatings.length > 0 && (
                            <div className="report-section">
                                <h4 className="section-title">Accommodation Breakdown</h4>
                                <div className="lodge-table">
                                    <div className="table-header">
                                        <span>Lodge / Camp Name</span>
                                        <span>Guest Feedbacks</span>
                                        <span className="text-right">Average Score</span>
                                    </div>
                                    {evaluation.accommodationRatings.map((item: any, idx: number) => (
                                        <div key={idx} className="table-row">
                                            <span className="lodge-name">{item.lodgeName}</span>
                                            <div className="mini-ratings">
                                                {item.ratings.map((r: number, i: number) => (
                                                    <span key={i} className={`mini-pill rate-${r}`}>{r}</span>
                                                ))}
                                            </div>
                                            <span className="lodge-avg">{item.average}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Guest Feedback Section */}
                        <div className="report-section">
                            <h4 className="section-title">Guest Testimony & Verified Feedback</h4>
                            <div className="feedback-document">
                                <MessageSquare size={24} className="quote-icon" />
                                <p className="feedback-text">{evaluation.feedback}</p>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="report-footer">
                            <p>This report was generated by the Entugga Safaris Management System.</p>
                            <p>© {new Date().getFullYear()} Entugga Safaris Limited. All rights reserved.</p>
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .report-modal {
                    max-width: 800px;
                }
                .header-info h2 { margin: 0; }
                .header-info .subtitle { color: #64748b; font-size: 0.9rem; font-weight: 500; }
                .header-actions { display: flex; gap: 1rem; align-items: center; }
                .header-actions .btn-save { background: #000000; }
                .header-actions .close-btn { color: #000000; background: none; border: none; cursor: pointer; padding: 4px; border-radius: 50%; }
                .header-actions .close-btn:hover { background: #f1f5f9; }

                .printable-area {
                    background: #f1f5f9;
                }

                .report-container {
                    background: #fff;
                    width: 100%;
                    padding: 40px;
                    box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
                    min-height: 100%;
                }

                .report-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 2rem;
                }
                .branding { display: flex; align-items: center; gap: 1.5rem; }
                .report-logo { height: 60px; object-fit: contain; }
                .company-info h3 { margin: 0; font-size: 1.4rem; font-weight: 800; color: #1a1c1e; }
                .company-info p { margin: 0; color: #64748b; font-size: 0.9rem; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; }

                .report-meta { text-align: right; }
                .meta-item { display: flex; gap: 0.5rem; justify-content: flex-end; align-items: center; margin-bottom: 0.25rem; }
                .meta-item .label { font-size: 0.8rem; color: #64748b; font-weight: 600; }
                .meta-item .value { font-size: 0.85rem; font-weight: 700; color: #1e293b; }
                .status-pill { padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; text-transform: uppercase; }

                .divider { border: none; border-top: 2px solid #f1f5f9; margin: 2rem 0; }

                .report-section { margin-bottom: 2.5rem; }
                .section-title {
                    font-size: 1rem;
                    font-weight: 800;
                    color: #1e293b;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    margin-bottom: 1.25rem;
                    padding-bottom: 8px;
                    border-bottom: 2px solid #3b82f630;
                    display: inline-block;
                }

                .info-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 1.5rem;
                }
                .info-box {
                    background: #f8fafc;
                    padding: 1rem;
                    border-radius: 8px;
                    border: 1px solid #e2e8f0;
                }
                .info-box .label { font-size: 0.75rem; color: #64748b; font-weight: 600; display: block; margin-bottom: 4px; }
                .info-box .value { font-size: 0.9rem; font-weight: 700; color: #1e293b; }

                .metrics-grid {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 1.5rem;
                }
                .metric-card {
                    padding: 1.5rem;
                    border-radius: 12px;
                    background: #fff;
                    border: 1px solid #e2e8f0;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    text-align: center;
                }
                .metric-card.highlight { background: #f0f9ff; border-color: #bae6fd; }
                .metric-header { display: flex; align-items: center; gap: 8px; color: #64748b; font-size: 0.85rem; font-weight: 700; margin-bottom: 1rem; }
                .metric-value { margin-bottom: 0.5rem; }
                .metric-value .score { font-size: 2.25rem; font-weight: 800; color: #1e293b; }
                .metric-value .max-score { font-size: 1rem; color: #94a3b8; font-weight: 600; }
                .stars-row { display: flex; gap: 4px; }

                .nps-gauge { width: 100%; max-width: 150px; margin-top: 8px; }
                .nps-bar-bg { height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; }
                .nps-bar-fill { height: 100%; transition: width 0.3s ease; }

                .lodge-table { border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; }
                .table-header { display: grid; grid-template-columns: 2fr 1fr 1fr; padding: 12px 20px; background: #f8fafc; font-size: 0.8rem; font-weight: 800; color: #64748b; text-transform: uppercase; }
                .table-row { display: grid; grid-template-columns: 2fr 1fr 1fr; padding: 16px 20px; border-top: 1px solid #f1f5f9; align-items: center; }
                .lodge-name { font-weight: 700; color: #1e293b; font-size: 0.95rem; }
                .mini-ratings { display: flex; gap: 4px; }
                .mini-pill { width: 22px; height: 22px; border-radius: 50%; font-size: 0.75rem; font-weight: 800; display: flex; align-items: center; justify-content: center; color: #fff; }
                .rate-5 { background: #10b981; }
                .rate-4 { background: #34d399; }
                .rate-3 { background: #fbbf24; }
                .rate-2 { background: #f87171; }
                .rate-1 { background: #ef4444; }
                .text-right { text-align: right; }
                .lodge-avg { text-align: right; font-weight: 800; color: #1e293b; }

                .feedback-document {
                    background: #fff9f0;
                    padding: 2rem;
                    border-radius: 12px;
                    border: 1px dashed #fed7aa;
                    position: relative;
                }
                .quote-icon { color: #f97316; opacity: 0.2; margin-bottom: 1rem; }
                .feedback-text { font-size: 1.1rem; line-height: 1.6; color: #431407; font-style: italic; position: relative; z-index: 1; }

                .report-footer {
                    margin-top: 4rem;
                    padding-top: 2rem;
                    border-top: 1px solid #f1f5f9;
                    text-align: center;
                }
                .report-footer p { font-size: 0.75rem; color: #94a3b8; margin: 4px 0; font-weight: 500; }

                .spinner {
                    width: 16px;
                    height: 16px;
                    border: 2px solid #ffffff30;
                    border-top-color: #fff;
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

                @media print {
                    .modal-header, .header-actions { display: none !important; }
                    .modal-overlay { background: #fff !important; padding: 0 !important; }
                    .modal-content { box-shadow: none !important; border: none !important; max-width: 100% !important; height: auto !important; }
                    .report-container { padding: 0 !important; box-shadow: none !important; }
                }
            `}</style>
        </div>
    );
}
