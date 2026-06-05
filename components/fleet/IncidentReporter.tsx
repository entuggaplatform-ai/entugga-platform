"use client";

import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, Hammer, ShieldAlert, 
  Plus, Search, Calendar, MapPin, 
  FileText, Camera, CheckCircle, Clock,
  ChevronRight, MoreHorizontal, User,
  Car
} from 'lucide-react';
import { incidentDB, fleetDB } from '@/utils/db';

interface Incident {
  id: string;
  type: 'Mechanical' | 'Accident' | 'Medical' | 'Other';
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  vehiclePlate: string;
  driverName: string;
  location: string;
  description: string;
  timestamp: string;
  status: 'Reported' | 'In Progress' | 'Resolved';
  attachments?: string[];
}

export default function IncidentReporter() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newIncident, setNewIncident] = useState<Partial<Incident>>({
    type: 'Mechanical',
    severity: 'Medium',
    status: 'Reported',
    timestamp: new Date().toLocaleString()
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [incData, fleetData] = await Promise.all([
        incidentDB.getAll(),
        fleetDB.getAll()
      ]);
      setIncidents(incData.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()) as Incident[]);
      setVehicles(fleetData);
    } catch (err) {
      console.error("Failed to load incident data", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleAdd() {
    if (!newIncident.vehiclePlate || !newIncident.description) return;
    setLoading(true);
    try {
      await incidentDB.save(newIncident);
      await loadData();
      setShowAdd(false);
      setNewIncident({ type: 'Mechanical', severity: 'Medium', status: 'Reported', timestamp: new Date().toLocaleString() });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={containerStyle}>
      {/* Header */}
      <div style={headerStyle}>
        <div>
          <h2 style={titleStyle}>Incident & Emergency Center</h2>
          <p style={subtitleStyle}>Log and track vehicle breakdowns, accidents, or medical needs</p>
        </div>
        <button style={reportBtnStyle} onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? 'Cancel' : <><AlertTriangle size={16} /> Report Incident</>}
        </button>
      </div>

      {showAdd && (
        <div style={formStyle}>
          <div style={gridStyle}>
            <div style={fieldGroupStyle}>
              <label style={labelStyle}>Incident Type</label>
              <select 
                style={inputStyle}
                value={newIncident.type}
                onChange={e => setNewIncident({...newIncident, type: e.target.value as any})}
              >
                <option value="Mechanical">Mechanical Failure</option>
                <option value="Accident">Vehicle Accident</option>
                <option value="Medical">Medical Emergency</option>
                <option value="Other">Other Issues</option>
              </select>
            </div>
            <div style={fieldGroupStyle}>
              <label style={labelStyle}>Severity Level</label>
              <select 
                style={inputStyle}
                value={newIncident.severity}
                onChange={e => setNewIncident({...newIncident, severity: e.target.value as any})}
              >
                <option value="Low">Low (Operational Fix)</option>
                <option value="Medium">Medium (Delay Likely)</option>
                <option value="High">High (Replacement Needed)</option>
                <option value="Critical">Critical (Immediate Rescue)</option>
              </select>
            </div>
            <div style={fieldGroupStyle}>
              <label style={labelStyle}>Vehicle Plate</label>
              <select 
                style={inputStyle}
                value={newIncident.vehiclePlate}
                onChange={e => setNewIncident({...newIncident, vehiclePlate: e.target.value})}
              >
                <option value="">Select Vehicle</option>
                {vehicles.map(v => (
                  <option key={v.id} value={v.plate}>{v.plate} — {v.model}</option>
                ))}
              </select>
            </div>
            <div style={fieldGroupStyle}>
              <label style={labelStyle}>Location (GPS or Name)</label>
              <input 
                style={inputStyle} 
                placeholder="e.g. Near Talek Gate, Mara"
                value={newIncident.location || ''}
                onChange={e => setNewIncident({...newIncident, location: e.target.value})}
              />
            </div>
          </div>
          <div style={{ ...fieldGroupStyle, marginTop: '1rem' }}>
            <label style={labelStyle}>Detailed Description</label>
            <textarea 
              style={{ ...inputStyle, minHeight: '100px', resize: 'vertical' }}
              placeholder="Provide exact details of what happened..."
              value={newIncident.description || ''}
              onChange={e => setNewIncident({...newIncident, description: e.target.value})}
            />
          </div>
          <button style={saveBtnStyle} onClick={handleAdd}>Submit Report</button>
        </div>
      )}

      {/* Summary Cards */}
      <div style={summaryRowStyle}>
        <div style={{ ...summaryCardStyle, borderLeft: '4px solid #ef4444' }}>
          <div style={cardLabelStyle}>Active Incidents</div>
          <div style={cardValStyle}>{incidents.filter(i => i.status !== 'Resolved').length}</div>
        </div>
        <div style={{ ...summaryCardStyle, borderLeft: '4px solid #f59e0b' }}>
          <div style={cardLabelStyle}>Resolved (Last 30d)</div>
          <div style={cardValStyle}>{incidents.filter(i => i.status === 'Resolved').length}</div>
        </div>
      </div>

      {/* Incident List */}
      <div style={listStyle}>
        {incidents.length === 0 ? (
          <div style={emptyStyle}>
            <CheckCircle size={48} style={{ color: '#10b981', opacity: 0.3 }} />
            <p>No active incidents reported. All systems green.</p>
          </div>
        ) : (
          incidents.map(inc => (
            <div key={inc.id} style={incidentCardStyle(inc.severity)}>
              <div style={cardHeaderStyle}>
                <div style={typeGroupStyle}>
                  <TypeIcon type={inc.type} />
                  <div>
                    <h4 style={typeTitleStyle}>{inc.type}</h4>
                    <span style={timeStyle}>{inc.timestamp}</span>
                  </div>
                </div>
                <div style={statusDotStyle(inc.status)}>
                  {inc.status}
                </div>
              </div>

              <div style={cardBodyStyle}>
                <p style={descStyle}>{inc.description}</p>
                <div style={metaGridStyle}>
                  <div style={metaItemStyle}>
                    <Car size={14} /> <span>{inc.vehiclePlate}</span>
                  </div>
                  <div style={metaItemStyle}>
                    <MapPin size={14} /> <span>{inc.location}</span>
                  </div>
                  <div style={metaItemStyle}>
                    <User size={14} /> <span>{inc.driverName || 'Operator'}</span>
                  </div>
                </div>
              </div>

              <div style={cardFooterStyle}>
                <button style={actionBtnStyle}>Manage Log</button>
                <button style={actionBtnStyle}>Attachments</button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function TypeIcon({ type }: { type: Incident['type'] }) {
  const icons = {
    Mechanical: <Hammer size={20} />,
    Accident: <AlertTriangle size={20} />,
    Medical: <ShieldAlert size={20} />,
    Other: <AlertTriangle size={20} />
  };
  return <div style={iconBoxStyle}>{icons[type]}</div>;
}

// Styles
const containerStyle: React.CSSProperties = {
  background: '#ffffff',
  borderRadius: '24px',
  border: '1px solid #e2e8f0',
  padding: '2rem',
  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
  fontFamily: 'Inter, sans-serif'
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
  color: '#dc2626',
  margin: 0,
  letterSpacing: '-0.025em'
};

const subtitleStyle: React.CSSProperties = {
  fontSize: '0.875rem',
  color: '#64748b',
  margin: '0.25rem 0 0 0'
};

const reportBtnStyle: React.CSSProperties = {
  backgroundColor: '#fef2f2',
  color: '#dc2626',
  border: '1px solid #fecaca',
  padding: '0.625rem 1.25rem',
  borderRadius: '12px',
  fontSize: '0.875rem',
  fontWeight: 700,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: '0.5rem'
};

const summaryRowStyle: React.CSSProperties = {
  display: 'flex',
  gap: '1.5rem',
  marginBottom: '2rem'
};

const summaryCardStyle: React.CSSProperties = {
  flex: 1,
  padding: '1.25rem',
  backgroundColor: '#f8fafc',
  borderRadius: '16px',
  boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
};

const cardLabelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  fontWeight: 600,
  color: '#64748b',
  textTransform: 'uppercase',
  letterSpacing: '0.05em'
};

const cardValStyle: React.CSSProperties = {
  fontSize: '1.75rem',
  fontWeight: 900,
  color: '#0f172a',
  marginTop: '0.25rem'
};

const listStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '1rem'
};

const incidentCardStyle = (severity: Incident['severity']): React.CSSProperties => {
  const sevColors = {
    Low: '#94a3b8',
    Medium: '#ca8a04',
    High: '#f97316',
    Critical: '#dc2626'
  };
  return {
    border: `1px solid #e2e8f0`,
    borderLeft: `6px solid ${sevColors[severity]}`,
    borderRadius: '18px',
    padding: '1.25rem',
    backgroundColor: '#fff'
  };
};

const cardHeaderStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: '1rem'
};

const typeGroupStyle: React.CSSProperties = {
  display: 'flex',
  gap: '1rem',
  alignItems: 'center'
};

const iconBoxStyle: React.CSSProperties = {
  width: '44px',
  height: '44px',
  backgroundColor: '#fef2f2',
  borderRadius: '12px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#dc2626'
};

const typeTitleStyle: React.CSSProperties = {
  fontSize: '1rem',
  fontWeight: 700,
  color: '#1e293b',
  margin: 0
};

const timeStyle: React.CSSProperties = {
  fontSize: '0.7rem',
  color: '#94a3b8'
};

const statusDotStyle = (status: string): React.CSSProperties => ({
  fontSize: '0.65rem',
  fontWeight: 800,
  textTransform: 'uppercase',
  padding: '0.25rem 0.625rem',
  borderRadius: '100px',
  backgroundColor: status === 'Resolved' ? '#ecfdf5' : '#fff7ed',
  color: status === 'Resolved' ? '#10b981' : '#f97316'
});

const cardBodyStyle: React.CSSProperties = {
  padding: '0.5rem 0 1rem 0'
};

const descStyle: React.CSSProperties = {
  fontSize: '0.875rem',
  color: '#475569',
  lineHeight: 1.6,
  margin: '0 0 1rem 0'
};

const metaGridStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '1.5rem',
  paddingTop: '1rem',
  borderTop: '1px solid #f1f5f9'
};

const metaItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.5rem',
  fontSize: '0.75rem',
  color: '#64748b',
  fontWeight: 600
};

const cardFooterStyle: React.CSSProperties = {
  display: 'flex',
  gap: '1rem'
};

const actionBtnStyle: React.CSSProperties = {
  background: '#f8fafc',
  border: '1px solid #e2e8f0',
  padding: '0.5rem 1rem',
  borderRadius: '8px',
  fontSize: '0.75rem',
  fontWeight: 600,
  color: '#475569',
  cursor: 'pointer'
};

const formStyle: React.CSSProperties = {
  backgroundColor: '#fffdfd',
  padding: '2rem',
  borderRadius: '20px',
  border: '1px solid #fecaca',
  marginBottom: '2rem',
  boxShadow: '0 10px 25px -5px rgba(220, 38, 38, 0.05)'
};

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
  gap: '1.25rem'
};

const fieldGroupStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.5rem'
};

const labelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  fontWeight: 700,
  color: '#991b1b',
  textTransform: 'uppercase',
  letterSpacing: '0.05em'
};

const inputStyle: React.CSSProperties = {
  padding: '0.75rem 1rem',
  borderRadius: '12px',
  border: '1px solid #fee2e2',
  fontSize: '0.875rem',
  outline: 'none',
  backgroundColor: '#fff'
};

const saveBtnStyle: React.CSSProperties = {
  marginTop: '1.5rem',
  width: '100%',
  backgroundColor: '#dc2626',
  color: 'white',
  border: 'none',
  padding: '0.875rem',
  borderRadius: '14px',
  fontWeight: 800,
  fontSize: '0.875rem',
  cursor: 'pointer',
  textTransform: 'uppercase',
  letterSpacing: '0.05em'
};

const emptyStyle: React.CSSProperties = {
  padding: '4rem 2rem',
  textAlign: 'center',
  color: '#64748b'
};
