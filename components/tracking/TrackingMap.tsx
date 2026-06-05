"use client";

import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap, LayersControl, Circle } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css";
import "leaflet-defaulticon-compatibility";
import L from "leaflet";
import { Map as MapIcon } from "lucide-react";

// ── Smooth pan/zoom updater ──
function MapViewUpdater({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom, { animate: true, duration: 1.2 });
  }, [center, zoom, map]);
  return null;
}

interface TrackingMapProps {
  center: { lat: number; lon: number; label: string };
  zoom?: number;
  tripId?: string;
  activityStatus?: string;
  activityTitle?: string;
}

export default function TrackingMap({
  center,
  zoom = 13,
  tripId,
  activityStatus = "Operational",
  activityTitle,
}: TrackingMapProps) {
  // ── Google-style drop-pin marker ──
  const customIcon = React.useMemo(() => {
    if (typeof L === "undefined" || !L.divIcon) return undefined;
    return L.divIcon({
      className: "gmap-marker-icon",
      html: `
        <div class="gmap-pin-wrap">
          <div class="gmap-ping"></div>
          <div class="gmap-pin">
            <svg width="30" height="42" viewBox="0 0 30 42" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M15 0C6.716 0 0 6.716 0 15c0 10.969 13.17 25.313 13.73 25.93a1.685 1.685 0 002.54 0C16.83 40.313 30 25.969 30 15 30 6.716 23.284 0 15 0z" fill="#EA4335"/>
              <circle cx="15" cy="14.5" r="6" fill="white"/>
            </svg>
          </div>
          <div class="gmap-shadow"></div>
        </div>
      `,
      iconSize: [30, 42],
      iconAnchor: [15, 42],
      popupAnchor: [0, -42],
    });
  }, []);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  return (
    <div style={{ height: "100%", width: "100%", position: "relative", background: "#e5e3df" }}>
      {mounted && (
        <div style={{ height: "100%", width: "100%" }}>
          <MapContainer
            center={[center.lat, center.lon]}
            zoom={zoom}
            scrollWheelZoom={true}
            style={{ height: "100%", width: "100%" }}
          >

            <LayersControl position="topright">
              {/* ── Default: Google Maps Roadmap (exact match to reference) ── */}
              <LayersControl.BaseLayer checked name="Default">
                <TileLayer
                  attribution='&copy; Google Maps'
                  url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
                  maxZoom={21}
                />
              </LayersControl.BaseLayer>

              {/* ── Satellite + Labels (Google Hybrid) ── */}
              <LayersControl.BaseLayer name="Satellite">
                <TileLayer
                  attribution='&copy; Google Maps'
                  url="https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"
                  maxZoom={21}
                />
              </LayersControl.BaseLayer>

              {/* ── Terrain ── */}
              <LayersControl.BaseLayer name="Terrain">
                <TileLayer
                  attribution='&copy; Google Maps'
                  url="https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}"
                  maxZoom={21}
                />
              </LayersControl.BaseLayer>
            </LayersControl>

            {/* Soft operational radius */}
            <Circle
              center={[center.lat, center.lon]}
              radius={2500}
              pathOptions={{
                color: "#4285F4",
                weight: 1.5,
                opacity: 0.25,
                fillColor: "#4285F4",
                fillOpacity: 0.05,
                dashArray: "6 4",
              }}
            />

            {/* Main Marker */}
            <Marker position={[center.lat, center.lon]} icon={customIcon}>
              <Popup className="gmap-popup">
                <div style={{ minWidth: "200px", fontFamily: "'Roboto', 'Inter', sans-serif" }}>
                  {/* Header */}
                  <div style={{ padding: "12px 14px 8px", borderBottom: "1px solid #f0f0f0" }}>
                    <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "#202124", lineHeight: 1.3 }}>
                      {center.label}
                    </div>
                    {activityTitle && (
                      <div style={{ fontSize: "0.78rem", color: "#5f6368", marginTop: 3 }}>
                        {activityTitle}
                      </div>
                    )}
                  </div>
                  {/* Status + Info */}
                  <div style={{ padding: "8px 14px 10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <div style={{
                        width: 8, height: 8, borderRadius: "50%",
                        background: activityStatus === "LIVE" ? "#34A853" : "#FBBC04",
                        boxShadow: activityStatus === "LIVE" ? "0 0 6px #34A853" : "none",
                      }} />
                      <span style={{
                        fontSize: "0.68rem", fontWeight: 700,
                        color: activityStatus === "LIVE" ? "#34A853" : "#FBBC04",
                        textTransform: "uppercase", letterSpacing: "0.04em",
                      }}>
                        {activityStatus}
                      </span>
                    </div>
                    {tripId && (
                      <span style={{ fontSize: "0.65rem", color: "#9aa0a6", fontWeight: 600 }}>
                        #{tripId}
                      </span>
                    )}
                  </div>
                  {/* Coords bar */}
                  <div style={{
                    padding: "7px 14px", background: "#f8f9fa", borderTop: "1px solid #f0f0f0",
                    display: "flex", alignItems: "center", gap: 6,
                    fontSize: "0.65rem", color: "#80868b", fontFamily: "'Roboto Mono', monospace",
                  }}>
                    <MapIcon size={11} />
                    {center.lat.toFixed(5)}, {center.lon.toFixed(5)}
                  </div>
                </div>
              </Popup>
            </Marker>

            <MapViewUpdater center={[center.lat, center.lon]} zoom={zoom} />
          </MapContainer>
        </div>
      )}

      <style jsx global>{`
        /* ─── Google Maps-style Pin ─── */
        .gmap-marker-icon {
          background: none !important;
          border: none !important;
        }
        .gmap-pin-wrap {
          position: relative;
          width: 30px;
          height: 42px;
        }
        .gmap-pin {
          position: relative;
          z-index: 2;
          filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
          animation: gmapBounceIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .gmap-ping {
          position: absolute;
          bottom: -2px;
          left: 50%;
          transform: translateX(-50%);
          width: 20px;
          height: 20px;
          background: rgba(234, 67, 53, 0.25);
          border-radius: 50%;
          animation: gmapPing 2s ease-out infinite;
          z-index: 1;
        }
        .gmap-shadow {
          position: absolute;
          bottom: -4px;
          left: 50%;
          transform: translateX(-50%);
          width: 16px;
          height: 6px;
          background: rgba(0,0,0,0.15);
          border-radius: 50%;
          filter: blur(2px);
          z-index: 0;
        }

        @keyframes gmapPing {
          0% { transform: translateX(-50%) scale(1); opacity: 0.6; }
          100% { transform: translateX(-50%) scale(3); opacity: 0; }
        }
        @keyframes gmapBounceIn {
          0% { transform: translateY(-30px); opacity: 0; }
          60% { transform: translateY(4px); opacity: 1; }
          100% { transform: translateY(0); }
        }

        /* ─── Map Container ─── */
        .leaflet-container {
          background: #e5e3df;
          font-family: 'Roboto', 'Inter', sans-serif;
        }

        /* ─── Popup (Google-style card feel) ─── */
        .gmap-popup .leaflet-popup-content-wrapper {
          border-radius: 8px;
          padding: 0;
          box-shadow: 0 1px 6px rgba(60,64,67,0.28), 0 2px 10px rgba(60,64,67,0.15);
          border: none;
          overflow: hidden;
        }
        .gmap-popup .leaflet-popup-content {
          margin: 0;
        }
        .gmap-popup .leaflet-popup-tip-container {
          margin-top: -1px;
        }
        .gmap-popup .leaflet-popup-tip {
          box-shadow: 0 1px 4px rgba(60,64,67,0.2);
        }
        .gmap-popup .leaflet-popup-close-button {
          color: #5f6368 !important;
          font-size: 20px !important;
          padding: 6px 8px !important;
        }

        /* ─── Layers Control (Google Maps style) ─── */
        .leaflet-control-layers {
          border-radius: 8px !important;
          border: none !important;
          box-shadow: 0 1px 5px rgba(0,0,0,0.15) !important;
          padding: 6px 10px !important;
          background: white !important;
          font-family: 'Roboto', 'Inter', sans-serif !important;
          font-size: 0.8rem !important;
          font-weight: 500 !important;
          color: #3c4043 !important;
        }
        .leaflet-control-layers-toggle {
          width: 36px !important;
          height: 36px !important;
          border-radius: 8px !important;
          background-color: white !important;
          box-shadow: 0 1px 5px rgba(0,0,0,0.15) !important;
        }
        .leaflet-control-layers label {
          margin-bottom: 2px;
          cursor: pointer;
        }
        .leaflet-control-layers-separator {
          border-top: 1px solid #e8eaed !important;
          margin: 4px 0 !important;
        }

        /* ─── Zoom Controls (Google Maps style) ─── */
        .leaflet-control-zoom {
          border: none !important;
          border-radius: 8px !important;
          overflow: hidden;
          box-shadow: 0 1px 5px rgba(0,0,0,0.15) !important;
        }

        .leaflet-control-zoom a {
          width: 40px !important;
          height: 40px !important;
          line-height: 40px !important;
          font-size: 18px !important;
          color: #666 !important;
          background: white !important;
          border-bottom: 1px solid #e8eaed !important;
        }
        .leaflet-control-zoom a:hover {
          background: #f1f3f4 !important;
          color: #202124 !important;
        }

        /* ─── Attribution (subtle) ─── */
        .leaflet-control-attribution {
          font-size: 10px !important;
          background: rgba(255,255,255,0.7) !important;
          padding: 2px 5px !important;
          color: #70757a !important;
        }
        .leaflet-control-attribution a {
          color: #70757a !important;
        }
      `}</style>
    </div>
  );
}
