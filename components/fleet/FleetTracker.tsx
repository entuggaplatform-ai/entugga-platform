"use client";

import React, { useState, useEffect } from 'react';
import { 
  Car, Shield, Info, Plus, Search, 
  Settings, User, MapPin, Gauge, 
  Calendar, CreditCard, ChevronRight,
  AlertTriangle, CheckCircle2, MoreHorizontal,
  Navigation
} from 'lucide-react';
import { fleetDB } from '@/utils/db';

interface Vehicle {
  id: string;
  plate: string;
  model: string;
  driver: string;
  status: 'Active' | 'Maintenance' | 'Incident';
  mileage: number;
  lastService: string;
  nextService: string;
  insuranceExpiry: string;
  location?: string;
  assignedTripId?: string;
}

export default function FleetTracker({ hideHeader = false, trips = [], itineraries = [] }: { hideHeader?: boolean, trips?: any[], itineraries?: any[] }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newVehicle, setNewVehicle] = useState<Partial<Vehicle>>({
    status: 'Active',
    mileage: 0
  });

  useEffect(() => {
    loadFleet();
  }, []);

  async function loadFleet() {
    try {
      const data = await fleetDB.getAll();
      setVehicles(data as Vehicle[]);
    } catch (err) {
      console.error("Failed to load fleet", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleAdd() {
    if (!newVehicle.plate || !newVehicle.model) return;
    setLoading(true);
    try {
      await fleetDB.save(newVehicle);
      await loadFleet();
      setShowAdd(false);
      setNewVehicle({ status: 'Active', mileage: 0 });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const filtered = vehicles.filter(v => 
    v.plate.toLowerCase().includes(search.toLowerCase()) ||
    v.model.toLowerCase().includes(search.toLowerCase()) ||
    v.driver.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={containerStyle}>
      {/* Header */}
      {!hideHeader && (
        <div style={headerStyle}>
          <div>
            <h2 style={titleStyle}>Fleet Management</h2>
            <p style={subtitleStyle}>Real-time tracking and maintenance of safari vehicles</p>
          </div>
          <button style={addBtnStyle} onClick={() => setShowAdd(!showAdd)}>
            {showAdd ? 'Cancel' : <><Plus size={16} /> Add Vehicle</>}
          </button>
        </div>
      )}

      {showAdd && (
        <div style={formStyle}>
          <div style={gridStyle}>
            <div style={fieldGroupStyle}>
              <label style={labelStyle}>Plate Number</label>
              <input 
                style={inputStyle} 
                value={newVehicle.plate || ''} 
                onChange={e => setNewVehicle({...newVehicle, plate: e.target.value})}
                placeholder="UAL 542X"
              />
            </div>
            <div style={fieldGroupStyle}>
              <label style={labelStyle}>Model / Type</label>
              <input 
                style={inputStyle} 
                value={newVehicle.model || ''} 
                onChange={e => setNewVehicle({...newVehicle, model: e.target.value})}
                placeholder="Toyota Land Cruiser V8"
              />
            </div>
            <div style={fieldGroupStyle}>
              <label style={labelStyle}>Assigned Driver</label>
              <input 
                style={inputStyle} 
                value={newVehicle.driver || ''} 
                onChange={e => setNewVehicle({...newVehicle, driver: e.target.value})}
                placeholder="Driver Name"
              />
            </div>
            <div style={fieldGroupStyle}>
              <label style={labelStyle}>Current Mileage (KM)</label>
              <input 
                style={inputStyle} 
                type="number"
                value={newVehicle.mileage || 0} 
                onChange={e => setNewVehicle({...newVehicle, mileage: parseInt(e.target.value)})}
              />
            </div>
            <div style={fieldGroupStyle}>
              <label style={labelStyle}>Linked Safari Mission</label>
              <select 
                style={inputStyle} 
                value={newVehicle.assignedTripId || ''} 
                onChange={e => setNewVehicle({...newVehicle, assignedTripId: e.target.value})}
              >
                <option value="">Unassigned (Standby)</option>
                {(() => {
                  const itinIds = new Set(itineraries.map(i => i.id));
                  const allOptions = [
                    ...itineraries.map(it => ({ id: it.id, label: `${it.code || it.id} - ${it.name || it.title || 'Untitled'}` })),
                    ...trips.filter(t => !itinIds.has(t.id)).map(t => ({ id: t.id, label: `${t.id} - ${t.title}` }))
                  ];
                  allOptions.sort((a, b) => a.label.localeCompare(b.label));
                  return allOptions.map(opt => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ));
                })()}
              </select>
            </div>
          </div>
          <button style={saveBtnStyle} onClick={handleAdd}>Save Vehicle</button>
        </div>
      )}

      {/* Search & Stats */}
      <div style={controlsStyle}>
        <div style={searchWrapStyle}>
          <Search size={16} style={{ color: '#94a3b8' }} />
          <input 
            style={searchInputStyle} 
            placeholder="Search by plate, model, driver..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div style={statsRowStyle}>
          <div style={miniStatStyle}>
            <span style={{ color: '#059669', fontWeight: 700 }}>{vehicles.filter(v => v.status === 'Active').length}</span>
            <span style={{ color: '#64748b' }}>Active</span>
          </div>
          <div style={miniStatStyle}>
            <span style={{ color: '#ca8a04', fontWeight: 700 }}>{vehicles.filter(v => v.status === 'Maintenance').length}</span>
            <span style={{ color: '#64748b' }}>Service</span>
          </div>
        </div>
      </div>

      {/* Fleet List */}
      <div style={listStyle}>
        {filtered.map(vehicle => (
          <div key={vehicle.id} style={cardStyle}>
            <div style={cardHeaderStyle}>
              <div style={vehicleInfoStyle}>
                <div style={iconBoxStyle}>
                  <Car size={20} style={{ color: '#334155' }} />
                </div>
                <div>
                  <h4 style={vehiclePlateStyle}>{vehicle.plate}</h4>
                  <p style={vehicleModelStyle}>{vehicle.model}</p>
                </div>
              </div>
              <StatusBadge status={vehicle.status} />
            </div>

            <div style={cardBodyStyle}>
              <div style={gridStyle}>
                <div style={infoItemStyle}>
                  <User size={14} style={{ color: '#94a3b8' }} />
                  <span>{vehicle.driver}</span>
                </div>
                <div style={infoItemStyle}>
                  <Gauge size={14} style={{ color: '#94a3b8' }} />
                  <span>{vehicle.mileage?.toLocaleString()} KM</span>
                </div>
                <div style={infoItemStyle}>
                  <Calendar size={14} style={{ color: '#94a3b8' }} />
                  <span>Next: {vehicle.nextService || 'TBD'}</span>
                </div>
                <div style={infoItemStyle}>
                  <Shield size={14} style={{ color: '#94a3b8' }} />
                  <span>Ins: {vehicle.insuranceExpiry || 'TBD'}</span>
                </div>
                <div style={{ ...infoItemStyle, gridColumn: 'span 2', marginTop: 4, padding: '4px 8px', background: '#f8fafc', borderRadius: 6 }}>
                  <Navigation size={12} style={{ color: vehicle.assignedTripId ? '#D97706' : '#94a3b8' }} />
                  <span style={{ fontWeight: 700, color: vehicle.assignedTripId ? '#0f172a' : '#64748b' }}>
                    {vehicle.assignedTripId ? `Assigned: ${vehicle.assignedTripId}` : 'Standby / Unassigned'}
                  </span>
                </div>
              </div>
            </div>

            <div style={cardFooterStyle}>
              <button style={actionBtnStyle}><Settings size={14} /> Details</button>
              <button style={actionBtnStyle}><HistoryIcon size={14} /> Service History</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: Vehicle['status'] }) {
  const colors = {
    Active: { bg: '#ecfdf5', text: '#059669', icon: <CheckCircle2 size={12} /> },
    Maintenance: { bg: '#fffbe3', text: '#ca8a04', icon: <Settings size={12} className="animate-spin" /> },
    Incident: { bg: '#fef2f2', text: '#dc2626', icon: <AlertTriangle size={12} /> }
  };
  const theme = colors[status];
  return (
    <div style={{
      ...badgeStyle,
      backgroundColor: theme.bg,
      color: theme.text
    }}>
      {theme.icon}
      {status}
    </div>
  );
}

// Icons
function HistoryIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l4 2" />
    </svg>
  );
}

// Styles
const containerStyle: React.CSSProperties = {
  background: '#ffffff',
  borderRadius: '24px',
  border: '1px solid #e2e8f0',
  padding: '2rem',
  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  fontFamily: 'Inter, system-ui, sans-serif'
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: '2rem'
};

const titleStyle: React.CSSProperties = {
  fontSize: '1.5rem',
  fontWeight: 800,
  color: '#0f172a',
  margin: 0,
  letterSpacing: '-0.025em'
};

const subtitleStyle: React.CSSProperties = {
  fontSize: '0.875rem',
  color: '#64748b',
  margin: '0.25rem 0 0 0'
};

const addBtnStyle: React.CSSProperties = {
  backgroundColor: '#0f172a',
  color: 'white',
  border: 'none',
  padding: '0.625rem 1.25rem',
  borderRadius: '12px',
  fontSize: '0.875rem',
  fontWeight: 600,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: '0.5rem',
  transition: 'all 0.2s ease'
};

const controlsStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: '1.5rem',
  gap: '1rem'
};

const searchWrapStyle: React.CSSProperties = {
  flex: 1,
  display: 'flex',
  alignItems: 'center',
  gap: '0.75rem',
  backgroundColor: '#f8fafc',
  padding: '0.75rem 1rem',
  borderRadius: '14px',
  border: '1px solid #e2e8f0'
};

const searchInputStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  outline: 'none',
  fontSize: '0.875rem',
  width: '100%',
  color: '#1e293b'
};

const statsRowStyle: React.CSSProperties = {
  display: 'flex',
  gap: '1rem'
};

const miniStatStyle: React.CSSProperties = {
  padding: '0.5rem 1rem',
  backgroundColor: '#f8fafc',
  borderRadius: '10px',
  border: '1px solid #e2e8f0',
  fontSize: '0.75rem',
  display: 'flex',
  gap: '0.5rem'
};

const listStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
  gap: '1.5rem'
};

const cardStyle: React.CSSProperties = {
  border: '1px solid #e2e8f0',
  borderRadius: '18px',
  padding: '1.25rem',
  backgroundColor: '#fff',
  transition: 'border-color 0.2s'
};

const cardHeaderStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: '1.25rem'
};

