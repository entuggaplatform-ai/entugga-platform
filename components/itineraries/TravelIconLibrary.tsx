

"use client";

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, X, Check } from 'lucide-react';
import { Icon, addIcon, loadIcons } from '@iconify/react';
import { TRAVEL_ICONS, ICON_CATEGORIES, TravelIcon } from './travelIconData';
import { translateIconName, type Language } from '@/utils/translations';

// ─── Black-enforcement strategy ───────────────────────────────────────────────
//
// game-icons SVGs embed their own fill/stroke values internally, so simply
// setting `color` or `fill` on the wrapper is not enough. We use THREE layers:
//
//  1. `color` prop on <Icon> → sets CSS currentColor (works for icons that
//     already reference currentColor internally)
//  2. Inline style `fill: '#000000'` + `color: '#000000'` on the <Icon> element
//  3. A global CSS rule targeting `svg *` that forces fill to inherit
//  4. CSS filter `brightness(0)` as the nuclear fallback — this converts ANY
//     coloured SVG to pure black by zeroing all luminance channels, regardless
//     of how the SVG is internally structured. It works on every icon.
//
// The CSS is injected as a <style> tag once on first mount, scoped to the
// class `.travel-icon-black` so it never bleeds into the rest of the app.

const BLACK_ICON_CLASS = 'travel-icon-black';

let styleInjected = false;
function injectBlackIconStyle() {
    if (styleInjected || typeof document === 'undefined') return;
    styleInjected = true;
    const style = document.createElement('style');
    style.textContent = `
        /* Force all travel icons to pure black silhouettes */
        .${BLACK_ICON_CLASS} svg {
            color: #000000 !important;
            fill: #000000 !important;
        }
        .${BLACK_ICON_CLASS} svg path,
        .${BLACK_ICON_CLASS} svg circle,
        .${BLACK_ICON_CLASS} svg rect,
        .${BLACK_ICON_CLASS} svg polygon,
        .${BLACK_ICON_CLASS} svg ellipse,
        .${BLACK_ICON_CLASS} svg polyline,
        .${BLACK_ICON_CLASS} svg line,
        .${BLACK_ICON_CLASS} svg g {
            fill: #000000 !important;
            stroke: none !important;
            color: #000000 !important;
        }
        /*
          Nuclear fallback: brightness(0) strips all colour channels,
          turning any coloured SVG into a pure black silhouette.
          This works even when fill is hard-coded inside the SVG markup.
        */
        .${BLACK_ICON_CLASS} svg {
            filter: brightness(0);
        }
    `;
    document.head.appendChild(style);
}

/**
 * Pre-registers all travel icons with the Iconify registry.
 * This makes them available synchronously on the client, eliminating
 * loading flicker and and ensuring they show up on the first render.
 */
let iconsPreloaded = false;
function preloadTravelIcons() {
    if (iconsPreloaded) return;
    iconsPreloaded = true;
    
    // We only need to register the icon identifiers to trigger background fetching
    // or we can bundle the most critical ones. Since they are all in one list,
    // we iterate and ensure Iconify is aware of them.
    // For ultra-fast loading, we use Iconify's loadIcons to pre-fetch 
    // the entire set into the local cache.
    const iconNames = TRAVEL_ICONS.map(i => i.iconifyName).filter(Boolean);
    loadIcons(iconNames, (loaded, missing, pending, total) => {
        // console.log(`Icons loaded: ${loaded.length}/${total}`);
    });
}

// ─── SafeIcon ─────────────────────────────────────────────────────────────────
// Renders an Iconify icon with black enforcement + emoji fallback.
// If Iconify returns a 1×1 placeholder (unknown icon), we fall back to the
// entry's emoji character. The emoji is also darkened to near-black via filter.

interface SafeIconProps {
    icon: TravelIcon;
    size?: number;
    /** Set false to skip black enforcement, e.g. for coloured decorative badges */
    forceBlack?: boolean;
    style?: React.CSSProperties;
    className?: string;
}

