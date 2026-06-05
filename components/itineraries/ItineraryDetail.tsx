"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Clock,
  Plane,
  Download,
  Compass,
  Coffee,
  UtensilsCrossed,
  Moon,
  Droplets,
  Bed,
  Star,
  ChevronRight,
  ImageIcon,
  Languages,
} from 'lucide-react';
import { TravelIconDisplay } from './TravelIconLibrary';
import { useNotification } from '@/context/NotificationContext';
import { itineraryDB } from '@/utils/db';
import { t, type Language } from '@/utils/translations';
import { domToPng, domToJpeg } from 'modern-screenshot';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';


// ─── Types ────────────────────────────────────────────────────────────────────

interface DayActivity {
  time: string;
  activity: string;
  notes: string;
}

interface ItineraryDayDetail {
  day: string;
  image: string;
  description?: string;
  accommodationName?: string;
  destination?: string;
  destinationTags?: string[];
  destinationIcons?: string[];
  mealPlan?: string;
  items: DayActivity[];
}

export interface ItineraryInfo {
  id: string;
  name: string;
  headerLogo?: string;
  subtitle: string;
  departure: string;
  arrival: string;
  guests: number;
  totalPrice?: string;
  location: string;
  client?: string;
  days: ItineraryDayDetail[];
}

// ─── Mock Detail Data ─────────────────────────────────────────────────────────

