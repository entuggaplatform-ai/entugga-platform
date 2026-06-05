"use client";

import React, { useState, useEffect } from 'react';
import { db, storage } from '../../utils/firebase';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';
import { collection, getDocs, getDocsFromServer, onSnapshot, setDoc, doc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import CachedImage from '@/components/common/CachedImage';
import {
    Search,
    Plus,
    Star,
    Filter,
    MapPin,
    ChevronDown,
    Heart,
    ChevronRight,
    TrendingUp,
    Map,
    Award,
    Bed,
    User,
    X,
    Check
} from 'lucide-react';

interface Property {
    id: string;
    name: string;
    location: string;
    price: number;
    rating: number;
    reviews: number;
    tag: string;
    image: string;
    bg: string;
}

export default function Accommodation() {
    const { notify } = useNotification();
    const [searchTerm, setSearchTerm] = useState('');

    const [properties, setProperties] = useState<Property[]>([]);
    const [evaluations, setEvaluations] = useState<any[]>([]);
    const [liveItineraries, setLiveItineraries] = useState<any[]>([]);

    const [loadingProps, setLoadingProps] = useState(true);

    const { currentUser, loading: authLoading } = useAuth();

    useEffect(() => {
        if (authLoading) return;
        if (!currentUser) {
            // Not logged in — clear everything, don't show cached data
            setProperties([]);
            setEvaluations([]);
            setLiveItineraries([]);
            setLoadingProps(false);
            return;
        }

        let cancelled = false;

        const fetchFromServer = async () => {
            setLoadingProps(true);
            // Reset state first so no old data ever shows
            setProperties([]);
            setEvaluations([]);
            setLiveItineraries([]);

            try {
                // getDocsFromServer ALWAYS hits the network — never reads from IndexedDB cache
                const [propSnap, evalSnap, itinSnap] = await Promise.all([
                    getDocsFromServer(collection(db, "properties")),
                    getDocsFromServer(collection(db, "evaluations")),
                    getDocsFromServer(collection(db, "itineraries")),
                ]);

                if (cancelled) return;

                setProperties(propSnap.docs.map(d => ({ id: d.id, ...d.data() } as Property)));
                setEvaluations(evalSnap.docs.map(d => ({ id: d.id, ...d.data() })));
                setLiveItineraries(itinSnap.docs.map(d => ({ id: d.id, ...d.data() })));
            } catch (error) {
                console.error("Error fetching from server:", error);
            } finally {
                if (!cancelled) setLoadingProps(false);
            }
        };

        fetchFromServer();
        return () => { cancelled = true; };
    }, [currentUser, authLoading]);


    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedProperty, setSelectedProperty] = useState<any>(null);
    const [viewAllItineraries, setViewAllItineraries] = useState(false);

    // Filter States
    const [filters, setFilters] = useState({
        location: 'All',
        priceRange: 'All',
        starRating: 'All',
        propertyType: 'All',
        label: 'All'
    });

    const handleAddProperty = async (newProperty: any) => {
        const docId = Date.now().toString();
        const property = {
            ...newProperty,
            id: docId,
            reviews: 0,
            rating: 5.0,
            image: newProperty.image,
            bg: '#111' // Default dark bg for new tags
        };
        try {
            await setDoc(doc(db, "properties", docId), property);
            setProperties((prev: any[]) => [property, ...prev]);
            setIsModalOpen(false);
        } catch (error) {
            console.error("Error saving property:", error);
        }
    };

    const handleCardClick = (property: any) => {
        setSelectedProperty(property);
    };

    const filteredProperties = properties.filter(prop => {
        const matchSearch = prop.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           prop.location.toLowerCase().includes(searchTerm.toLowerCase());
        const matchLocation = filters.location === 'All' || prop.location.includes(filters.location);
        
        let matchPrice = true;
        if (filters.priceRange !== 'All') {
            const [min, max] = filters.priceRange.split('-').map(Number);
            if (max) matchPrice = prop.price >= min && prop.price <= max;
            else matchPrice = prop.price >= min;
        }

        const matchRating = filters.starRating === 'All' || Math.floor(prop.rating) >= Number(filters.starRating);
        
        // Property Type Logic (High, Mid, Low based on price thresholds if not explicitly tagged)
        let matchType = true;
        if (filters.propertyType !== 'All') {
            if (filters.propertyType === 'High Range') matchType = prop.price > 600;
            if (filters.propertyType === 'Mid Range') matchType = prop.price >= 350 && prop.price <= 600;
            if (filters.propertyType === 'Low Range') matchType = prop.price < 350;
        }

        const matchLabel = filters.label === 'All' || prop.tag.replace('-', ' ').toLowerCase() === filters.label.toLowerCase();

        return matchSearch && matchLocation && matchPrice && matchRating && matchType && matchLabel;
    });

    // Real-time aggregates or Mock for now (will implement real hook later)
    // Calculate Real Aggregates
    const avgRating = evaluations.length > 0 
        ? (evaluations.reduce((acc, curr) => acc + (curr.overallRating || 0), 0) / evaluations.length).toFixed(1) 
        : '4.8';
    
    // Most booked region logic (simplified)
    const regionCounts: Record<string, number> = {};
    properties.forEach(p => {
        regionCounts[p.location.split(',')[0]] = (regionCounts[p.location.split(',')[0]] || 0) + 1;
    });
    const mostBookedRegion = Object.entries(regionCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Okavango Delta';

    const reviewStats = [
        { label: 'Average Rating', value: `${avgRating} / 5.0`, icon: Star, color: '#fbbf24' },
        { label: 'Most Booked Region', value: mostBookedRegion, icon: Map, color: '#10b981' },
        { label: 'Top Rated Property', value: properties.sort((a,b) => b.rating - a.rating)[0]?.name || 'Singita Grumeti', icon: Award, color: '#8b5cf6' },
    ];

    const displayItineraries = viewAllItineraries ? liveItineraries.slice(0, 10) : liveItineraries.slice(0, 3);

    return (
        <div className="accommodation-container">
            <header className="board-header">
                <div className="header-left">
                    <h1>Property Listings</h1>
                    <p className="subtitle">Manage and review your curated safari accommodations.</p>
                </div>
                <div className="header-right">
                    <button className="btn-filter">
                        <Filter size={18} />
                        <span>Filter</span>
                    </button>
                    <button className="btn-add" style={{ background: '#000' }} onClick={() => setIsModalOpen(true)}>
                        <Plus size={18} />
                        <span>Add Property</span>
                    </button>
                </div>
            </header>

            <div className="filter-bar">
                <div className="filter-group">
                    <select value={filters.location} onChange={(e) => setFilters({...filters, location: e.target.value})}>
                        <option value="All">All Locations</option>
                        <option value="Botswana">Botswana</option>
                        <option value="Kenya">Kenya</option>
                        <option value="Tanzania">Tanzania</option>
                        <option value="Uganda">Uganda</option>
                    </select>
                </div>
                <div className="filter-group">
                    <select value={filters.priceRange} onChange={(e) => setFilters({...filters, priceRange: e.target.value})}>
                        <option value="All">Any Price</option>
                        <option value="0-300">$0 - $300</option>
                        <option value="300-600">$300 - $600</option>
                        <option value="600-1000">$600 - $1000</option>
                        <option value="1000">Above $1000</option>
                    </select>
                </div>
                <div className="filter-group">
                    <select value={filters.starRating} onChange={(e) => setFilters({...filters, starRating: e.target.value})}>
                        <option value="All">Any Rating</option>
                        <option value="5">5 Stars</option>
                        <option value="4">4+ Stars</option>
                        <option value="3">3+ Stars</option>
                    </select>
                </div>
                <div className="filter-group">
                    <select value={filters.propertyType} onChange={(e) => setFilters({...filters, propertyType: e.target.value})}>
                        <option value="All">Any Type</option>
                        <option value="High Range">High Range</option>
                        <option value="Mid Range">Mid Range</option>
                        <option value="Low Range">Low Range</option>
                    </select>
                </div>
                <div className="filter-group">
                    <select value={filters.label} onChange={(e) => setFilters({...filters, label: e.target.value})}>
                        <option value="All">Any Label</option>
                        <option value="Top Rated">Top Rated</option>
                        <option value="High Value">High Value</option>
                        <option value="Eco Friendly">Eco-friendly</option>
                        <option value="Unique Stay">Unique Stay</option>
                        <option value="Ultra Luxury">Ultra Luxury</option>
                    </select>
                </div>
            </div>

            <div className="main-content">
                <section className="property-grid">
                    {filteredProperties.map(prop => (
                        <div key={prop.id} className="property-card" onClick={() => handleCardClick(prop)}>
                            <div className="card-image-wrapper">
                                <CachedImage src={prop.image} alt={prop.name} />
                                <span className="card-tag" style={{ backgroundColor: prop.bg }}>{prop.tag}</span>
                                <button className="btn-wishlist"><Heart size={18} /></button>
                                <div className="host-avatar-overlay">
                                    <div className="avatar-circle"><User size={24} color="#64748b" /></div>
                                </div>
                            </div>
                            <div className="card-body">
                                <div className="card-header">
                                    <div className="name-loc">
                                        <h3>{prop.name}</h3>
                                        <div className="location">
                                            <span>{prop.location}</span>
                                        </div>
                                    </div>
                                    <div className="rating">
                                        <Star size={12} fill="#222" color="#222" />
                                        <span className="rating-val">{prop.rating}</span>
                                    </div>
                                </div>
                                <div className="card-info">
                                    <span className="reviews">{prop.reviews} client reviews</span>
                                    <div className="price-line">
                                        <span className="price">${prop.price}</span>
                                        <span className="per-night"> night</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </section>

                <aside className="sidebar">
                    <div className="side-card review-aggregation">
                        <h3>REVIEW AGGREGATION</h3>
                        <div className="stat-items">
                            {reviewStats.map((stat, i) => (
                                <div key={i} className="stat-item">
                                    <div className="stat-icon" style={{ backgroundColor: `${stat.color}10` }}>
                                        <stat.icon size={18} color={stat.color} />
                                    </div>
                                    <div className="stat-info">
                                        <span className="stat-label">{stat.label}</span>
                                        <span className="stat-value">{stat.value}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="side-card linked-itineraries">
                        <h3>LINKED ITINERARIES</h3>
                        <div className="itin-list" style={{ maxHeight: viewAllItineraries ? '400px' : 'auto', overflowY: 'auto' }}>
                            {displayItineraries.map((itin, i) => (
                                <div key={i} className="itin-item">
                                    <img src={itin.image} alt={itin.name} />
                                    <div className="itin-info">
                                        <span className="itin-name">{itin.name}</span>
                                        <span className="itin-details">{itin.days} Days • {itin.region}</span>
                                    </div>
                                    <ChevronRight size={16} color="#ccc" />
                                </div>
                            ))}
                        </div>
                        <button className="btn-view-all" onClick={() => setViewAllItineraries(!viewAllItineraries)}>
                            {viewAllItineraries ? 'Show Less' : 'View All Itineraries'}
                        </button>
                    </div>
                </aside>
            </div>

            {isModalOpen && (
                <PropertyModal
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleAddProperty}
                />
            )}

            {selectedProperty && (
                <PropertyDetailModal
                    property={selectedProperty}
                    onClose={() => setSelectedProperty(null)}
                />
            )}

            <style jsx>{`
                .accommodation-container {
                    color: #222222;
                    max-width: 1440px;
                    margin: 0 auto;
                }

                /* Header */
                .board-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 2rem;
                }
                .board-header h1 {
                    font-size: 1.8rem;
                    font-weight: 700;
                    margin-bottom: 0.25rem;
                }
                .subtitle {
                    color: #717171;
                    font-size: 0.95rem;
                }
                .header-right {
                    display: flex;
                    gap: 0.75rem;
                }
                .btn-filter, .btn-add {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    padding: 0.6rem 1.2rem;
                    border-radius: 8px;
                    font-weight: 600;
                    font-size: 0.9rem;
                    cursor: pointer;
                    transition: all 0.2s;
                    border: 1px solid #dddddd;
                }
                .btn-filter {
                    background: #fff;
                    color: #222;
                }
                .btn-add {
                    background: #ff385c;
                    color: #fff;
                    border: none;
                }
                .btn-add:hover { background: #e31c5f; }

                .filter-bar {
                    display: flex;
                    gap: 0.75rem;
                    margin-bottom: 2rem;
                    overflow-x: auto;
                    padding-bottom: 8px;
                    scrollbar-width: none;
                }
                .filter-bar::-webkit-scrollbar { display: none; }
                
                .filter-group select {
                    padding: 0.5rem 1rem;
                    background: #fff;
                    border: 1px solid #e0e0e0;
                    border-radius: 20px;
                    font-size: 0.8rem;
                    font-weight: 500;
                    color: #444;
                    cursor: pointer;
                    outline: none;
                    appearance: none;
                }
                .filter-group select:hover { border-color: #222; }

                /* Layout */
                .main-content {
                    display: grid;
                    grid-template-columns: 1fr 300px;
                    gap: 2.5rem;
                }

                /* Property Grid */
                .property-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
                    gap: 24px;
                }
                .property-card {
                    cursor: pointer;
                    transition: transform 0.2s;
                }

                .card-image-wrapper {
                    position: relative;
                    aspect-ratio: 20/19;
                    border-radius: 12px;
                    overflow: hidden;
                    margin-bottom: 12px;
                    background: #eee;
                }
                .card-image-wrapper img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    object-position: center center;
                    image-rendering: auto;
                }
                .card-tag {
                    position: absolute;
                    top: 10px;
                    left: 10px;
                    padding: 3px 10px;
                    border-radius: 12px;
                    color: #fff;
                    font-size: 0.65rem;
                    font-weight: 800;
                    letter-spacing: 0.5px;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                }
                .btn-wishlist {
                    position: absolute;
                    top: 10px;
                    right: 10px;
                    color: white;
                    opacity: 0.8;
                    cursor: pointer;
                    transition: opacity 0.2s;
                }
                .btn-wishlist:hover { opacity: 1; }

                .host-avatar-overlay {
                    position: absolute;
                    bottom: 10px;
                    right: 10px;
                    width: 32px;
                    height: 32px;
                    border-radius: 50%;
                    border: 2px solid white;
                    background: #f1f5f9;
                    overflow: hidden;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                }

                .card-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 2px;
                }
                .name-loc h3 {
                    font-size: 0.95rem;
                    font-weight: 600;
                    color: #222;
                }
                .location {
                    color: #717171;
                    font-size: 0.9rem;
                    font-weight: 400;
                }
                .rating {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 0.9rem;
                    font-weight: 500;
                }

                .card-info {
                    display: flex;
                    flex-direction: column;
                    gap: 2px;
                }
                .reviews {
                    font-size: 0.85rem;
                    color: #717171;
                }
                .price-line {
                    margin-top: 4px;
                    font-size: 0.95rem;
                }
                .price {
                    font-weight: 600;
                    color: #222;
                }
                .per-night {
                    font-size: 0.95rem;
                    color: #222;
                    font-weight: 400;
                }

                /* Sidebar */
                .sidebar {
                    display: flex;
                    flex-direction: column;
                    gap: 1.5rem;
                }
                .side-card {
                    background: #fff;
                    border-radius: 12px;
                    padding: 1.25rem;
                    border: 1px solid #eee;
                }
                .side-card h3 {
                    font-size: 0.7rem;
                    font-weight: 700;
                    color: #94a3b8;
                    margin-bottom: 1.25rem;
                    letter-spacing: 1px;
                }

                .stat-items {
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                }
                .stat-item {
                    display: flex;
                    align-items: center;
                    gap: 1rem;
                }
                .stat-icon {
                    width: 36px;
                    height: 36px;
                    border-radius: 8px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .stat-label {
                    font-size: 0.7rem;
                    color: #717171;
                }
                .stat-value {
                    font-size: 0.9rem;
                    font-weight: 700;
                    color: #222;
                }

                .itin-list {
                    display: flex;
                    flex-direction: column;
                    gap: 0.85rem;
                    margin-bottom: 1.25rem;
                    scrollbar-width: none;
                }
                .itin-list::-webkit-scrollbar { display: none; }
                .itin-item {
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    cursor: pointer;
                }
                .itin-item img {
                    width: 36px;
                    height: 36px;
                    border-radius: 6px;
                    object-fit: cover;
                }
                .itin-name {
                    font-size: 0.8rem;
                    font-weight: 600;
                    color: #222;
                }
                .itin-details {
                    font-size: 0.7rem;
                    color: #717171;
                }

                .btn-view-all {
                    width: 100%;
                    background: transparent;
                    border: 1px solid #e0e0e0;
                    padding: 0.5rem;
                    border-radius: 8px;
                    color: #222;
                    font-weight: 600;
                    font-size: 0.8rem;
                    cursor: pointer;
                    transition: background 0.2s;
                }
                .btn-view-all:hover { background: #f7f7f7; }
            `}</style>
        </div>
    );
}

function PropertyDetailModal({ property, onClose }: any) {
    const { notify } = useNotification();
    const [scrollOffset, setScrollOffset] = useState(0);

    const handleScroll = (e: any) => {
        setScrollOffset(e.target.scrollTop);
    };

    const handleDownloadPDF = async () => {
        const { jsPDF } = await import('jspdf');
        const html2canvas = (await import('html2canvas')).default;
        
        const ams = property.selectedAmenities || [
            'Free Wifi', 'Air Conditioning', 'Breakfast Included', 'Swimming Pool', 
            '24/7 Security', 'Gourmet Restaurant', 'Spa & Wellness', 'Game Drives'
        ];

        // Ensure we load external image correctly by trying without and with proxy if needed
        // but for now html2canvas handles basic cors
        
        const tempDiv = document.createElement('div');
        tempDiv.style.position = 'absolute';
        tempDiv.style.left = '-9999px';
        tempDiv.style.top = '-9999px';
        tempDiv.style.width = '800px';
        tempDiv.style.background = '#ffffff';
        tempDiv.innerHTML = `
            <div style="font-family: 'Inter', sans-serif; color: #222; background: white;">
                <div style="background: #000; color: #fff; padding: 1.5rem 3rem; display: flex; justify-content: space-between; align-items: center;">
                    <h2 style="margin: 0; font-weight: 800; letter-spacing: -0.5px; font-size: 1.5rem;">ENTUGGA ADVENTURE SAFARIS</h2>
                    <span style="font-size: 1rem;">PROPERTY DOSSIER</span>
                </div>
                <div style="width: 100%; height: 320px; overflow: hidden; background: #eee;">
                    <img src="${property.image}" style="width: 100%; height: 100%; object-fit: cover;" crossorigin="anonymous" onerror="this.style.display='none'" />
                </div>
                <div style="padding: 3rem; max-width: 900px; margin: 0 auto; box-sizing: border-box;">
                    <h1 style="font-size: 2.5rem; font-weight: 800; margin: 0 0 0.5rem 0; color: #000; letter-spacing: -1px;">${property.name}</h1>
                    <div style="color: #D97706; font-size: 1.1rem; font-weight: 600; margin-bottom: 2rem;">📍 ${property.location}</div>
                    
                    <div style="display: flex; gap: 1rem; margin-bottom: 3rem;">
                        <div style="flex: 1; background: #f8fafc; padding: 1.25rem; border-radius: 12px; border: 1px solid #e2e8f0; text-align: center;">
                            <span style="font-size: 0.7rem; color: #64748b; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 0.5rem;">Check-in</span>
                            <span style="font-size: 1rem; font-weight: 700; color: #0f172a;">${property.checkIn || '2:00 PM'}</span>
                        </div>
                        <div style="flex: 1; background: #f8fafc; padding: 1.25rem; border-radius: 12px; border: 1px solid #e2e8f0; text-align: center;">
                            <span style="font-size: 0.7rem; color: #64748b; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 0.5rem;">Check-out</span>
                            <span style="font-size: 1rem; font-weight: 700; color: #0f172a;">${property.checkOut || '11:00 AM'}</span>
                        </div>
                        <div style="flex: 1; background: #f8fafc; padding: 1.25rem; border-radius: 12px; border: 1px solid #e2e8f0; text-align: center;">
                            <span style="font-size: 0.7rem; color: #64748b; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 0.5rem;">Guests</span>
                            <span style="font-size: 1rem; font-weight: 700; color: #0f172a;">${property.maxGuests || '4'} Max</span>
                        </div>
                        <div style="flex: 1; background: #f8fafc; padding: 1.25rem; border-radius: 12px; border: 1px solid #e2e8f0; text-align: center;">
                            <span style="font-size: 0.7rem; color: #64748b; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 0.5rem;">Rooms</span>
                            <span style="font-size: 1rem; font-weight: 700; color: #0f172a;">${property.availableRooms || '12'} Units</span>
                        </div>
                    </div>

                    <div style="font-size: 1.25rem; font-weight: 800; margin: 2rem 0 1rem; border-left: 4px solid #D97706; padding-left: 1rem; color: #000;">ABOUT THE PROPERTY</div>
                    <p style="font-size: 1rem; color: #334155; margin-bottom: 1rem; line-height: 1.5;">Discover an extraordinary escape at ${property.name}, located in the heart of ${property.location}. This property represents the finest in African hospitality.</p>
                    <p style="font-size: 1rem; color: #334155; margin-bottom: 1.5rem; line-height: 1.5;">Every element of the property has been curated to offer guests a seamless blend of modern comfort and authentic safari charm.</p>

                    <div style="font-size: 1.25rem; font-weight: 800; margin: 2rem 0 1rem; border-left: 4px solid #D97706; padding-left: 1rem; color: #000;">PREMIUM AMENITIES</div>
                    <div style="display: flex; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 2rem;">
                        ${ams.map((a: string) => `<div style="padding: 0.5rem 1rem; background: #f1f5f9; border-radius: 8px; font-size: 0.85rem; font-weight: 600; color: #475569;">${a}</div>`).join('')}
                    </div>

                    <div style="font-size: 1.25rem; font-weight: 800; margin: 2rem 0 1rem; border-left: 4px solid #D97706; padding-left: 1rem; color: #000;">SEASONAL PRICING</div>
                    <table style="width: 100%; border-collapse: collapse; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; margin-bottom: 2rem;">
                        <thead>
                            <tr>
                                <th style="background: #f8fafc; padding: 1rem; text-align: left; font-size: 0.85rem; color: #64748b; border-bottom: 1px solid #e2e8f0;">SEASON</th>
                                <th style="background: #f8fafc; padding: 1rem; text-align: left; font-size: 0.85rem; color: #64748b; border-bottom: 1px solid #e2e8f0;">RATE PER NIGHT</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td style="padding: 1.25rem 1rem; font-size: 1rem; border-bottom: 1px solid #e2e8f0;">Standard Rate</td>
                                <td style="padding: 1.25rem 1rem; font-size: 1.1rem; font-weight: 800; color: #0f172a; border-bottom: 1px solid #e2e8f0;">$${property.standardRate || property.price}</td>
                            </tr>
                            <tr>
                                <td style="padding: 1.25rem 1rem; font-size: 1rem; border-bottom: 1px solid #e2e8f0;">Peak Season (Jul–Oct)</td>
                                <td style="padding: 1.25rem 1rem; font-size: 1.1rem; font-weight: 800; color: #0f172a; border-bottom: 1px solid #e2e8f0;">$${property.peakRate || Math.round(property.price * 1.3)}</td>
                            </tr>
                            <tr>
                                <td style="padding: 1.25rem 1rem; border-bottom: none; font-size: 1rem;">Low Season (Apr–May)</td>
                                <td style="padding: 1.25rem 1rem; border-bottom: none; font-size: 1.1rem; font-weight: 800; color: #0f172a;">$${property.lowRate || Math.round(property.price * 0.7)}</td>
                            </tr>
                        </tbody>
                    </table>

                    <div style="margin-top: 3rem; padding: 2rem; background: #fafaf9; border-radius: 16px; text-align: center;">
                        <p style="margin: 0 0 0.5rem 0; font-size: 0.9rem;"><strong>RESERVATIONS & INQUIRIES</strong></p>
                        <p style="margin: 0 0 0.5rem 0; font-size: 0.9rem;">bookings@entugga.com | +254 (0) 123 456 789</p>
                        <p style="margin: 0; font-size: 0.9rem;">www.entugga-safaris.com</p>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(tempDiv);
        
        try {
            // Give image time to load if it's from internet
            await new Promise(r => setTimeout(r, 500));
            const canvas = await html2canvas(tempDiv, {
                scale: 2,
                useCORS: true,
                backgroundColor: '#ffffff'
            });
            const imgData = canvas.toDataURL('image/jpeg', 0.95);
            // Height is auto-calculated based on content
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'px',
                format: [canvas.width / 2, canvas.height / 2]
            });
            pdf.addImage(imgData, 'JPEG', 0, 0, canvas.width / 2, canvas.height / 2);
            pdf.save(`${property.name.replace(/\s+/g, '_')}_Dossier.pdf`);
        } catch (e) {
            console.error('PDF generation failed:', e);
            notify('error', 'Failed to generate PDF. Check console for details.');
        } finally {
            document.body.removeChild(tempDiv);
        }
    };

    const amenities = [
        { label: 'Free Wifi' },
        { label: 'Air Conditioning' },
        { label: 'Breakfast Included' },
        { label: 'Swimming Pool' },
        { label: '24/7 Security' },
        { label: 'Gourmet Restaurant' },
        { label: 'Spa & Wellness' },
        { label: 'Game Drives' }
    ];

    const highlights = [
        { label: 'Check-in', value: property.checkIn || '2:00 PM' },
        { label: 'Check-out', value: property.checkOut || '11:00 AM' },
        { label: 'Max Guests', value: `${property.maxGuests || '4'} Guests` },
        { label: 'Total Rooms', value: `${property.availableRooms || '12'} Units` },
    ];

    const heroHeight = Math.max(200 - scrollOffset * 0.4, 80);
    const heroOpacity = Math.max(1 - scrollOffset / 350, 0.3);

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="detail-modal" onClick={e => e.stopPropagation()}>
                <div className="detail-hero" style={{ height: `${heroHeight}px` }}>
                    <CachedImage src={property.image} alt={property.name} style={{ opacity: heroOpacity }} />
                    <button className="close-btn-floating no-print" onClick={onClose}><X size={22} /></button>
                    <div className="hero-badge no-print" style={{ backgroundColor: property.bg }}>{property.tag}</div>
                </div>

                <div className="detail-scroll-area" onScroll={handleScroll}>
                    <div className="detail-header">
                        <div className="header-main">
                            <h1>{property.name}</h1>
                            <div className="location-info"><MapPin size={14} /><span>{property.location}</span></div>
                        </div>
                        <div className="rating-summary">
                            <div className="rating-box"><Star size={18} fill="#fbbf24" color="#fbbf24" /><span className="rating-score">{property.rating}</span></div>
                            <span className="review-count">{property.reviews} reviews</span>
                        </div>
                    </div>

                    <div className="highlights-grid">
                        {highlights.map((h, i) => (
                            <div key={i} className="highlight-item">
                                <span className="highlight-label">{h.label}</span>
                                <span className="highlight-value">{h.value}</span>
                            </div>
                        ))}
                    </div>

                    <div className="detail-section">
                        <h3>About the Property</h3>
                        <p>Experience the pinnacle of luxury safari living at {property.name}. Nestled in the heart of {property.location.split(',')[0]}, this property offers unparalleled access to the wild while maintaining a standard of comfort and elegance that is second to none.</p>
                        <p>Designed with sustainable architecture and premium materials, every corner reflects the beauty of the surrounding landscape. Guests enjoy guided game drives, sunset cruises, and bespoke dining under the African stars. The property is committed to conservation and community partnerships, ensuring your stay contributes positively to the region.</p>
                    </div>

                    <div className="detail-section">
                        <h3>Premium Amenities</h3>
                        <div className="amenities-grid">
                            {(property.selectedAmenities && property.selectedAmenities.length > 0 ? property.selectedAmenities : amenities.map(a => a.label)).map((label: string, i: number) => (
                                <div key={i} className="amenity-chip"><Bed size={14} /><span>{label}</span></div>
                            ))}
                        </div>
                    </div>

                    <div className="detail-section">
                        <h3>Pricing & Availability</h3>
                        <div className="pricing-grid">
                            <div className="pricing-row"><span>Standard Rate</span><span className="pricing-value">${property.standardRate || property.price} / night</span></div>
                            <div className="pricing-row"><span>Peak Season (Jul–Oct)</span><span className="pricing-value">${property.peakRate || Math.round(property.price * 1.3)} / night</span></div>
                            <div className="pricing-row"><span>Low Season (Apr–May)</span><span className="pricing-value">${property.lowRate || Math.round(property.price * 0.7)} / night</span></div>
                        </div>
                    </div>

                    <div className="print-only-footer">
                        <p>For bookings and inquiries, contact Entugga Safaris at bookings@entugga.com</p>
                        <p>Â© 2026 Entugga Safaris. All rights reserved.</p>
                    </div>
                </div>

                <div className="detail-footer no-print">
                    <div className="price-display">
                        <span className="price-amount">${property.price}</span>
                        <span className="price-label">per night</span>
                    </div>
                    <div className="action-buttons">
                        <button className="btn-secondary" onClick={handleDownloadPDF}>Download PDF</button>
                        <button className="btn-rate" onClick={() => window.location.href = '/evaluations'}>Rate this Lodge</button>
                        <button className="btn-primary">Book Now</button>
                    </div>
                </div>
            </div>
            <style jsx>{`
                .modal-overlay {
                    position: fixed; top: 0; left: 0; right: 0; bottom: 0;
                    background: rgba(0,0,0,0.55);
                    display: flex; align-items: center; justify-content: center;
                    z-index: 1001; backdrop-filter: blur(4px);
                }
                .detail-modal {
                    background: #fff; width: 95%; max-width: 780px; height: 92vh;
                    border-radius: 20px;
                    box-shadow: 0 25px 50px -12px rgba(0,0,0,0.3);
                    display: flex; flex-direction: column; overflow: hidden;
                }
                .detail-hero {
                    position: relative; flex-shrink: 0; overflow: hidden;
                    transition: height 0.12s ease-out;
                }
                .detail-hero img { width: 100%; height: 100%; object-fit: cover; transition: opacity 0.12s ease-out; }
                .close-btn-floating {
                    position: absolute; top: 14px; right: 14px;
                    background: rgba(255,255,255,0.92); border: none; border-radius: 50%;
                    padding: 7px; cursor: pointer; display: flex; align-items: center; justify-content: center;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.15); color: #222; z-index: 10;
                }
                .close-btn-floating:hover { background: #fff; transform: scale(1.05); }
                .hero-badge {
                    position: absolute; bottom: 12px; left: 14px;
                    padding: 4px 14px; border-radius: 16px; color: #fff;
                    font-weight: 800; font-size: 0.7rem; letter-spacing: 0.8px; z-index: 10;
                }
                .detail-scroll-area {
                    flex: 1; overflow-y: auto; padding: 1.75rem 2rem; min-height: 0;
                }
                .detail-header {
                    display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.5rem;
                }
                .header-main h1 { font-size: 1.6rem; font-weight: 800; margin-bottom: 0.35rem; color: #222; }
                .location-info { display: flex; align-items: center; gap: 0.4rem; color: #717171; font-size: 0.92rem; }
                .rating-summary { display: flex; flex-direction: column; align-items: flex-end; gap: 0.15rem; }
                .rating-box { display: flex; align-items: center; gap: 0.35rem; }
                .rating-score { font-size: 1.3rem; font-weight: 800; color: #222; }
                .review-count { font-size: 0.8rem; color: #717171; }

                .highlights-grid {
                    display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.75rem;
                    margin-bottom: 1.75rem; padding: 1rem;
                    background: #fafafa; border-radius: 12px; border: 1px solid #f0f0f0;
                }
                .highlight-item { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 0.25rem; }
                .highlight-label { font-size: 0.7rem; color: #717171; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600; }
                .highlight-value { font-size: 0.95rem; font-weight: 700; color: #222; }

                .detail-section { margin-bottom: 1.75rem; }
                .detail-section h3 { font-size: 1rem; font-weight: 700; margin-bottom: 0.75rem; color: #222; }
                .detail-section p { line-height: 1.65; color: #484848; font-size: 0.92rem; margin-bottom: 0.75rem; }

                .amenities-grid { display: flex; flex-wrap: wrap; gap: 0.6rem; }
                .amenity-chip {
                    display: flex; align-items: center; gap: 0.5rem;
                    padding: 0.5rem 1rem; background: #f7f7f7; border: 1px solid #eee;
                    border-radius: 20px; font-size: 0.85rem; color: #333;
                }

                .pricing-grid { display: flex; flex-direction: column; border: 1px solid #eee; border-radius: 12px; overflow: hidden; }
                .pricing-row {
                    display: flex; justify-content: space-between;
                    padding: 0.85rem 1.25rem; font-size: 0.9rem; color: #484848;
                    border-bottom: 1px solid #f0f0f0;
                }
                .pricing-row:last-child { border-bottom: none; }
                .pricing-value { font-weight: 700; color: #222; }

                .print-only-footer { display: none; margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #eee; font-size: 0.75rem; color: #999; }

                .detail-footer {
                    padding: 1.25rem 2rem; border-top: 1px solid #eee;
                    display: flex; justify-content: space-between; align-items: center;
                    background: #fff; flex-shrink: 0;
                }
                .price-display { display: flex; flex-direction: column; }
                .price-amount { font-size: 1.35rem; font-weight: 800; color: #10b981; }
                .price-label { font-size: 0.8rem; color: #717171; }
                .action-buttons { display: flex; gap: 0.75rem; }
                .btn-primary { background: #ff385c; color: #fff; padding: 0.75rem 1.75rem; border-radius: 10px; font-weight: 700; border: none; cursor: pointer; }
                .btn-primary:hover { background: #e31c5f; }
                .btn-secondary { background: #fff; color: #222; padding: 0.75rem 1.25rem; border-radius: 10px; font-weight: 700; border: 1px solid #ddd; cursor: pointer; }
                .btn-secondary:hover { background: #f7f7f7; border-color: #222; }
                .btn-rate { background: #0f172a; color: #fff; padding: 0.75rem 1.25rem; border-radius: 10px; font-weight: 700; border: none; cursor: pointer; }
                .btn-rate:hover { background: #334155; }

                @media print {
                    .no-print { display: none !important; }
                    .modal-overlay { background: #fff !important; backdrop-filter: none !important; position: absolute !important; }
                    .detail-modal { box-shadow: none !important; max-width: 100% !important; height: auto !important; width: 100% !important; }
                    .detail-hero { height: 250px !important; }
                    .detail-hero img { opacity: 1 !important; }
                    .detail-scroll-area { overflow: visible !important; }
                    .print-only-footer { display: block !important; }
                    body * { visibility: hidden; }
                    .modal-overlay, .modal-overlay * { visibility: visible; }
                    .modal-overlay { position: absolute; left: 0; top: 0; width: 100%; }
                }

                @media (max-width: 768px) {
                    .detail-header { flex-direction: column; gap: 0.75rem; }
                    .rating-summary { align-items: flex-start; }
                    .highlights-grid { grid-template-columns: repeat(2, 1fr); }
                    .detail-footer { flex-direction: column; gap: 1rem; align-items: stretch; }
                    .action-buttons { flex-direction: column; }
                }
            `}</style>
        </div>
    );
}



function PropertyModal({ onClose, onSave }: any) {
    const { notify } = useNotification();
    const { currentUser } = useAuth();
    const [formData, setFormData] = useState({
        name: '',
        location: '',
        price: '',
        tag: 'TOP RATED',
        image: '',
        checkIn: '',
        checkOut: '',
        maxGuests: '',
        availableRooms: '',
        standardRate: '',
        peakRate: '',
        lowRate: '',
        selectedAmenities: [] as string[]
    });

    const [customAmenity, setCustomAmenity] = useState('');
    const [uploadStatus, setUploadStatus] = useState<string | null>(null);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const PREDEFINED_AMENITIES = [
        "Free Wifi", "Air Conditioning", "Breakfast Included", "Swimming Pool", "24/7 Security", 
        "Gourmet Restaurant", "Spa & Wellness", "Game Drives", "Private Deck", "Plunge Pool",
        "Outdoor Shower", "Minibar", "Mosquito Net", "In-room Safe", "Hairdryer",
        "Laundry Service", "Gym", "Library", "Fire Pit", "Bar", "Wine Cellar",
        "Curio Shop", "Infinity Pool", "Butler Service", "Photography Hide", "Yoga Deck",
        "Waterhole View", "Solar Power", "Eco-friendly design", "Charging Station",
        "Binoculars provided", "Guidebooks", "Lounge", "Deck Dining", "Boma",
        "Cell Signal", "Ceiling Fan", "Bathtub", "Indoor Shower", "Double Vanities",
        "Guest Toilets", "Valet Service", "Babysitting", "Kids Club", "Walking Safaris",
        "Boat Cruises", "Fishing", "Bird Watching", "Village Tours", "Bush Dinners",
        "Sundowners", "Star Gazing", "Hot Air Ballooning", "Helicopter Transfers",
        "Coffee Station", "Tea Selection", "En-suite Bathroom", "Luxury Linens",
        "Bathrobes", "Slippers", "Electric Blankets", "Intercom", "Adapter Plugs",
        "Daily Housekeeping", "Turndown Service", "Welcome Drink", "Private Guide",
        "Special Dietary Catering", "Honeymoon Suite", "Family Unit"
    ];

    const handleChange = (e: any) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!currentUser) {
            setUploadStatus('Please log in to upload images.');
            return;
        }

        const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
        if (!validTypes.includes(file.type)) {
            setUploadStatus('Only PNG, JPG, or WEBP images are supported.');
            return;
        }

        setUploadStatus('Uploading...');

        try {
            const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
            const path = `accommodations/${Date.now()}/${safeName}`;
            const storageRef = ref(storage, path);
            const metadata = { contentType: file.type || 'image/jpeg' };
            
            await uploadBytes(storageRef, file, metadata);
            const downloadUrl = await getDownloadURL(storageRef);
            
            setFormData(prev => ({ ...prev, image: downloadUrl }));
            setUploadStatus(`✓ Uploaded successfully`);
        } catch (err: any) {
            console.error("Firebase upload error:", err);
            if (err.code === 'storage/unauthorized') {
                setUploadStatus('Permission denied. Please ensure you are logged in.');
            } else if (err.code === 'storage/canceled') {
                setUploadStatus('Upload was cancelled.');
            } else {
                setUploadStatus('Upload failed. Please check your connection.');
            }
        }
    };

    const toggleAmenity = (amenity: string) => {
        setFormData(prev => ({
            ...prev,
            selectedAmenities: prev.selectedAmenities.includes(amenity)
                ? prev.selectedAmenities.filter(a => a !== amenity)
                : [...prev.selectedAmenities, amenity]
        }));
    };

    const handleAddCustomAmenity = () => {
        if (customAmenity.trim()) {
            toggleAmenity(customAmenity.trim());
            setCustomAmenity('');
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        if (uploadStatus === 'Uploading...') {
            notify('warning', 'Please wait for the image to finish uploading before submitting.');
            return;
        }

        if (!formData.image) {
            setUploadStatus('Please upload an image before saving.');
            return;
        }
        
        // Validation for mandatory pricing
        if (!formData.standardRate || !formData.peakRate || !formData.lowRate) {
            setUploadStatus('Standard, Peak, and Low season rates are mandatory.');
            return;
        }

        onSave({
            ...formData,
            price: parseInt(formData.standardRate) || 0,
            standardRate: parseInt(formData.standardRate),
            peakRate: parseInt(formData.peakRate),
            lowRate: parseInt(formData.lowRate),
            maxGuests: parseInt(formData.maxGuests),
            availableRooms: parseInt(formData.availableRooms)
        });
    };

    const formatImageName = (path: string) => {
        return path.split('/').pop()?.replace(/_/g, ' ').replace(/\.[^.]+$/, '') || path;
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Add New Property</h2>
                    <button className="close-btn" onClick={onClose}><X size={20} /></button>
                </div>
                <form onSubmit={handleSubmit} className="modal-form">
                    <div className="form-group">
                        <label>Property Name</label>
                        <input name="name" placeholder="e.g. Serengeti Luxury Camp" required value={formData.name} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                        <label>Location</label>
                        <input name="location" placeholder="e.g. Serengeti, Tanzania" required value={formData.location} onChange={handleChange} />
                    </div>
                    <div className="row">
                        <div className="form-group flex-1">
                            <label>Check-in Time</label>
                            <input name="checkIn" placeholder="2:00 PM" required value={formData.checkIn} onChange={handleChange} />
                        </div>
                        <div className="form-group flex-1">
                            <label>Check-out Time</label>
                            <input name="checkOut" placeholder="11:00 AM" required value={formData.checkOut} onChange={handleChange} />
                        </div>
                    </div>

                    <div className="row">
                        <div className="form-group flex-1">
                            <label>Max Guests</label>
                            <input name="maxGuests" type="number" placeholder="4" required value={formData.maxGuests} onChange={handleChange} />
                        </div>
                        <div className="form-group flex-1">
                            <label>Available Rooms</label>
                            <input name="availableRooms" type="number" placeholder="20" required value={formData.availableRooms} onChange={handleChange} />
                        </div>
                    </div>

                    <div className="form-section">
                        <h4>Seasonal Pricing (Mandatory)</h4>
                        <div className="row">
                            <div className="form-group flex-1">
                                <label>Standard Rate ($)</label>
                                <input name="standardRate" type="number" placeholder="450" required value={formData.standardRate} onChange={handleChange} />
                            </div>
                            <div className="form-group flex-1">
                                <label>Peak Rate ($)</label>
                                <input name="peakRate" type="number" placeholder="600" required value={formData.peakRate} onChange={handleChange} />
                            </div>
                            <div className="form-group flex-1">
                                <label>Low Rate ($)</label>
                                <input name="lowRate" type="number" placeholder="320" required value={formData.lowRate} onChange={handleChange} />
                            </div>
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Property Label</label>
                        <select name="tag" value={formData.tag} onChange={handleChange}>
                            <option value="TOP RATED">Top Rated</option>
                            <option value="HIGH VALUE">High Value</option>
                            <option value="ECO-LUXURY">Eco-Luxury</option>
                            <option value="UNIQUE STAY">Unique Stay</option>
                            <option value="ULTRA LUXURY">Ultra Luxury</option>
                        </select>
                    </div>

                    <div className="form-section">
                        <h4>Premium Amenities ({formData.selectedAmenities.length} selected)</h4>
                        <div className="amenities-selection-grid">
                            {PREDEFINED_AMENITIES.map(amenity => (
                                <div 
                                    key={amenity} 
                                    className={`amenity-item ${formData.selectedAmenities.includes(amenity) ? 'active' : ''}`}
                                    onClick={() => toggleAmenity(amenity)}
                                >
                                    {amenity}
                                </div>
                            ))}
                        </div>
                        <div className="custom-amenity-row">
                            <input 
                                placeholder="Add custom amenity..." 
                                value={customAmenity} 
                                onChange={(e) => setCustomAmenity(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddCustomAmenity())}
                            />
                            <button type="button" onClick={handleAddCustomAmenity}><Plus size={16} /></button>
                        </div>
                    </div>

                    {/* ── Image Picker ── */}
                    <div className="form-group">
                        <div className="img-picker-label-row">
                            <label>Property Image</label>
                            <button
                                type="button"
                                className="btn-upload-img"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <Plus size={14} /> Upload New
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                style={{ display: 'none' }}
                                onChange={handleUpload}
                            />
                        </div>
                        {uploadStatus && (
                            <div className={`upload-status ${uploadStatus.startsWith('✓') ? 'success' : 'error'}`} style={{ 
                                fontSize: '0.75rem', 
                                marginTop: '4px', 
                                color: uploadStatus.startsWith('✓') ? '#10b981' : '#ef4444' 
                            }}>
                                {uploadStatus}
                            </div>
                        )}
                        {formData.image && (
                            <div className="img-selected-preview">
                                <CachedImage src={formData.image} alt="Selected" />
                                <span>Selected: {formatImageName(formData.image)}</span>
                            </div>
                        )}
                    </div>

                    <div className="modal-footer">
                        <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
                        <button 
                            type="submit" 
                            className="btn-save" 
                            disabled={uploadStatus === 'Uploading...'}
                            style={{ 
                                background: uploadStatus === 'Uploading...' ? '#9ca3af' : '#000',
                                cursor: uploadStatus === 'Uploading...' ? 'not-allowed' : 'pointer'
                            }}
                        >
                            <Check size={18} />
                            <span>{uploadStatus === 'Uploading...' ? 'Uploading...' : 'Submit Property'}</span>
                        </button>
                    </div>
                </form>
            </div>
            <style jsx>{`
                .modal-overlay {
                    position: fixed;
                    top: 0; left: 0; right: 0; bottom: 0;
                    background: rgba(0,0,0,0.5);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 1000;
                    backdrop-filter: blur(4px);
                }
                .modal-content {
                    background: #fff;
                    width: 100%;
                    max-width: 560px;
                    max-height: 92vh;
                    border-radius: 16px;
                    box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1);
                    overflow: hidden;
                    display: flex;
                    flex-direction: column;
                }
                .modal-header {
                    padding: 1.5rem;
                    border-bottom: 1px solid #eee;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    flex-shrink: 0;
                }
                .modal-header h2 { font-size: 1.25rem; font-weight: 700; color: #222; }
                .close-btn { color: #717171; cursor: pointer; background: transparent; }

                .modal-form { padding: 1.5rem; overflow-y: auto; flex: 1; }
                .form-group { margin-bottom: 1.25rem; display: flex; flex-direction: column; gap: 0.5rem; }
                .form-group label { font-size: 0.85rem; font-weight: 600; color: #444; }
                .form-group input, .form-group select {
                    padding: 0.75rem;
                    border: 1px solid #ddd;
                    border-radius: 8px;
                    font-size: 0.95rem;
                }
                .row { display: flex; gap: 1rem; }
                .flex-1 { flex: 1; }

                /* Image Picker */
                .img-picker-label-row {
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    margin-bottom: 0.5rem;
                }
                .img-picker-label-row label { font-size: 0.85rem; font-weight: 600; color: #444; flex: 1; margin-bottom: 0; }
                .btn-upload-img {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    padding: 0.3rem 0.75rem;
                    background: #f7f7f7;
                    border: 1px solid #ddd;
                    border-radius: 6px;
                    font-size: 0.75rem;
                    font-weight: 600;
                    color: #444;
                    cursor: pointer;
                    transition: background 0.15s;
                }
                .btn-upload-img:hover { background: #eee; }

                .upload-status {
                    font-size: 0.8rem;
                    padding: 0.4rem 0.75rem;
                    border-radius: 6px;
                    margin-bottom: 0.5rem;
                }
                .upload-status.success { background: #dcfce7; color: #166534; }
                .upload-status.error { background: #fee2e2; color: #991b1b; }

                .img-picker-loading {
                    font-size: 0.82rem;
                    color: #999;
                    padding: 1rem;
                    text-align: center;
                    background: #fafafa;
                    border-radius: 8px;
                    border: 1px solid #eee;
                }

                .img-picker-grid {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 0.6rem;
                    max-height: 220px;
                    overflow-y: auto;
                    border: 1px solid #eee;
                    border-radius: 10px;
                    padding: 0.6rem;
                    background: #fafafa;
                }
                .img-picker-grid::-webkit-scrollbar { width: 4px; }
                .img-picker-grid::-webkit-scrollbar-thumb { background: #ddd; border-radius: 2px; }

                .img-picker-thumb {
                    position: relative;
                    cursor: pointer;
                    border-radius: 8px;
                    overflow: hidden;
                    border: 2px solid transparent;
                    transition: border-color 0.15s, transform 0.1s;
                    aspect-ratio: 4/3;
                    background: #eee;
                }
                .img-picker-thumb:hover { border-color: #ff385c; transform: scale(1.02); }
                .img-picker-thumb.selected { border-color: #ff385c; }
                .img-picker-thumb img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }
                .img-check-overlay {
                    position: absolute;
                    top: 0; left: 0; right: 0; bottom: 0;
                    background: rgba(255, 56, 92, 0.4);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                }
                .img-picker-name {
                    position: absolute;
                    bottom: 0; left: 0; right: 0;
                    background: rgba(0,0,0,0.55);
                    color: #fff;
                    font-size: 0.6rem;
                    font-weight: 600;
                    padding: 3px 6px;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    text-transform: capitalize;
                }

                .img-picker-empty {
                    grid-column: 1 / -1;
                    text-align: center;
                    padding: 1.5rem;
                    font-size: 0.82rem;
                    color: #999;
                }

                .img-selected-preview {
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    padding: 0.6rem;
                    background: #f0fdf4;
                    border: 1px solid #bbf7d0;
                    border-radius: 8px;
                    margin-top: 0.5rem;
                }
                .img-selected-preview img {
                    width: 48px;
                    height: 36px;
                    object-fit: cover;
                    border-radius: 6px;
                }
                .img-selected-preview span {
                    font-size: 0.8rem;
                    font-weight: 600;
                    color: #166534;
                    text-transform: capitalize;
                }

                .form-section {
                    margin-top: 1.5rem;
                    margin-bottom: 1.5rem;
                    padding-top: 1rem;
                    border-top: 1px solid #eee;
                }
                .form-section h4 {
                    font-size: 0.85rem;
                    font-weight: 700;
                    color: #222;
                    margin-bottom: 1rem;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
                
                .amenities-selection-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
                    gap: 0.5rem;
                    max-height: 250px;
                    overflow-y: auto;
                    padding: 0.75rem;
                    background: #fafafa;
                    border: 1px solid #eee;
                    border-radius: 10px;
                    margin-bottom: 1rem;
                }
                .amenities-selection-grid::-webkit-scrollbar { width: 4px; }
                .amenities-selection-grid::-webkit-scrollbar-thumb { background: #ddd; border-radius: 2px; }

                .amenity-item {
                    padding: 0.4rem 0.75rem;
                    background: #fff;
                    border: 1px solid #ddd;
                    border-radius: 6px;
                    font-size: 0.75rem;
                    cursor: pointer;
                    transition: all 0.15s;
                    text-align: center;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .amenity-item:hover { border-color: #ff385c; background: #fff1f2; }
                .amenity-item.active {
                    background: #ff385c;
                    color: #fff;
                    border-color: #ff385c;
                    font-weight: 600;
                }

                .custom-amenity-row {
                    display: flex;
                    gap: 0.5rem;
                }
                .custom-amenity-row input {
                    flex: 1;
                    padding: 0.6rem;
                    border: 1px solid #ddd;
                    border-radius: 8px;
                    font-size: 0.85rem;
                }
                .custom-amenity-row button {
                    background: #f1f5f9;
                    border: 1px solid #ddd;
                    padding: 0 1rem;
                    border-radius: 8px;
                    cursor: pointer;
                }

                .modal-footer {
                    margin-top: 1.5rem;
                    display: flex;
                    justify-content: flex-end;
                    gap: 1rem;
                    padding-top: 1.25rem;
                    border-top: 1px solid #f0f0f0;
                    flex-shrink: 0;
                }
                .btn-cancel { padding: 0.75rem 1.5rem; border-radius: 8px; font-weight: 600; color: #717171; background: #f7f7f7; cursor: pointer; }
                .btn-save {
                    padding: 0.75rem 1.5rem;
                    border-radius: 8px;
                    font-weight: 600;
                    color: #fff;
                    background: #ff385c;
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    cursor: pointer;
                }
                .btn-save:hover { background: #e31c5f; }
            `}</style>
        </div>
    );
}