function SafeIcon({ icon, size = 24, forceBlack = true, style, className }: SafeIconProps) {
    const wrapperRef = useRef<HTMLSpanElement>(null);
    const [useFallback, setUseFallback] = useState(false);

    // Inject global CSS and warm the icon cache on first render
    useEffect(() => { 
        injectBlackIconStyle(); 
        preloadTravelIcons();
    }, []);

    // Reset failed state whenever the icon name changes
    useEffect(() => { setUseFallback(false); }, [icon.iconifyName]);

    /**
     * Detection Logic:
     * 1. Check immediately for cached icons.
     * 2. Use MutationObserver to detect SVG injection by Iconify.
     * 3. Use a 2-3s timeout as a safety fallback to emoji if the icon fails to load.
     */
    useEffect(() => {
        if (!icon.iconifyName) {
            setUseFallback(true);
            return;
        }

        const checkSvg = () => {
            if (!wrapperRef.current) return false;
            const svg = wrapperRef.current.querySelector('svg');
            if (svg) {
                const w = svg.getAttribute('width') ?? '';
                const h = svg.getAttribute('height') ?? '';
                const hasNoContent = svg.children.length === 0;
                const isPlaceholder = (w === '1' && h === '1') || (w === '0' && h === '0');
                if (hasNoContent || isPlaceholder) {
                    setUseFallback(true);
                    return true;
                }
                setUseFallback(false);
                return true;
            }
            return false;
        };

        // 1. Initial check (for cached icons)
        if (checkSvg()) return;

        // 2. Observe for changes (Iconify injecting SVG)
        const observer = new MutationObserver(() => {
            if (checkSvg()) observer.disconnect();
        });

        if (wrapperRef.current) {
            observer.observe(wrapperRef.current, { childList: true, subtree: true });
        }

        // 3. Safety fallback (3 seconds)
        const timer = setTimeout(() => {
            if (!wrapperRef.current?.querySelector('svg')) {
                setUseFallback(true);
            }
            observer.disconnect();
        }, 3000);

        return () => {
            observer.disconnect();
            clearTimeout(timer);
        };
    }, [icon.iconifyName]);

    // ── Emoji fallback ──────────────────────────────────────────────────────
    if (useFallback || !icon.iconifyName) {
        return (
            <span
                className={className}
                style={{
                    fontSize: size * 0.82,
                    lineHeight: 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: size,
                    height: size,
                    // grayscale + brightness(0) darkens the emoji to near-black
                    filter: forceBlack
                        ? 'grayscale(1) brightness(0) contrast(1)'
                        : undefined,
                    ...style,
                }}
                aria-label={icon.name}
            >
                {icon.emoji ?? '🐾'}
            </span>
        );
    }

    // ── Iconify render with black enforcement ───────────────────────────────
    return (
        <span
            ref={wrapperRef}
            className={`${forceBlack ? BLACK_ICON_CLASS : ''} ${className ?? ''}`.trim()}
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                ...style,
            }}
            aria-label={icon.name}
        >
            <Icon
                icon={icon.iconifyName}
                width={size}
                height={size}
                // Layer 1: Iconify's own color prop — sets CSS currentColor
                color="#000000"
                style={{
                    // Layer 2: inline style fill & color
                    color: '#000000',
                    fill: '#000000',
                    display: 'block',
                    flexShrink: 0,
                }}
            />
        </span>
    );
}

// ─── Icon Picker (for EditDayModal) ──────────────────────────────────────────

interface PickerProps {
    selected: string[];
    onChange: (ids: string[]) => void;
    maxSelections?: number;
}