const vehicleInfoStyle: React.CSSProperties = {
  display: 'flex',
  gap: '1rem',
  alignItems: 'center'
};

const iconBoxStyle: React.CSSProperties = {
  width: '40px',
  height: '40px',
  backgroundColor: '#f1f5f9',
  borderRadius: '10px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
};

const vehiclePlateStyle: React.CSSProperties = {
  fontSize: '1rem',
  fontWeight: 700,
  color: '#0f172a',
  margin: 0
};

const vehicleModelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  color: '#64748b',
  margin: '0.125rem 0 0 0'
};

const badgeStyle: React.CSSProperties = {
  padding: '0.25rem 0.625rem',
  borderRadius: '6px',
  fontSize: '0.625rem',
  fontWeight: 800,
  display: 'flex',
  alignItems: 'center',
  gap: '0.375rem',
  textTransform: 'uppercase',
  letterSpacing: '0.025em'
};

const cardBodyStyle: React.CSSProperties = {
  padding: '1rem 0',
  borderTop: '1px solid #f1f5f9',
  borderBottom: '1px solid #f1f5f9'
};

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '0.75rem'
};

const infoItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.5rem',
  fontSize: '0.75rem',
  color: '#475569',
  fontWeight: 500
};

const cardFooterStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  marginTop: '1rem'
};

const actionBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#64748b',
  fontSize: '0.75rem',
  fontWeight: 600,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: '0.375rem',
  padding: '0.5rem',
  borderRadius: '8px',
  transition: 'all 0.2s'
};

const formStyle: React.CSSProperties = {
  backgroundColor: '#f8fafc',
  padding: '1.5rem',
  borderRadius: '18px',
  border: '1px solid #e2e8f0',
  marginBottom: '2rem'
};

const fieldGroupStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.5rem'
};

const labelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  fontWeight: 600,
  color: '#64748b'
};

const inputStyle: React.CSSProperties = {
  padding: '0.625rem 0.875rem',
  borderRadius: '10px',
  border: '1px solid #cbd5e1',
  fontSize: '0.875rem',
  outline: 'none',
  transition: 'border-color 0.2s'
};

const saveBtnStyle: React.CSSProperties = {
  marginTop: '1.5rem',
  width: '100%',
  backgroundColor: '#3b82f6',
  color: 'white',
  border: 'none',
  padding: '0.75rem',
  borderRadius: '12px',
  fontWeight: 700,
  cursor: 'pointer'
};