const MOCK_DETAIL: ItineraryInfo = {
  id: '1',
  name: 'TRAVEL ITINERARY',
  subtitle: 'FOURTEEN DAYS — FULL ADVENTURE',
  departure: 'May 14, 2026',
  arrival: 'May 28, 2026',
  guests: 4,
  location: 'East Africa',
  client: 'The Johnson Family',
  days: [
    { day: '01', image: 'https://images.unsplash.com/photo-1436491865332-7a61a109c0f2?w=800', description: 'Your adventure begins as you touch down in Nairobi, East Africa\'s vibrant safari capital. Enjoy a seamless VIP airport transfer to your luxury boutique hotel.', accommodationName: 'Hemingways Nairobi', destination: 'Nairobi', destinationTags: ['Safari Capital', 'City Tour', 'VIP Transfer'], destinationIcons: ['elephant', 'giraffe', 'eagle'], mealPlan: 'BB', items: [{ time: '08:00 AM', activity: 'Flight to Destination', notes: 'Check gate' }, { time: '11:00 AM', activity: 'Hotel Check-in', notes: 'Rest & Unpack' }, { time: '05:00 PM', activity: 'Welcome Dinner', notes: 'Local cuisine' }] },
    { day: '02', image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800', description: 'Board a light aircraft for a scenic flight over the Great Rift Valley, touching down in the legendary Masai Mara. The afternoon brings your first thrilling game drive.', accommodationName: 'Chobe Game Lodge', destination: 'Masai Mara', destinationTags: ['Great Migration', 'Big 5', 'Sunrise Drives'], destinationIcons: ['lion', 'zebra', 'wildebeest', 'cheetah', 'eagle'], mealPlan: 'FB', items: [{ time: '09:00 AM', activity: 'City Walking Tour', notes: 'Meet at lobby' }, { time: '01:00 PM', activity: 'Museum Visit', notes: 'Pre-booked' }, { time: '04:00 PM', activity: 'Free Time', notes: 'Explore shops' }] },
    { day: '03', image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800', description: 'Rise before dawn to float silently above the awakening savanna in a hot air balloon, followed by a champagne bush breakfast.', accommodationName: 'Chobe Game Lodge', destination: 'Masai Mara', destinationTags: ['Hot Air Balloon', 'Bush Breakfast'], destinationIcons: ['lion', 'leopard', 'balloon', 'sunrise'], mealPlan: 'FB', items: [{ time: '08:00 AM', activity: 'Day Trip to Safari', notes: 'Bus departs' }, { time: '01:00 PM', activity: 'Lunch in Wild', notes: 'Outdoor setup' }, { time: '06:00 PM', activity: 'Back to Hotel', notes: 'Evening rest' }] },
    { day: '04', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800', description: 'Journey southward across the border into Tanzania, trading the sweeping plains of the Mara for the boundless horizons of the Serengeti.', accommodationName: 'Serengeti Migration Camp', destination: 'Serengeti', destinationTags: ['Endless Plains', 'Migration Route', 'Kopjes'], destinationIcons: ['wildebeest', 'lion', 'giraffe', 'savanna', 'safari-jeep'], mealPlan: 'FB', items: [{ time: '10:00 AM', activity: 'Beach Morning', notes: 'Rent sunbeds' }, { time: '02:00 PM', activity: 'Surfing Lesson', notes: 'Main beach' }, { time: '07:00 PM', activity: 'Beach BBQ', notes: 'Bonfire night' }] },
  ],
};

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  itineraryId?: string;
  onBack: () => void;
}

export default function ItineraryDetail({ itineraryId, onBack }: Props) {
  const { notify } = useNotification();
  const [data, setData] = useState<ItineraryInfo | null>(null);
  const [activeTab, setActiveTab] = useState<'simple' | 'detailed'>('simple');
  const [isExporting, setIsExporting] = useState(false);
  const [isPDFExporting, setIsPDFExporting] = useState(false);
  const [language, setLanguage] = useState<Language>('en');
  const containerRef = useRef<HTMLDivElement>(null);

  const handleExportImage = useCallback(async () => {
    if (!containerRef.current) return;
    setIsExporting(true);

    const node = containerRef.current;
    const filename = `${(data?.name || 'itinerary').replace(/\s+/g, '_').toLowerCase()}_itinerary.png`;

    const triggerDownload = (dataUrl: string) => {
      const link = document.createElement('a');
      link.download = filename;
      link.href = dataUrl;
      link.click();
    };

    try {
      // Client-side image export using modern-screenshot (handles fonts & CSS natively)
      const dataUrl = await domToPng(node, {
        scale: 2,
        backgroundColor: '#ffffff',
        width: node.offsetWidth,
        height: node.offsetHeight,
      });
      triggerDownload(dataUrl);
    } catch (err) {
      console.error('Image export failed:', err);
      notify('error', 'Could not generate image. Please try again or use the PDF export.');
    } finally {
      setIsExporting(false);
    }
  }, [data]);

  const handleExportPDF = useCallback(async () => {
    if (!containerRef.current) return;
    setIsPDFExporting(true);
    const node = containerRef.current;
    const parent = node.parentElement;
    if (!parent) {
      setIsPDFExporting(false);
      return;
    }

    const filename = `${(data?.name || 'itinerary').replace(/\s+/g, '_').toLowerCase()}.pdf`;
    
    // Create an offscreen wrapper that hides the clone from the user without shifting its content
    const wrapper = document.createElement('div');
    wrapper.style.position = 'absolute';
    wrapper.style.left = '0';
    wrapper.style.top = '0';
    wrapper.style.width = '0';
    wrapper.style.height = '0';
    wrapper.style.overflow = 'hidden';
    wrapper.style.zIndex = '-99999';

    // Create a clone of the target node with normal coordinates so modern-screenshot renders it at (0,0)
    const clone = node.cloneNode(true) as HTMLElement;
    clone.style.position = 'relative';
    clone.style.left = '0';
    clone.style.top = '0';
    clone.style.width = `${node.offsetWidth}px`;
    
    wrapper.appendChild(clone);
    parent.appendChild(wrapper);

    try {
      // 1. Fix for Emoji fallbacks (e.g., Cheetah 🐆) which fail to render in SVG <foreignObject>.
      // We draw the emoji to a canvas as a pure black silhouette.
      const emojiSpans = Array.from(clone.querySelectorAll('span')).filter((span) => {
        const style = span.getAttribute('style') || '';
        return style.includes('brightness(0)');
      });

      emojiSpans.forEach((span) => {
        const text = (span.textContent || '').trim();
        if (!text) return;

        const styleAttr = span.getAttribute('style') || '';
        const sizeMatch = styleAttr.match(/width:\s*(\d+)px/);
        const fontSizeMatch = styleAttr.match(/font-size:\s*([\d.]+)px/);
        
        const size = sizeMatch ? parseInt(sizeMatch[1], 10) : 56;
        const fontSize = fontSizeMatch ? parseFloat(fontSizeMatch[1]) : size * 0.82;

        const cvs = document.createElement('canvas');
        const canvasScale = 2; // high res canvas
        cvs.width = size * canvasScale;
        cvs.height = size * canvasScale;
        cvs.style.width = size + 'px';
        cvs.style.height = size + 'px';

        const ctx = cvs.getContext('2d');
        if (ctx) {
          ctx.scale(canvasScale, canvasScale);
          ctx.font = `${fontSize}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          
          // Draw native coloured emoji
          ctx.fillText(text, size / 2, size / 2 + (fontSize * 0.08)); 
          
          // Erase the colours and burn pure black into the shape
          ctx.globalCompositeOperation = 'source-in';
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, size, size);
        }

        span.textContent = '';
        span.appendChild(cvs);
        span.style.filter = 'none';
      });

      // 2. Force SVG elements to color black natively and remove the brightness(0) filter.
      // In Safari & some Webkit/Gecko browser engines, filters inside <foreignObject> can hide SVGs.
      const svgIcons = clone.querySelectorAll('.travel-icon-black svg');
      svgIcons.forEach((svg) => {
        const el = svg as HTMLElement;
        el.style.filter = 'none';
        el.style.fill = '#000000';
        el.style.color = '#000000';
        
        const children = el.querySelectorAll('*');
        children.forEach((child) => {
          const childEl = child as HTMLElement;
          const currentFill = childEl.getAttribute('fill');
          const currentStroke = childEl.getAttribute('stroke');
          
          childEl.style.fill = '#000000';
          childEl.style.color = '#000000';
          
          if (currentFill && currentFill !== 'none') {
            childEl.setAttribute('fill', '#000000');
          }
          if (currentStroke && currentStroke !== 'none') {
            childEl.setAttribute('stroke', 'none');
            childEl.style.stroke = 'none';
          }
        });
      });

      // Capture clone as high-res JPEG (scale 2) to ensure crystal-clear text clarity,
      // while using 85% JPEG compression to keep the PDF file size small.
      const imgData = await domToJpeg(clone, {
        scale: 2,
        quality: 0.85,
        backgroundColor: '#ffffff',
        width: node.offsetWidth,
        height: node.offsetHeight,
      });

      let pageW = node.offsetWidth;
      let pageH = node.offsetHeight;

      // Prevent PDF viewer distortion by scaling dimensions below the 14,400 max height limit
      const MAX_PDF_HEIGHT = 14000;
      if (pageH > MAX_PDF_HEIGHT) {
        const ratio = MAX_PDF_HEIGHT / pageH;
        pageH = MAX_PDF_HEIGHT;
        pageW = pageW * ratio;
      }

      // Create a single-page scrollable PDF
      const pdf = new jsPDF({
        orientation: pageW > pageH ? 'landscape' : 'portrait',
        unit: 'px',
        format: [pageW, pageH],
        compress: true,
      });

      pdf.addImage(imgData, 'JPEG', 0, 0, pageW, pageH, undefined, 'FAST');
      pdf.save(filename);
    } catch (err) {
      console.error('Failed to export PDF:', err);
      notify('error', 'Could not generate PDF. Please try again.');
    } finally {
      parent.removeChild(wrapper);
      setIsPDFExporting(false);
    }
  }, [data, activeTab]);

  const handleShare = async () => {
    try {
      if (!data) return;
      await navigator.share({
        title: data.name,
        text: `Check out our safari itinerary: ${data.name}`,
        url: window.location.href,
      });
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  // Helper for safe image URLs with fallbacks
  const getSafeImageUrl = (url: string) => {
    if (!url) return 'https://images.unsplash.com/photo-1493246507139-91e8bef99c02?w=800&q=80';
    return url;
  };

  useEffect(() => {
    const loadDetail = async () => {
      // Reset to English whenever a new itinerary is opened
      setLanguage('en');
      try {
        if (itineraryId) {
          const found = await itineraryDB.get(itineraryId);
          if (found && found.fullData) {
            setData(found.fullData);
          } else {
            setData(MOCK_DETAIL);
          }
        } else {
          setData(MOCK_DETAIL);
        }
      } catch (e) {
        console.error('Failed to load itinerary detail from DB:', e);
        setData(MOCK_DETAIL);
      }
    };

    loadDetail();
  }, [itineraryId]);

  if (!data) return <div className="itin-detail-root" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>{t('loading', language)}</div>;

  return (
    <>
      <link
        href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700;900&family=Inter:wght@400;500;600;700&display=swap"
        rel="stylesheet"
        crossOrigin="anonymous"
      />

      <div className="itin-detail-root">
        {/* Decorative radial dot pattern */}
        <div className="bg-dots" />

        {/* Top navigation row */}
        <div className="detail-nav-row">
          <button className="back-btn" onClick={onBack}>
            <ArrowLeft size={18} /> {t('backToItineraries', language)}
          </button>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {/* Language Toggle */}
            <button
              className={`lang-toggle-btn${language === 'es' ? ' lang-active-es' : ''}`}
              onClick={() => setLanguage(prev => prev === 'en' ? 'es' : 'en')}
              title={language === 'en' ? 'Switch to Spanish' : 'Switch to English'}
            >
              <Languages size={15} />
              {t('languageToggleLabel', language)}
            </button>
            <button className="export-btn" onClick={handleExportImage} disabled={isExporting} style={{ background: '#fff', color: '#000', borderColor: '#E5E7EB' }}>
              <ImageIcon size={16} /> {isExporting ? t('generating', language) : t('exportAsImage', language)}
            </button>
            <button className="export-btn" onClick={handleExportPDF} disabled={isPDFExporting}>
              <Download size={16} /> {isPDFExporting ? t('generatingPDF', language) : t('exportToPDF', language)}
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="tab-switcher">
          <button
            className={`tab-btn ${activeTab === 'simple' ? 'active' : ''}`}
            onClick={() => setActiveTab('simple')}
          >
            {t('simplePreview', language)}
          </button>
          <button
            className={`tab-btn ${activeTab === 'detailed' ? 'active' : ''}`}
            onClick={() => setActiveTab('detailed')}
          >
            {t('detailedPreview', language)}
          </button>
        </div>

        {activeTab === 'simple' && (
          <div className="detail-container fade-in" ref={containerRef} data-pdf-target>

            {/* ── Header Card ── */}
            <div className="header-card">
              <div className="header-icon-box">
                <img
                  src={data.headerLogo ? getSafeImageUrl(data.headerLogo) : '/images/logo.png'}
                  alt="Entugga Logo"
                  className="header-logo"
                  crossOrigin="anonymous"
                />
              </div>
              <div className="header-info">
                <h1 className="header-title">{data.name}</h1>
                <h2 className="header-sub">{data.subtitle}</h2>
                <div className="header-meta">
                  <span className="meta-tag">
                    <span className="meta-label">{t('departure', language)}</span>
                    <span className="meta-val">{data.departure}</span>
                  </span>
                  <span className="meta-tag">
                    <span className="meta-label">{t('arrival', language)}</span>
                    <span className="meta-val">{data.arrival}</span>
                  </span>
                  <span className="meta-tag">
                    <Users size={14} className="meta-icon" />
                    <span className="meta-val">{data.guests} {t('guests', language)}</span>
                  </span>
                  <span className="meta-tag">
                    <MapPin size={14} className="meta-icon" />
                    <span className="meta-val">{data.location}</span>
                  </span>
                  {data.totalPrice && (
                    <span className="meta-tag" style={{ background: '#fef3f2', padding: '4px 10px', borderRadius: '8px', border: '1px solid #fee2e2' }}>
                      <span className="meta-label">{t('totalTrip', language)}</span>
                      <span className="meta-val" style={{ fontSize: '1.05rem', color: '#102a5a' }}>${data.totalPrice}</span>
                      <span style={{ fontSize: '0.6rem', color: '#999', marginLeft: '2px', fontWeight: 600 }}>{t('pps', language)}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* ── Day Cards ── */}
            {data.days.map((day) => (
              <div key={day.day} className="day-card">
                <div className="day-sidebar">
                  <img
                    src={getSafeImageUrl(day.image)}
                    alt={`Day ${day.day}`}
                    className="day-image"
                    crossOrigin="anonymous"
                  />
                  <div className="day-label-overlay">
                    <span className="day-text">{t('day', language)}</span>
                    <span className="day-number">{day.day}</span>
                  </div>
                </div>
                <div className="day-content">
                  <table className="activity-table">
                    <thead>
                      <tr>
                        <th>{t('timeHeader', language)}</th>
                        <th>{t('activityHeader', language)}</th>
                        <th>{t('notesHeader', language)}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {day.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="time-cell">
                            <Clock size={12} className="time-icon" />
                            {item.time}
                          </td>
                          <td className="activity-cell">{item.activity}</td>
                          <td className="note-cell">{item.notes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Detailed Preview Tab ── */}
        {activeTab === 'detailed' && (
          <div className="detailed-container fade-in" ref={containerRef} data-pdf-target>
            {/* ── Logo Hero Column ── */}
            <div className="det-logo-hero">
              <div className="det-logo-wrap">
                <img
                  src={data.headerLogo ? getSafeImageUrl(data.headerLogo) : '/images/logo.png'}
                  alt="Entugga Safaris Logo"
                  className="det-logo-img"
                  crossOrigin="anonymous"
                />
              </div>
              <p className="det-company-name">Entugga Safaris</p>
            </div>

            {/* Minimal Header for Detailed View */}
            <div className="det-header">
              <span className="det-sub">{t('preparedFor', language)} {data.client || 'THE CLIENT'}</span>
              <h1 className="det-title">{data.name}</h1>
              <div className="det-meta">
                <span><Calendar size={14} /> {data.departure} — {data.arrival}</span>
                <span><Users size={14} /> {data.guests} {t('guests', language)}</span>
              </div>
            </div>

            {/* Alternating Days */}
            <div className="det-days-list">
              {data.days.map((day, idx) => {
                const isEven = idx % 2 === 1;
                return (
                  <div key={day.day} className={`det-day-block ${isEven ? 'row-reverse' : ''}`}>
                    {/* Image Side */}
                    <div className="det-img-col">
                      <div className="det-img-wrapper">
                        <img
                          src={getSafeImageUrl(day.image)}
                          alt={`Day ${day.day}`}
                          className="det-img"
                          crossOrigin="anonymous"
                        />
                      </div>
                    </div>

                    {/* Content Side */}
                    <div className="det-content-col">
                      <h3 className="det-day-lbl">{t('dayLabel', language)} {day.day}</h3>
                      <h2 className="det-day-title">{day.destination || day.items[0]?.activity || 'Location Explore'}</h2>

                      {/* 1. Description */}
                      <p className="det-day-desc">{day.description || t('dayDescFallback', language)}</p>

                      {/* 2. Main Destination Card (Engulfed) */}
                      {day.destination && (
                        <div className="det-section">
                          <h4 className="det-h4">{t('mainDestination', language)}</h4>
                          <div className="det-dest-card-full">
                            <div className="det-dest-header">
                              <div className="dest-card-icon">
                                <Compass size={22} />
                              </div>
                              <div className="dest-card-info">
                                <span className="dest-card-label">{t('todaysDestination', language)}</span>
                                <strong className="dest-card-name">{day.destination}</strong>
                              </div>
                              <ChevronRight size={18} className="dest-card-arrow" />
                            </div>

                            {/* Tags inside card */}
                            {day.destinationTags && day.destinationTags.length > 0 && (
                              <div className="dest-tags-inner">
                                {day.destinationTags.map(tag => (
                                  <span key={tag} className="dest-tag-pill-sm">{tag}</span>
                                ))}
                              </div>
                            )}

                            {/* Wildlife & Icons inside card */}
                            {day.destinationIcons && day.destinationIcons.length > 0 && (
                              <div className="dest-wildlife-inner">
                                <div className="wildlife-divider" />
                                <span className="wildlife-lbl-sm">{t('wildlifeAttractions', language)}</span>
                                <TravelIconDisplay iconIds={day.destinationIcons} size={56} showLabel={true} language={language} />
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* 3. Activities — Separated Cards */}
                      <div className="det-section">
                        <h4 className="det-h4">{t('dailyHighlights', language)}</h4>
                        <div className="det-activity-stack">
                          {day.items.map((item, i) => (
                            <div key={i} className="det-activity-item">
                              <div className="act-num">{String(i + 1).padStart(2, '0')}</div>
                              <div className="act-body">
                                <strong className="act-title">{item.activity}</strong>
                                <div className="act-meta">
                                  <span className="act-time"><Clock size={12} /> {item.time}</span>
                                  {item.notes && <span className="act-note">{item.notes}</span>}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* 4. Accommodation — Lodge-style Card */}
                      {day.accommodationName && day.accommodationName !== 'Select Accommodation' && (
                        <div className="det-section">
                          <h4 className="det-h4">{t('stayHere', language)}</h4>
                          <div className="det-accom-card-v2">
                            <div className="accom-v2-accent"></div>
                            <div className="accom-v2-content">
                              <div className="accom-v2-icon">
                                <Bed size={22} />
                              </div>
                              <div className="accom-v2-info">
                                <div className="accom-v2-stars">
                                  {[...Array(5)].map((_, si) => <Star key={si} size={10} fill="#0018FF" color="#0018FF" />)}
                                </div>
                                <strong className="accom-v2-name">{day.accommodationName}</strong>
                                <span className="accom-v2-desc">{t('accomFallbackDesc', language)}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 5. Meals — Visual Card */}
                      {day.mealPlan && (
                        <div className="det-section">
                          <h4 className="det-h4">{t('mealsAndDrinks', language)}</h4>
                          <div className="det-meal-card">
                            <div className="meal-icons-row">
                              <div className={`meal-tag ${['FB', 'HB', 'BB'].includes(day.mealPlan) ? 'included' : 'excluded'}`}>
                                <Coffee size={16} />
                                <span>{t('breakfast', language)}</span>
                                <span className="meal-status">{['FB', 'HB', 'BB'].includes(day.mealPlan) ? '✓' : '✗'}</span>
                              </div>
                              <div className={`meal-tag ${['FB', 'HB'].includes(day.mealPlan) ? 'included' : 'excluded'}`}>
                                <UtensilsCrossed size={16} />
                                <span>{t('lunch', language)}</span>
                                <span className="meal-status">{['FB', 'HB'].includes(day.mealPlan) ? '✓' : '✗'}</span>
                              </div>
                              <div className={`meal-tag ${['FB'].includes(day.mealPlan) ? 'included' : 'excluded'}`}>
                                <Moon size={16} />
                                <span>{t('dinner', language)}</span>
                                <span className="meal-status">{day.mealPlan === 'FB' ? '✓' : '✗'}</span>
                              </div>
                            </div>
                            <div className="meal-water-note">
                              <Droplets size={14} />
                              <span>{t('drinkingWaterIncluded', language)} &middot; {t('otherDrinksNotIncluded', language)}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <style jsx global>{`
        .itin-detail-root {
          position: relative;
          /* Deep safari-night gradient — works in Electron file:// context without external image dependency */
          background-image: linear-gradient(
            160deg,
            #0a1628 0%,
            #102a5a 30%,
            #1a3a5c 55%,
            #0d2137 80%,
            #091220 100%
          );
          background-size: cover;
          background-attachment: fixed;
          min-height: 100vh;
          padding: 2.5rem 1.5rem;
          font-family: 'Montserrat', 'Inter', sans-serif;
          margin: -1.5rem; /* Bleed over parent padding */
          border-radius: 0;
        }

        /* Decorative dots - Hidden when using background image */
        .bg-dots {
          display: none;
        }

        /* Back Button */
        .back-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #000;
          border: 1px solid rgba(255,255,255,0.1);
          color: white;
          font-size: 0.82rem;
          font-weight: 600;
          padding: 0.5rem 1rem;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.2s;
          margin-bottom: 1.5rem;
          backdrop-filter: blur(4px);
          position: relative;
          z-index: 5;
        }
        .back-btn:hover {
          background: #333;
          color: white;
        }

        /* Navigation Row */
        .detail-nav-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
          position: relative;
          z-index: 5;
        }

        /* Export Button */
        .export-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #000;
          border: 1px solid rgba(255,255,255,0.1);
          color: white;
          font-size: 0.82rem;
          font-weight: 700;
          padding: 0.55rem 1.25rem;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 4px 14px rgba(0,0,0,0.4);
          letter-spacing: 0.3px;
        }
        .export-btn:hover {
          background: #333;
          transform: translateY(-1px);
          box-shadow: 0 6px 18px rgba(0,0,0,0.5);
        }

        /* Language Toggle Button */
        .lang-toggle-btn {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          background: #fff;
          border: 1px solid #E5E7EB;
          color: #1a1c1e;
          font-size: 0.82rem;
          font-weight: 700;
          padding: 0.55rem 1.1rem;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 4px 14px rgba(0,0,0,0.15);
          letter-spacing: 0.5px;
        }
        .lang-toggle-btn:hover {
          background: #f3f4f6;
          transform: translateY(-1px);
          box-shadow: 0 6px 18px rgba(0,0,0,0.2);
        }
        .lang-toggle-btn.lang-active-es {
          background: #c60b1e;
          border-color: #c60b1e;
          color: #fff;
          box-shadow: 0 4px 14px rgba(198,11,30,0.35);
        }
        .lang-toggle-btn.lang-active-es:hover {
          background: #a50918;
          box-shadow: 0 6px 18px rgba(198,11,30,0.45);
        }

        /* Print Styles - Leveraging global standards from globals.css */
        @media print {
          /* Root reset for this specific full-page background view */
          .itin-detail-root { 
            background-image: linear-gradient(rgba(16, 42, 90, 0.4), rgba(16, 42, 90, 0.4)), url('https://images.unsplash.com/photo-1516426122078-c23e76319801?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80') !important;
            background-size: cover !important;
            background-position: center !important;
            background-attachment: scroll !important;
            margin: 0 !important; 
            padding: 40px 1.5rem !important;
            min-height: 0 !important;
            height: auto !important;
            display: block !important;
          }

          /* Tighten container spacing */
          .detail-container { 
            max-width: 100% !important; 
            gap: 1.25rem !important; 
            display: flex !important;
            flex-direction: column !important;
          }

          /* Prevent cards from breaking across pages */
          .day-card, .header-card { 
            break-inside: avoid; 
            page-break-inside: avoid;
            box-shadow: none !important; 
            border: 1px solid #eee !important; 
            background: white !important;
          }
        }

        .detail-container {
          width: 100%;
          max-width: 880px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 1.75rem;
          position: relative;
          z-index: 1;
        }

        /* ── Header Card ── */
        .header-card {
          background: #fff;
          border-radius: 25px;
          padding: 2rem;
          display: flex;
          align-items: center;
          gap: 2rem;
          box-shadow: 0 10px 40px rgba(0,0,0,0.2);
          animation: fadeSlideIn 0.4s ease;
        }

        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .header-icon-box {
          width: 130px;
          height: 130px;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          overflow: hidden;
        }
        .header-logo {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .header-info { flex: 1; }

        .header-title {
          font-weight: 900;
          font-size: clamp(1.4rem, 4vw, 2.4rem);
          color: #102a5a;
          margin: 0;
          letter-spacing: 2px;
          text-transform: uppercase;
        }

        .header-sub {
          font-weight: 700;
          font-size: 1rem;
          color: #102a5a;
          margin: 5px 0 1.25rem 0;
          letter-spacing: 0.5px;
        }

        .header-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 1.25rem;
          align-items: center;
        }

        .meta-tag {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.82rem;
        }

        .meta-label {
          color: #ff5e4d;
          font-weight: 700;
        }

        .meta-val {
          color: #102a5a;
          font-weight: 700;
        }

        .meta-icon {
          color: #ff5e4d;
          flex-shrink: 0;
        }

        /* ── Day Card ── */
        .day-card {
          background: #fff;
          border-radius: 25px;
          display: flex;
          align-items: center; /* Vertically center image and content */
          padding: 1.5rem;
          box-shadow: 0 10px 30px rgba(0,0,0,0.15);
          transition: transform 0.25s ease, box-shadow 0.3s ease;
          animation: fadeSlideIn 0.4s ease;
          /* Removed page-break-after to support single-strip pageless PDF export */
        }

        .day-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 16px 40px rgba(0,0,0,0.22);
        }

        .day-sidebar {
          width: 200px;
          height: 200px; /* Fixed height for uniform cards */
          position: relative;
          margin-right: 1.75rem;
          flex-shrink: 0;
        }

        .day-image {
          width: 100%;
          height: 100%;
          border-radius: 15px;
          object-fit: cover;
          background-color: #eee;
          display: block;
        }

        .day-label-overlay {
          position: absolute;
          bottom: 16px;
          right: 16px;
          text-align: right;
          color: white;
          line-height: 0.85;
          text-shadow: 2px 2px 6px rgba(0,0,0,0.6);
        }

        .day-text {
          font-size: 1rem;
          font-weight: 900;
          display: block;
          letter-spacing: 3px;
        }

        .day-number {
          font-size: 3.2rem;
          font-weight: 900;
          display: block;
        }

        .day-content {
          flex: 1;
          padding-top: 0.5rem;
          overflow: hidden;
        }

        /* ── Activity Table ── */
        .activity-table {
          width: 100%;
          border-collapse: collapse;
        }

        .activity-table th {
          text-align: left;
          color: #ff5e4d;
          font-size: 0.68rem;
          text-transform: uppercase;
          letter-spacing: 1.5px;
          padding-bottom: 1rem;
          padding-right: 2rem;
          font-weight: 700;
        }

        .activity-table th:last-child {
          padding-right: 0;
        }

        .activity-table td {
          padding: 1rem 0;
          padding-right: 2rem;
          font-size: 0.85rem;
          color: #111;
          font-weight: 700;
          border-bottom: 1px solid #f0f0f0;
          vertical-align: top;
        }

        .activity-table td:last-child {
          padding-right: 0;
        }

        .activity-table tr:last-child td {
          border-bottom: none;
        }

        .time-cell {
          width: 20%;
          display: flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
          color: #102a5a;
          font-weight: 700;
        }

        .time-icon {
          color: #ff5e4d;
          flex-shrink: 0;
        }

        .activity-cell {
          width: 55%;
          font-weight: 700;
          color: #1a1c1e;
        }

        .note-cell {
          width: 25%;
          color: #999;
          font-weight: 400;
          font-style: italic;
        }

        /* ── Tab Switcher ── */
        .tab-switcher {
          display: flex;
          justify-content: center;
          gap: 1rem;
          margin-bottom: 2.5rem;
          position: relative;
          z-index: 5;
        }
        .tab-btn {
          background: rgba(255, 255, 255, 0.8);
          backdrop-filter: blur(8px);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: #102a5a;
          padding: 0.6rem 1.5rem;
          border-radius: 30px;
          font-family: 'Inter', sans-serif;
          font-weight: 600;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 4px 15px rgba(0,0,0,0.05);
        }
        .tab-btn:hover {
          background: #fff;
          transform: translateY(-2px);
        }
        .tab-btn.active {
          background: #000;
          color: #fff;
          border-color: #000;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
        }

        .fade-in {
          animation: fadeIn 0.5s ease;
        }

        /* ── Logo Hero Column ── */
        .det-logo-hero {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          width: 100%;
          margin-bottom: 2.5rem;
          gap: 1rem;
        }
        .det-logo-wrap {
          width: 160px;
          height: 160px;
          border-radius: 24px;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #f8f9fa;
          border: 1px solid #e5e7eb;
          box-shadow: 0 8px 24px rgba(0,0,0,0.08);
        }
        .det-logo-img {
          max-width: 100%;
          max-height: 100%;
          width: auto;
          height: auto;
          object-fit: contain;
        }
        .det-company-name {
          font-family: 'Playfair Display', serif;
          font-size: 1.75rem;
          font-weight: 700;
          color: #1a1c1e;
          text-align: center;
          margin: 0;
          letter-spacing: 1px;
        }

        /* ── Detailed Preview Layout ── */
        .detailed-container {
          background: #fafafa;
          border-radius: 20px;
          padding: 4rem 2rem;
          position: relative;
          z-index: 5;
          max-width: 1000px;
          margin: 0 auto;
          box-shadow: 0 10px 40px rgba(0,0,0,0.15);
        }

        .det-header {
          text-align: center;
          margin-bottom: 4rem;
        }
        .det-sub {
          display: block;
          font-size: 0.75rem;
          font-weight: 800;
          color: #000;
          letter-spacing: 2px;
          text-transform: uppercase;
          margin-bottom: 1rem;
        }
        .det-title {
          font-family: 'Playfair Display', serif;
          font-size: 3rem;
          font-weight: 700;
          color: #1a1c1e;
          margin: 0 0 1rem 0;
          line-height: 1.1;
        }
        .det-meta {
          display: flex;
          justify-content: center;
          gap: 1.5rem;
          color: #000;
          font-size: 0.85rem;
          font-weight: 700;
        }
        .det-meta span {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .det-days-list {
          display: flex;
          flex-direction: column;
          gap: 5rem;
        }

        .det-day-block {
          display: flex;
          align-items: center;
          gap: 3rem;
          /* Removed page-break-after to support single-strip pageless PDF export */
          min-height: 800px; /* Approximate A4-like minimum height for visual balance */
        }
        .det-day-block.row-reverse {
          flex-direction: row-reverse;
        }

        .det-img-col {
          flex: 1;
        }
        .det-img-wrapper {
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 15px 35px rgba(0,0,0,0.1);
          aspect-ratio: 4/5;
        }
        .det-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s ease;
        }
        .det-day-block:hover .det-img {
          transform: scale(1.05);
        }

        .det-content-col {
          flex: 1.2;
          display: flex;
          flex-direction: column;
          text-align: center;
          align-items: center;
        }

        .det-day-lbl {
          font-size: 1.2rem;
          font-weight: 900;
          color: #000;
          letter-spacing: 3px;
          margin: 0 0 0.5rem 0;
          text-transform: uppercase;
        }
        .det-day-title {
          font-family: 'Playfair Display', serif;
          font-size: 2.2rem;
          font-weight: 700;
          color: #1a1c1e;
          margin: 0 0 1.25rem 0;
          line-height: 1.2;
        }
        .det-day-desc {
          font-size: 0.95rem;
          line-height: 1.7;
          color: #4b5563;
          margin: 0 0 2rem 0;
          max-width: 100%;
        }

        .det-h4 {
          font-size: 0.75rem;
          font-weight: 900;
          color: #0018FF;
          letter-spacing: 2px;
          text-transform: uppercase;
          margin: 0 0 1rem 0;
        }

        /* ── Re-organized Element Styles ── */
        .det-section {
          margin-bottom: 2rem;
          width: 100%;
        }

        /* ── Destination Card v2 ── */
        .det-dest-card {
          background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
          border: 1px solid #a7f3d0;
          border-radius: 16px;
          padding: 1.25rem 1.5rem;
          display: flex;
          align-items: center;
          gap: 1rem;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          cursor: default;
        }
        .det-dest-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(5, 150, 105, 0.1);
        }
        .dest-card-icon {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: #059669;
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 4px 12px rgba(5, 150, 105, 0.25);
        }
        .dest-card-info {
          flex: 1;
          text-align: left;
        }
        .dest-card-label {
          display: block;
          font-size: 0.65rem;
          font-weight: 700;
          color: #059669;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          margin-bottom: 2px;
        }
        .dest-card-name {
          display: block;
          font-family: 'Playfair Display', serif;
          font-size: 1.2rem;
          color: #064e3b;
        }
        .dest-card-arrow {
          color: #059669;
          flex-shrink: 0;
          opacity: 0.5;
        }

        .det-dest-card-full {
          display: flex;
          flex-direction: column;
          background: #fff;
          border-radius: 16px;
          border-left: 4px solid #000;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
          border: 1px solid #e5e7eb;
          border-left-width: 4px;
          border-left-color: #000;
          overflow: hidden;
          width: 100%;
        }
        .det-dest-header {
          display: flex;
          align-items: center;
          gap: 1.25rem;
          padding: 1.25rem 1.5rem;
          width: 100%;
        }
        .dest-card-icon {
          width: 44px;
          height: 44px;
          background: #000;
          color: white;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
        }
        .dest-card-info { flex: 1; }
        .dest-card-label {
          display: block;
          font-size: 0.75rem;
          color: #0018FF;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 2px;
        }
        .dest-card-name {
          display: block;
          font-family: 'Playfair Display', serif;
          font-size: 1.25rem;
          color: #000;
        }
        .dest-card-arrow { color: #000; opacity: 0.5; }

        .dest-tags-inner {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          padding: 0 1.5rem 1rem;
        }
        .dest-tag-pill-sm {
          font-size: 0.7rem;
          background: #f3f4f6;
          color: #000;
          padding: 3px 10px;
          border-radius: 20px;
          font-weight: 700;
          border: 1px solid #e5e7eb;
        }

        .dest-wildlife-inner {
          padding: 1rem 1.5rem 1.5rem;
          background: rgba(255, 255, 255, 0.4);
        }
        .wildlife-divider {
          height: 1px;
          background: #e5e7eb;
          margin-bottom: 1rem;
        }
        .wildlife-lbl-sm {
          display: block;
          font-size: 0.7rem;
          color: #000;
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          margin-bottom: 0.75rem;
        }



        /* ── Activity Stack (Separated Cards) ── */
        .det-activity-stack {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          width: 100%;
        }
        .det-activity-item {
          background: #fff;
          border: 1px solid #f3f4f6;
          border-radius: 14px;
          padding: 1rem 1.25rem;
          display: flex;
          align-items: center;
          gap: 1rem;
          transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
          box-shadow: 0 2px 8px rgba(0,0,0,0.03);
        }
        .det-activity-item:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(0,0,0,0.06);
          border-color: #000;
        }
        .act-num {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          background: #000;
          color: #fff;
          font-size: 0.75rem;
          font-weight: 900;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          letter-spacing: 0.5px;
        }
        .act-body {
          flex: 1;
          text-align: left;
        }
        .act-title {
          display: block;
          font-size: 0.88rem;
          color: #1a1c1e;
          margin-bottom: 4px;
        }
        .act-meta {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .act-time {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.72rem;
          font-weight: 800;
          color: #000;
        }
        .act-note {
          font-size: 0.72rem;
          color: #000;
          font-weight: 600;
          font-style: italic;
        }

        /* ── Accommodation Card v2 ── */
        .det-accom-card-v2 {
          background: #fff;
          border-radius: 16px;
          overflow: hidden;
          border: 1px solid #f3f4f6;
          box-shadow: 0 4px 14px rgba(0,0,0,0.04);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .det-accom-card-v2:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 30px rgba(0,0,0,0.08);
        }
        .accom-v2-accent {
          height: 4px;
          background: #000;
        }
        .accom-v2-content {
          padding: 1.25rem 1.5rem;
          display: flex;
          align-items: center;
          gap: 1rem;
        }
        .accom-v2-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          color: #000;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .accom-v2-info {
          flex: 1;
          text-align: left;
        }
        .accom-v2-stars {
          display: flex;
          gap: 2px;
          margin-bottom: 4px;
        }
        .accom-v2-name {
          display: block;
          font-family: 'Playfair Display', serif;
          font-size: 1.1rem;
          color: #1a1c1e;
          margin-bottom: 4px;
        }
        .accom-v2-desc {
          display: block;
          font-size: 0.75rem;
          color: #000;
          font-weight: 600;
          line-height: 1.4;
        }

        /* ── Meal Details Card ── */
        .det-meal-card {
          background: #fff;
          border: 1px solid #f3f4f6;
          border-radius: 16px;
          padding: 1.25rem;
          box-shadow: 0 4px 14px rgba(0,0,0,0.03);
        }
        .meal-icons-row {
          display: flex;
          gap: 0.75rem;
          margin-bottom: 1rem;
          flex-wrap: wrap;
        }
        .meal-tag {
          flex: 1;
          min-width: 90px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          padding: 0.85rem 0.5rem;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 600;
          transition: transform 0.2s;
        }
        .meal-tag:hover {
          transform: translateY(-2px);
        }
        .meal-tag.included {
          background: #f3f4f6;
          color: #000;
          border: 1px solid #e5e7eb;
        }
        .meal-tag.excluded {
          background: #fef2f2;
          color: #9ca3af;
          border: 1px solid #fecaca;
        }
        .meal-status {
          font-size: 1rem;
          font-weight: 800;
        }
        .meal-tag.included .meal-status {
          color: #000;
        }
        .meal-tag.excluded .meal-status {
          color: #ef4444;
        }
        .meal-water-note {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          font-size: 0.72rem;
          color: #000;
          font-weight: 700;
          padding-top: 0.5rem;
          border-top: 1px solid #f3f4f6;
        }
        .meal-water-note svg {
          color: #60a5fa;
        }

        /* ── Responsive ── */
        @media (max-width: 900px) {
          .det-day-block, .det-day-block.row-reverse {
            flex-direction: column;
            gap: 2rem;
          }
          .det-img-wrapper {
            aspect-ratio: 16/9;
          }
          .detailed-container {
            padding: 2rem 1.5rem;
          }
          .det-title {
            font-size: 2.2rem;
          }
        }

        @media (max-width: 768px) {
          .itin-detail-root { padding: 1.5rem 1rem; margin: -1rem; }
          .day-card { flex-direction: column; }
          .day-sidebar { width: 100%; margin-right: 0; margin-bottom: 1.25rem; height: 180px; }
          .header-card { flex-direction: column; text-align: center; }
          .header-icon-box { margin: 0 auto; }
          .header-meta { justify-content: center; }
          .detail-container { gap: 1.25rem; }
          .det-activity-stack { gap: 0.5rem; }
          .meal-icons-row { flex-direction: column; }
        }
      `}</style>
    </>
  );
}