export function TravelIconPicker({ selected, onChange, maxSelections = 12 }: PickerProps) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [activeCat, setActiveCat] = useState<string>('All');
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const filtered = useMemo(() => {
        let list = TRAVEL_ICONS;
        if (activeCat !== 'All') list = list.filter(i => i.category === activeCat);
        if (search.trim()) {
            const q = search.toLowerCase();
            list = list.filter(i =>
                i.name.toLowerCase().includes(q) ||
                i.category.toLowerCase().includes(q)
            );
        }
        return list;
    }, [activeCat, search]);

    const toggle = (id: string) => {
        if (selected.includes(id)) {
            onChange(selected.filter(s => s !== id));
        } else if (selected.length < maxSelections) {
            onChange([...selected, id]);
        }
    };

    return (
        <div className="icon-picker-root" ref={ref}>
            <button type="button" className="icon-picker-trigger" onClick={() => setOpen(!open)}>
                {selected.length === 0
                    ? '🐾 Select Wildlife & Attractions'
                    : `${selected.length} icon${selected.length > 1 ? 's' : ''} selected`}
                <span className="icon-picker-count">{selected.length}/{maxSelections}</span>
            </button>

            {/* Selected icons preview row */}
            {selected.length > 0 && (
                <div className="icon-picker-preview">
                    {selected.map(id => {
                        const icon = TRAVEL_ICONS.find(i => i.id === id);
                        return icon ? (
                            <span
                                key={id}
                                className="icon-preview-chip"
                                title={icon.name}
                                onClick={() => toggle(id)}
                            >
                                <SafeIcon icon={icon} size={16} forceBlack />
                                <X size={10} />
                            </span>
                        ) : null;
                    })}
                </div>
            )}

            {open && (
                <div className="icon-picker-dropdown">
                    {/* Search */}
                    <div className="icon-picker-search">
                        <Search size={14} />
                        <input
                            type="text"
                            placeholder="Search icons..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>

                    {/* Category tabs */}
                    <div className="icon-picker-cats">
                        <button
                            className={`ip-cat-btn ${activeCat === 'All' ? 'active' : ''}`}
                            onClick={() => setActiveCat('All')}
                        >
                            All
                        </button>
                        {ICON_CATEGORIES.map(cat => (
                            <button
                                key={cat}
                                className={`ip-cat-btn ${activeCat === cat ? 'active' : ''}`}
                                onClick={() => setActiveCat(cat)}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    {/* Icon grid */}
                    <div className="icon-picker-grid">
                        {filtered.map(icon => {
                            const isSelected = selected.includes(icon.id);
                            return (
                                <button
                                    key={icon.id}
                                    type="button"
                                    className={`ip-icon-btn ${isSelected ? 'selected' : ''}`}
                                    onClick={() => toggle(icon.id)}
                                    title={icon.name}
                                >
                                    <span className="ip-emoji">
                                        <SafeIcon icon={icon} size={24} forceBlack />
                                    </span>
                                    <span className="ip-label">{icon.name}</span>
                                    {isSelected && (
                                        <span className="ip-check"><Check size={10} /></span>
                                    )}
                                </button>
                            );
                        })}
                        {filtered.length === 0 && (
                            <div className="ip-empty">No icons match your search</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Icon Display (for Detailed Preview) ─────────────────────────────────────
// Uniform-height pure-black silhouettes, tiny subtitle labels, clean grid.

interface DisplayProps {
    iconIds: string[];
    size?: number;
    showLabel?: boolean;
    language?: Language;
}

export function TravelIconDisplay({ iconIds, size = 56, showLabel = true, language = 'en' }: DisplayProps) {
    const icons = iconIds
        .map(id => TRAVEL_ICONS.find(i => i.id === id))
        .filter(Boolean) as TravelIcon[];

    if (icons.length === 0) return null;

    return (
        <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, 1fr)',
            gap: '20px 12px',
            width: '100%',
            marginTop: '12px',
        }}>
            {icons.map(icon => (
                <div key={icon.id} style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '6px',
                }}>
                    {/*
                      Fixed-height container so all icons sit on the same
                      baseline regardless of their individual aspect ratios.
                    */}
                    <div style={{
                        height: size,
                        width: '100%',
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: 'center',
                    }}>
                        <SafeIcon
                            icon={icon}
                            size={size}
                            forceBlack
                            style={{ maxWidth: size * 1.4 }}
                        />
                    </div>

                    {showLabel && (
                        <span style={{
                            fontSize: '9px',
                            fontWeight: 500,
                            color: '#444',
                            textAlign: 'center',
                            lineHeight: 1.25,
                            maxWidth: size * 1.4,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: 'block',
                        }}>
                            {translateIconName(icon.name, language || 'en')}
                        </span>
                    )}
                </div>
            ))}
        </div>
    );
}

// ─── Destination Tag Input ───────────────────────────────────────────────────

interface TagInputProps {
    tags: string[];
    onChange: (tags: string[]) => void;
    placeholder?: string;
}

export function DestinationTagInput({ tags, onChange, placeholder = 'Add a tag...' }: TagInputProps) {
    const [input, setInput] = useState('');

    const addTag = () => {
        const val = input.trim();
        if (val && !tags.includes(val)) {
            onChange([...tags, val]);
            setInput('');
        }
    };

    const removeTag = (tag: string) => {
        onChange(tags.filter(t => t !== tag));
    };

    return (
        <div className="dest-tag-input-root">
            <div className="dest-tag-list">
                {tags.map(tag => (
                    <span key={tag} className="dest-tag-pill">
                        {tag}
                        <button type="button" onClick={() => removeTag(tag)}>
                            <X size={10} />
                        </button>
                    </span>
                ))}
            </div>
            <div className="dest-tag-input-row">
                <input
                    type="text"
                    className="field-input"
                    value={input}
                    placeholder={placeholder}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => {
                        if (e.key === 'Enter') { e.preventDefault(); addTag(); }
                    }}
                />
                <button type="button" className="dest-tag-add-btn" onClick={addTag}>+</button>
            </div>
        </div>
    );
}