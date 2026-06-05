"use client";

import React, { useState, useEffect } from 'react';
import {
  Mail,
  Search,
  ExternalLink,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  X,
  Link2,
  Inbox,
  Send,
  Map as MapIcon,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { emailDB, itineraryDB } from '@/utils/db';
import { doc, collection } from 'firebase/firestore';
import { db } from '@/utils/firebase';



// ─── Types ─────────────────────────────────────────────────────────

type EmailDirection = 'Incoming' | 'Outgoing';
type EmailStatus = 'Pending' | 'Responded' | 'Reserved' | 'Closed';

interface StatusUpdate {
  id: number;
  note: string;
  timestamp: string;
  status: EmailStatus;
}

interface TrackedEmail {
  id: string | number;
  clientName: string;
  subject: string;
  emailLink: string;
  direction: EmailDirection;
  status: EmailStatus;
  createdAt: string;
  updates: StatusUpdate[];
  sentiment: 'Positive' | 'Neutral' | 'Urgent';
  firstResponseTime?: number; // in minutes
  itineraryId?: string;
  itineraryName?: string;
  itineraryCode?: string;
}


// ─── Helpers ───────────────────────────────────────────────────────

const STATUS_OPTIONS: EmailStatus[] = ['Pending', 'Responded', 'Reserved', 'Closed'];

// ─── Component ─────────────────────────────────────────────────────

type FilterType = 'All' | 'Incoming' | 'Outgoing';
type StatusFilterType = 'All Statuses' | EmailStatus;

export default function Emails() {
  const { currentUser, loading: authLoading } = useAuth();
  const [emails, setEmails] = useState<TrackedEmail[]>([]);
  const [activeFilter, setActiveFilter] = useState<FilterType>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>('All Statuses');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | number | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [storedItineraries, setStoredItineraries] = useState<any[]>([]);
  const [fetching, setFetching] = useState(false);

  // Load itineraries and emails from Firestore only when fully authenticated
  useEffect(() => {
    async function fetchData() {
      // Only proceed if auth has finished loading and we have a user
      if (authLoading) return;
      
      if (!currentUser) {
        setEmails([]);
        setStoredItineraries([]);
        setFetching(false);
        return;
      }
      
      setFetching(true);
      try {
        const [fetchedEmails, fetchedItineraries] = await Promise.all([
          emailDB.getAll(),
          itineraryDB.getAll()
        ]);
        
        // Use actual Firestore data (empty array if no emails exist)
        setEmails(fetchedEmails);
        setStoredItineraries(fetchedItineraries);
      } catch (e: any) {
        console.error("Failed to fetch data from Firestore", e);
        // On any error (permission, network, etc.) show empty state
        setEmails([]);
        if (e.code === 'permission-denied') {
          console.warn("Permission denied during initial fetch - auth may still be settling.");
        }
      } finally {
        setFetching(false);
      }
    }

    fetchData();
  }, [currentUser, authLoading]);



  // Add-note state per email
  const [noteInputs, setNoteInputs] = useState<Record<string | number, string>>({});
  const [noteStatuses, setNoteStatuses] = useState<Record<string | number, EmailStatus>>({});
  const [linkEdits, setLinkEdits] = useState<Record<string | number, string>>({});


  // New email form state
  const [newEmail, setNewEmail] = useState({
    clientName: '',
    subject: '',
    emailLink: '',
    direction: 'Incoming' as EmailDirection,
    itineraryId: '',
    sentiment: 'Neutral' as 'Positive' | 'Neutral' | 'Urgent',
  });

  // ─── Filter Helpers ──


  // ─── Filtering ──
  const filtered = emails.filter((e) => {
    const matchDirection = activeFilter === 'All' || e.direction === activeFilter;
    const matchStatus = statusFilter === 'All Statuses' || e.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchSearch =
      !q ||
      (e.clientName && e.clientName.toLowerCase().includes(q)) ||
      (e.subject && e.subject.toLowerCase().includes(q)) ||
      (e.itineraryName && e.itineraryName.toLowerCase().includes(q)) ||
      (e.itineraryCode && e.itineraryCode.toLowerCase().includes(q));
    return matchDirection && matchStatus && matchSearch;
  });

  // ─── Stats ──
  const stats = {
    total: emails.length,
    pending: emails.filter((e) => e.status === 'Pending').length,
    responded: emails.filter((e) => e.status === 'Responded').length,
    reserved: emails.filter((e) => e.status === 'Reserved').length,
  };

  // ─── Add Email ──
  const handleAddEmail = async () => {
    if (!currentUser) return;
    if (!newEmail.clientName.trim() || !newEmail.subject.trim() || !newEmail.emailLink.trim()) return;
    
    const now = new Date();
    const ts = now.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    const selectedItinerary = storedItineraries.find(it => it.id === newEmail.itineraryId);
    
    // Use Firestore IDs
    const newId = doc(collection(db, "emails")).id;
    
    const entry: TrackedEmail = {
      id: newId,
      clientName: newEmail.clientName,
      subject: newEmail.subject,
      emailLink: newEmail.emailLink,
      direction: newEmail.direction,
      status: 'Pending',
      createdAt: ts,
      sentiment: newEmail.sentiment,
      updates: [
        { id: Math.floor(Math.random() * 1000000), note: 'Email tracked.', timestamp: ts, status: 'Pending' },
      ],
      ...(newEmail.itineraryId && { itineraryId: newEmail.itineraryId }),
      ...(selectedItinerary?.name && { itineraryName: selectedItinerary.name }),
      ...(selectedItinerary?.code && { itineraryCode: selectedItinerary.code }),
    };


    try {
      await emailDB.save(entry);
      setEmails([entry, ...emails]);
      setNewEmail({
        clientName: '',
        subject: '',
        emailLink: '',
        direction: 'Incoming',
        itineraryId: '',
        sentiment: 'Neutral',
      });
      setShowAddForm(false);
    } catch (e: any) {
      console.error("Error adding email tracking", e);
    }

  };

  // ─── Add Note ──
  const handleAddNote = async (emailId: string | number) => {
    if (!currentUser) return;
    const note = noteInputs[emailId]?.trim();
    if (!note) return;
    const status = noteStatuses[emailId] || 'Pending';
    const now = new Date();
    const ts = now.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    
    const targetEmail = emails.find(e => e.id === emailId);
    if (!targetEmail) return;

    const newUpdate = { id: Math.floor(Math.random() * 1000000), note, timestamp: ts, status };
    const updatedEmail = {
      ...targetEmail,
      status,
      updates: [...targetEmail.updates, newUpdate],
    };

    try {
      await emailDB.update(String(emailId), updatedEmail);
      setEmails(emails.map((e) => e.id === emailId ? updatedEmail : e));
      setNoteInputs({ ...noteInputs, [emailId]: '' });
    } catch (e: any) {
      console.error("Error adding note", e);
    }
  };



  // ─── Tag styles ──
  const tagClass = (status: EmailStatus) => {
    switch (status) {
      case 'Pending': return 'tag-pending';
      case 'Responded': return 'tag-responded';
      case 'Reserved': return 'tag-reserved';
      case 'Closed': return 'tag-closed';
    }
  };

  // ─── Update Email Link ──
  const handleUpdateLink = async (emailId: string | number) => {
    if (!currentUser) return;
    const newLink = linkEdits[emailId]?.trim();
    if (!newLink) return;
    
    try {
      await emailDB.update(String(emailId), { emailLink: newLink });
      setEmails(emails.map((e) => {
        if (e.id !== emailId) return e;
        return { ...e, emailLink: newLink };
      }));
    } catch (e: any) {
      console.error("Error updating link", e);
    }

  };


  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />

      <div className="emails-root">
        {/* ── Header ── */}
        <div className="emails-header">
          <div className="emails-header-top">
            <div className="emails-title-group">
              <div className="emails-icon-box"><Mail size={22} /></div>
              <div>
                <h1 className="emails-title">Email Tracker</h1>
                <p className="emails-subtitle">Track, link, and manage all email communications</p>
              </div>
            </div>
            <button 
              className={`add-email-btn ${!currentUser ? 'disabled' : ''}`} 
              onClick={() => currentUser && setShowAddForm(!showAddForm)}
              title={!currentUser ? "Please sign in to track emails" : ""}
            >
              {showAddForm ? <X size={16} /> : <Plus size={16} />}
              {showAddForm ? 'Cancel' : 'Track New Email'}
            </button>
          </div>

          {!currentUser && (
            <div className="auth-notice">
              <Clock size={14} /> Please sign in to add or manage email tracking details.
            </div>
          )}


          {/* ── Add Form ── */}
          {showAddForm && (
            <div className="add-form">
              <div className="form-row">
                <div className="form-field">
                  <label>Client / Partner Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Mark Thompson"
                    value={newEmail.clientName}
                    onChange={(e) => setNewEmail({ ...newEmail, clientName: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Subject</label>
                  <input
                    type="text"
                    placeholder="e.g. Safari Booking Inquiry"
                    value={newEmail.subject}
                    onChange={(e) => setNewEmail({ ...newEmail, subject: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-field flex-grow">
                  <label>Email Link (URL)</label>
                  <div className="link-input-wrap">
                    <Link2 size={14} className="link-input-icon" />
                    <input
                      type="url"
                      placeholder="Paste the link to the email (Gmail, Outlook, etc.)"
                      value={newEmail.emailLink}
                      onChange={(e) => setNewEmail({ ...newEmail, emailLink: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-field" style={{ minWidth: 200 }}>
                  <label>Linked Itinerary</label>
                  <select
                    value={newEmail.itineraryId}
                    onChange={(e) => setNewEmail({ ...newEmail, itineraryId: e.target.value })}
                  >
                    <option value="">No Link</option>
                    {storedItineraries.map((it, idx) => (
                      <option key={`${it.id}-${idx}`} value={it.id}>{it.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-field" style={{ minWidth: 160 }}>
                  <label>Sentiment</label>
                  <select
                    value={newEmail.sentiment}
                    onChange={(e) => setNewEmail({ ...newEmail, sentiment: e.target.value as any })}
                  >
                    <option value="Positive">Positive</option>
                    <option value="Neutral">Neutral</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <button className="save-email-btn" onClick={handleAddEmail}>
                <Plus size={15} /> Add to Tracker
              </button>
            </div>
          )}

          {/* ── Stat Cards ── */}
          <div className="stat-cards-row">
            <div className="stat-card">
              <div className="stat-icon-wrap stat-total"><Inbox size={20} /></div>
              <div className="stat-info">
                <span className="stat-value">{stats.total}</span>
                <span className="stat-label">Total Tracked</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon-wrap stat-pending"><Clock size={20} /></div>
              <div className="stat-info">
                <span className="stat-value">{stats.pending}</span>
                <span className="stat-label">Pending</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon-wrap stat-responded"><Send size={20} /></div>
              <div className="stat-info">
                <span className="stat-value">{stats.responded}</span>
                <span className="stat-label">Responded</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon-wrap stat-reserved"><CheckCircle2 size={20} /></div>
              <div className="stat-info">
                <span className="stat-value">{stats.reserved}</span>
                <span className="stat-label">Reserved</span>
              </div>
            </div>
          </div>

          {/* ── Search + Filters ── */}
          <div className="controls-row">
            <div className="emails-search-box">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                placeholder="Search by client, subject, or Trip ID..."
                className="search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="filter-pills">
              {(['All', 'Incoming', 'Outgoing'] as FilterType[]).map((f) => (
                <button
                  key={f}
                  className={`filter-pill ${activeFilter === f ? 'active' : ''}`}
                  onClick={() => setActiveFilter(f)}
                >
                  {f === 'Incoming' && <ArrowDownLeft size={13} />}
                  {f === 'Outgoing' && <ArrowUpRight size={13} />}
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* ── Status Filter Tabs ── */}
          <div className="status-tabs-row">
            {(['All Statuses', 'Pending', 'Responded', 'Reserved', 'Closed'] as StatusFilterType[]).map((s) => {
              const count = s === 'All Statuses' ? emails.length : emails.filter(e => e.status === s).length;
              return (
                <button
                  key={s}
                  className={`status-tab ${statusFilter === s ? 'active' : ''} ${s !== 'All Statuses' ? `st-${s.toLowerCase()}` : ''}`}
                  onClick={() => setStatusFilter(s)}
                >
                  {s !== 'All Statuses' && <span className={`st-dot ${tagClass(s as EmailStatus)}`} />}
                  {s}
                  <span className="st-count">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Email Tracker List ── */}
        <div className="tracker-list">
          {fetching ? (
            <div className="empty-state">
              <Clock size={40} className="animate-spin" />
              <p>Fetching tracked emails...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <Mail size={40} />
              <p>No tracked emails match your filters.</p>
            </div>
          ) : (

            filtered.map((email, idx) => {
              const isExpanded = expandedId === email.id;
              return (
                <div key={`email-${email.id}-${idx}`} className={`tracker-card ${isExpanded ? 'expanded' : ''}`}>
                  {/* ── Card Header ── */}
                  <div className="tracker-card-header" onClick={() => setExpandedId(isExpanded ? null : email.id)}>
                    <div className={`direction-badge ${email.direction === 'Incoming' ? 'dir-in' : 'dir-out'}`}>
                      {email.direction === 'Incoming' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                    </div>
                    <div className="tracker-info">
                      <div className="tracker-top-row">
                        <span className="tracker-client">{email.clientName}</span>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          {email.sentiment && (
                            <span className={`sentiment-badge sent-${email.sentiment.toLowerCase()}`}>
                              {email.sentiment}
                            </span>
                          )}
                          <span className={`status-tag ${tagClass(email.status)}`}>{email.status}</span>
                        </div>
                      </div>
                      <span className="tracker-subject">{email.subject}</span>
                      <div className="tracker-meta">
                        <span className="tracker-date">{email.createdAt}</span>
                        <span className="tracker-direction-label">{email.direction}</span>
                        <span className="tracker-updates-count">
                          <MessageSquare size={12} /> {email.updates.length} update{email.updates.length !== 1 ? 's' : ''}
                        </span>
                        {email.itineraryName && (
                          <div className="itinerary-link-badge">
                            <MapIcon size={10} />
                            {email.itineraryCode ? (
                              <><span className="itinerary-code-highlight">{email.itineraryCode}</span> — {email.itineraryName}</>
                            ) : (
                              email.itineraryName
                            )}
                          </div>
                        )}
                      </div>
                      {/* Latest update preview on collapsed card */}
                      {email.updates.length > 0 && (
                        <div className="latest-update-preview">
                          <span className={`latest-dot ${tagClass(email.updates[email.updates.length - 1].status)}`} />
                          <span className="latest-text">
                            {email.updates[email.updates.length - 1].note}
                          </span>
                          <span className="latest-time">
                            {email.updates[email.updates.length - 1].timestamp}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="tracker-actions">
                      <a
                        href={email.emailLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="open-link-btn"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ExternalLink size={14} /> Open Email
                      </a>
                      <span className="expand-icon">
                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </span>
                    </div>
                  </div>

                  {/* ── Expanded: Timeline + Add Note ── */}
                  {isExpanded && (
                    <div className="tracker-expanded">
                      {/* Status Timeline */}
                      <div className="timeline">
                        <h4 className="timeline-title">Status Updates</h4>
                        {email.updates.map((upd, idx) => (
                          <div key={`upd-${upd.id}-${idx}`} className="timeline-item">
                            <div className="timeline-dot-wrap">
                              <span className={`timeline-dot ${tagClass(upd.status)}`} />
                              {idx < email.updates.length - 1 && <span className="timeline-line" />}
                            </div>
                            <div className="timeline-content">
                              <div className="timeline-header">
                                <span className={`timeline-status ${tagClass(upd.status)}`}>{upd.status}</span>
                                <span className="timeline-time">{upd.timestamp}</span>
                              </div>
                              <p className="timeline-note">{upd.note}</p>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Add Note Form */}
                      <div className="add-note-section">
                        {/* Editable Email Link */}
                        <h4 className="add-note-title">Email Link</h4>
                        <div className="link-edit-row">
                          <div className="link-edit-input-wrap">
                            <Link2 size={14} className="link-edit-icon" />
                            <input
                              type="url"
                              className="link-edit-input"
                              placeholder="Paste or update the email link..."
                              value={linkEdits[email.id] !== undefined ? linkEdits[email.id] : email.emailLink}
                              onChange={(e) => setLinkEdits({ ...linkEdits, [email.id]: e.target.value })}
                            />
                          </div>
                          <button
                            className="link-save-btn"
                            onClick={() => handleUpdateLink(email.id)}
                          >
                            Save Link
                          </button>
                        </div>

                        <h4 className="add-note-title" style={{ marginTop: '1.25rem' }}>Add Status Update</h4>
                        <div className="note-form">
                          <textarea
                            placeholder="What was done on this email? e.g. Sent pricing details, Awaiting client response..."
                            value={noteInputs[email.id] || ''}
                            onChange={(e) => setNoteInputs({ ...noteInputs, [email.id]: e.target.value })}
                            className="note-textarea"
                          />
                          <div className="note-form-bottom">
                            <select
                              className="status-select"
                              value={noteStatuses[email.id] || email.status}
                              onChange={(e) => setNoteStatuses({ ...noteStatuses, [email.id]: e.target.value as EmailStatus })}
                            >
                              {STATUS_OPTIONS.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                            <button className="add-note-btn" onClick={() => handleAddNote(email.id)}>
                              <Plus size={14} /> Add Update
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      <style jsx global>{`
        .emails-root {
          font-family: 'Inter', sans-serif;
          min-height: 100vh;
          background: #fdfaf3;
          padding: 2rem 1.5rem;
          margin: -1.5rem;
          border-radius: 0;
        }

        /* ── Header ── */
        .emails-header { margin-bottom: 1.5rem; }

        .emails-header-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
          gap: 1rem;
        }

        .emails-title-group {
          display: flex;
          align-items: center;
          gap: 1rem;
        }
        .emails-icon-box {
          width: 48px; height: 48px;
          background: linear-gradient(135deg, #1a1c1e, #2d2f32);
          border-radius: 14px;
          display: flex; align-items: center; justify-content: center;
          color: white;
          box-shadow: 0 4px 14px rgba(16,42,90,0.3);
        }
        .emails-title {
          font-size: 1.6rem; font-weight: 800;
          color: #1a1c1e; margin: 0; letter-spacing: -0.3px;
        }
        .emails-subtitle {
          font-size: 0.85rem; color: #6b7280;
          margin: 2px 0 0 0; font-weight: 500;
        }

        .auth-notice {
          background: #fff8eb;
          color: #d4850a;
          padding: 0.75rem 1rem;
          border-radius: 12px;
          font-size: 0.82rem;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 1.5rem;
          border: 1px solid #ffeeba;
        }

        .add-email-btn.disabled {
          background: #9ca3af;
          cursor: not-allowed;
          opacity: 0.7;
        }
        .add-email-btn.disabled:hover {
          transform: none;
          box-shadow: none;
        }


        .add-email-btn {
          display: flex; align-items: center; gap: 8px;
          background: #1a1c1e; color: white;
          border: none; border-radius: 12px;
          padding: 0.6rem 1.2rem;
          font-size: 0.85rem; font-weight: 700;
          cursor: pointer; transition: all 0.2s;
          font-family: 'Inter', sans-serif;
        }
        .add-email-btn:hover {
          background: #2d2f32;
          box-shadow: 0 4px 14px rgba(16,42,90,0.3);
          transform: translateY(-1px);
        }

        /* ── Add Form ── */
        .add-form {
          background: #ffffff;
          border-radius: 18px;
          padding: 1.5rem;
          margin-bottom: 1.5rem;
          box-shadow: 0 10px 40px rgba(0,0,0,0.08);
          border: 1px solid #e8e0d0;
          animation: slideDown 0.25s ease;
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .form-row {
          display: flex; gap: 1rem;
          margin-bottom: 1rem;
        }
        .form-field {
          flex: 1; display: flex; flex-direction: column; gap: 5px;
        }
        .form-field.flex-grow { flex: 2; }
        .form-field label {
          font-size: 0.72rem; font-weight: 700;
          text-transform: uppercase; letter-spacing: 1px;
          color: #888;
        }
        .form-field input, .form-field select {
          padding: 0.6rem 0.9rem;
          border: 1.5px solid #e0e4ea;
          border-radius: 10px;
          font-size: 0.88rem;
          font-family: 'Inter', sans-serif;
          color: #333;
          background: #f9fafb;
          transition: border-color 0.2s;
        }
        .form-field input:focus, .form-field select:focus {
          outline: none;
          border-color: #1a1c1e;
          box-shadow: 0 0 0 3px rgba(0,0,0,0.08);
        }
        .link-input-wrap {
          display: flex; align-items: center;
          background: #f9fafb;
          border: 1.5px solid #e0e4ea;
          border-radius: 10px;
          padding-left: 0.75rem;
          transition: border-color 0.2s;
        }
        .link-input-wrap:focus-within {
          border-color: #1a1c1e;
          box-shadow: 0 0 0 3px rgba(0,0,0,0.08);
        }
        .link-input-icon { color: #999; flex-shrink: 0; }
        .link-input-wrap input {
          border: none !important;
          background: transparent !important;
          box-shadow: none !important;
          flex: 1;
        }
        .save-email-btn {
          display: flex; align-items: center; gap: 6px;
          background: #1a1c1e; color: white;
          border: none; border-radius: 10px;
          padding: 0.6rem 1.2rem;
          font-size: 0.85rem; font-weight: 700;
          cursor: pointer; transition: all 0.2s;
          font-family: 'Inter', sans-serif;
        }
        .save-email-btn:hover {
          background: #2d2f32;
          box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        }

        /* ── Stat Cards ── */
        .stat-cards-row {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1rem;
          margin-bottom: 1.5rem;
        }
        .stat-card {
          background: #ffffff;
          border-radius: 16px;
          padding: 1.1rem 1.25rem;
          display: flex; align-items: center; gap: 1rem;
          box-shadow: 0 10px 40px rgba(0,0,0,0.08);
          border: 1px solid #e8e0d0;
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .stat-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 40px rgba(0,0,0,0.18);
        }
        .stat-icon-wrap {
          width: 42px; height: 42px;
          border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .stat-total { background: #eef2ff; color: #1a1c1e; }
        .stat-pending { background: #fff8eb; color: #d4850a; }
        .stat-responded { background: #eef6ff; color: #0078d4; }
        .stat-reserved { background: #edfcf2; color: #17a34a; }
        .stat-info { display: flex; flex-direction: column; }
        .stat-value { font-size: 1.5rem; font-weight: 800; color: #1a1c1e; line-height: 1.1; }
        .stat-label { font-size: 0.75rem; color: #888; font-weight: 600; letter-spacing: 0.3px; margin-top: 2px; }

        /* ── Controls Row ── */
        .controls-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 1rem;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
        }
        .emails-search-box {
          display: flex; align-items: center; gap: 10px;
          background: #ffffff;
          border: 1px solid #e8e0d0;
          border-radius: 14px;
          padding: 0.6rem 1rem;
          min-width: 300px;
          transition: border-color 0.2s, box-shadow 0.2s;
          box-shadow: 0 10px 40px rgba(0,0,0,0.08);
        }
        .search-icon { color: #999; flex-shrink: 0; }
        .search-input {
          border: none; outline: none;
          background: transparent;
          font-size: 0.88rem; color: #333;
          width: 100%; font-family: 'Inter', sans-serif;
        }
        .search-input::placeholder { color: #b0b8c4; }

        .filter-pills { display: flex; gap: 10px; }
        .filter-pill {
          display: flex; align-items: center; gap: 5px;
          padding: 0.45rem 1.1rem;
          border-radius: 30px;
          border: 1px solid #e8e0d0;
          background: #ffffff;
          font-size: 0.82rem; font-weight: 600;
          color: #555; cursor: pointer;
          transition: all 0.2s;
          font-family: 'Inter', sans-serif;
          box-shadow: 0 2px 6px rgba(0,0,0,0.04);
        }
        .filter-pill:hover { border-color: #c8bfb0; background: #f9f4ec; }
        .filter-pill.active {
          background: #1a1c1e; color: white;
          border-color: #1a1c1e;
          box-shadow: 0 4px 14px rgba(16,42,90,0.35);
        }

        /* ── Status Filter Tabs ── */
        .status-tabs-row {
          display: flex;
          gap: 0;
          background: #ffffff;
          border-radius: 14px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.08);
          border: 1px solid #e8e0d0;
          overflow: hidden;
          margin-bottom: 1.5rem;
        }
        .status-tab {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 0.75rem 1rem;
          border: none;
          background: transparent;
          font-size: 0.82rem;
          font-weight: 600;
          color: #555;
          cursor: pointer;
          transition: all 0.2s;
          font-family: 'Inter', sans-serif;
          border-right: 1px solid rgba(0,0,0,0.06);
          position: relative;
        }
        .status-tab:last-child { border-right: none; }
        .status-tab:hover { background: #f8f9fc; color: #333; }
        .status-tab.active {
          background: #f0f4ff;
          color: #1a1c1e;
          font-weight: 700;
        }
        .status-tab.active::after {
          content: '';
          position: absolute;
          bottom: 0; left: 0; right: 0;
          height: 3px;
          border-radius: 3px 3px 0 0;
        }
        .status-tab.active.st-pending::after { background: #d4850a; }
        .status-tab.active.st-responded::after { background: #0078d4; }
        .status-tab.active.st-reserved::after { background: #1a1c1e; }
        .status-tab.active.st-closed::after { background: #6b7280; }
        .status-tab.active::after { background: #1a1c1e; }

        .st-dot {
          width: 8px; height: 8px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .st-count {
          font-size: 0.7rem;
          font-weight: 700;
          background: #f0f2f5;
          color: #888;
          padding: 1px 7px;
          border-radius: 10px;
          min-width: 20px;
          text-align: center;
        }
        .status-tab.active .st-count {
          background: #1a1c1e;
          color: white;
        }

        .tracker-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .tracker-card {
          background: #ffffff;
          border-radius: 18px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.08);
          border: 1px solid #e8e0d0;
          overflow: hidden;
          transition: box-shadow 0.2s, transform 0.2s;
        }
        .tracker-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 15px 50px rgba(0,0,0,0.12);
        }
        .tracker-card.expanded {
          border-color: #c8bfb0;
          box-shadow: 0 20px 60px rgba(0,0,0,0.15);
        }

        .tracker-card-header {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1.1rem 1.5rem;
          cursor: pointer;
          transition: background 0.15s;
        }
        .tracker-card-header:hover { background: #fafbfd; }

        .direction-badge {
          width: 42px; height: 42px;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .dir-in { background: #eef2ff; color: #1a1c1e; }
        .dir-out { background: #fff8eb; color: #d4850a; }

        .tracker-info { flex: 1; min-width: 0; }

        .tracker-top-row {
          display: flex;
          justify-content: flex-start;
          align-items: center;
          gap: 10px;
          margin-bottom: 3px;
        }
        .tracker-client {
          font-weight: 700; font-size: 0.95rem;
          color: #1a1c1e;
        }

        .status-tag {
          font-size: 0.68rem; font-weight: 700;
          padding: 3px 10px; border-radius: 20px;
          letter-spacing: 0.3px; white-space: nowrap;
        }
        .tag-pending { background: #fff8eb; color: #d4850a; }
        .tag-responded { background: #eef6ff; color: #0078d4; }
        .tag-reserved { background: #edfcf2; color: #17a34a; }
        .tag-closed { background: #f3f4f6; color: #6b7280; }

        .tracker-subject {
          font-size: 0.86rem; font-weight: 600; color: #444;
          display: block;
          white-space: nowrap; overflow: hidden;
          text-overflow: ellipsis;
          margin-bottom: 5px;
        }

        .tracker-meta {
          display: flex; align-items: center; gap: 14px;
          font-size: 0.75rem; color: #aaa; font-weight: 500;
        }
        .tracker-direction-label {
          background: #f0f2f5;
          padding: 1px 8px; border-radius: 4px;
          font-size: 0.7rem; font-weight: 600; color: #777;
        }
        .tracker-updates-count {
          display: flex; align-items: center; gap: 4px;
        }
        .itinerary-link-badge {
          display: flex; align-items: center; gap: 4px;
          background: #f3ead8;
          color: #1a1c1e;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 0.72rem;
          font-weight: 600;
          border: 1px solid #e8e0d0;
        }
        .itinerary-code-highlight {
          font-weight: 700;
          line-height: 1.4;
        }

        .sentiment-badge {
          font-size: 0.65rem;
          padding: 2px 8px;
          border-radius: 4px;
          font-weight: 800;
          text-transform: uppercase;
        }
        .sent-positive { background: #E2F8EB; color: #27AE60; }
        .sent-neutral { background: #F1F3F5; color: #667085; }
        .sent-urgent { background: #FFF4F4; color: #EB5757; }

        /* Latest update preview on collapsed card */
        .latest-update-preview {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 6px;
          padding: 5px 10px;
          background: #f8f9fc;
          border-radius: 8px;
          border: 1px solid #eff1f4;
        }
        .latest-dot {
          width: 7px; height: 7px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .latest-text {
          font-size: 0.76rem;
          color: #666;
          font-weight: 500;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          flex: 1;
          min-width: 0;
        }
        .latest-time {
          font-size: 0.68rem;
          color: #aaa;
          font-weight: 500;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .tracker-actions {
          display: flex; align-items: center; gap: 12px;
          flex-shrink: 0;
        }
        .open-link-btn {
          display: flex; align-items: center; gap: 6px;
          background: #f0f4ff; color: #1a1c1e;
          border: 1px solid #d0d8e8;
          border-radius: 10px;
          padding: 0.45rem 0.9rem;
          font-size: 0.78rem; font-weight: 700;
          text-decoration: none;
          transition: all 0.2s;
          white-space: nowrap;
        }
        .open-link-btn:hover {
          background: #1a1c1e; color: white;
          border-color: #1a1c1e;
        }
        .expand-icon { color: #bbb; transition: color 0.2s; }
        .tracker-card.expanded .expand-icon { color: #1a1c1e; }

        /* ── Expanded Section ── */
        .tracker-expanded {
          border-top: 1px solid #f0f2f5;
          padding: 1.25rem 1.5rem;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.5rem;
          animation: slideDown 0.25s ease;
        }

        /* ── Timeline ── */
        .timeline-title, .add-note-title {
          font-size: 0.72rem; font-weight: 700;
          text-transform: uppercase; letter-spacing: 1.2px;
          color: #999; margin: 0 0 1rem 0;
        }
        .timeline-item {
          display: flex; gap: 12px;
          margin-bottom: 0;
        }
        .timeline-dot-wrap {
          display: flex; flex-direction: column; align-items: center;
          padding-top: 5px;
        }
        .timeline-dot {
          width: 10px; height: 10px;
          border-radius: 50%; flex-shrink: 0;
        }
        .timeline-dot.tag-pending { background: #d4850a; }
        .timeline-dot.tag-responded { background: #0078d4; }
        .timeline-dot.tag-reserved { background: #1a1c1e; }
        .timeline-dot.tag-closed { background: #6b7280; }
        .timeline-line {
          width: 2px; flex: 1;
          background: #e8ecf1;
          margin: 4px 0;
          min-height: 20px;
        }
        .timeline-content {
          flex: 1;
          padding-bottom: 1rem;
        }
        .timeline-header {
          display: flex; align-items: center; gap: 8px;
          margin-bottom: 4px;
        }
        .timeline-status {
          font-size: 0.68rem; font-weight: 700;
          padding: 2px 8px; border-radius: 6px;
        }
        .timeline-time {
          font-size: 0.72rem; color: #aaa; font-weight: 500;
        }
        .timeline-note {
          font-size: 0.84rem; color: #555;
          line-height: 1.5; margin: 0;
        }

        /* ── Edit Email Link ── */
        .link-edit-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin-bottom: 0.5rem;
        }
        .link-edit-input-wrap {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 8px;
          background: #f9fafb;
          border: 1.5px solid #e0e4ea;
          border-radius: 10px;
          padding: 0 0.75rem;
          transition: border-color 0.2s;
        }
        .link-edit-input-wrap:focus-within {
          border-color: #1a1c1e;
          box-shadow: 0 0 0 3px rgba(0,0,0,0.08);
        }
        .link-edit-icon { color: #999; flex-shrink: 0; }
        .link-edit-input {
          border: none;
          outline: none;
          background: transparent;
          font-size: 0.84rem;
          font-family: inherit;
          color: #333;
          padding: 0.55rem 0;
          width: 100%;
        }
        .link-edit-input::placeholder { color: #b0b8c4; }
        .link-save-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #1a1c1e;
          color: white;
          border: none;
          border-radius: 10px;
          padding: 0.55rem 1rem;
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
          font-family: inherit;
          white-space: nowrap;
        }
        .link-save-btn:hover {
          background: #2d2f32;
          box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        }

        /* ── Add Note ── */
        .note-form {
          display: flex; flex-direction: column; gap: 0.75rem;
        }
        .note-textarea {
          width: 100%;
          min-height: 80px;
          padding: 0.75rem;
          border: 1.5px solid #e0e4ea;
          border-radius: 12px;
          font-size: 0.85rem;
          font-family: inherit;
          color: #333;
          resize: vertical;
          background: #f9fafb;
          transition: border-color 0.2s;
        }
        .note-textarea:focus {
          outline: none;
          border-color: #1a1c1e;
          box-shadow: 0 0 0 3px rgba(0,0,0,0.08);
        }
        .note-textarea::placeholder { color: #b0b8c4; }

        .note-form-bottom {
          display: flex; align-items: center; gap: 0.75rem;
        }
        .status-select {
          padding: 0.5rem 0.75rem;
          border: 1.5px solid #e0e4ea;
          border-radius: 10px;
          font-size: 0.82rem;
          font-family: inherit;
          color: #333;
          background: #f9fafb;
          cursor: pointer;
        }
        .status-select:focus {
          outline: none;
          border-color: #1a1c1e;
        }
        .add-note-btn {
          display: flex; align-items: center; gap: 6px;
          background: #1a1c1e; color: white;
          border: none; border-radius: 10px;
          padding: 0.5rem 1rem;
          font-size: 0.82rem; font-weight: 700;
          cursor: pointer; transition: all 0.2s;
          font-family: inherit;
        }
        .add-note-btn:hover {
          background: #2d2f32;
          box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        }

        /* ── Empty State ── */
        .empty-state {
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          padding: 4rem 2rem;
          color: #bbb; gap: 1rem;
          font-size: 0.95rem;
          background: white;
          border-radius: 18px;
          box-shadow: 0 2px 14px rgba(0,0,0,0.06);
        }

        /* ── Responsive ── */
        @media (max-width: 900px) {
          .stat-cards-row { grid-template-columns: repeat(2, 1fr); }
          .tracker-expanded { grid-template-columns: 1fr; }
          .controls-row { flex-direction: column; align-items: stretch; }
          .emails-search-box { min-width: unset; }
        }
        @media (max-width: 600px) {
          .stat-cards-row { grid-template-columns: 1fr 1fr; }
          .form-row { flex-direction: column; }
          .tracker-card-header { flex-wrap: wrap; }
          .tracker-actions { width: 100%; justify-content: flex-end; margin-top: 0.5rem; }
          .filter-pills { flex-wrap: wrap; }
        }
      `}</style>
    </>
  );
}
