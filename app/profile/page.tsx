"use client";

import React, { useState, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';
import { db, storage } from '@/utils/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Camera, Save, User as UserIcon, Mail, Shield, Loader2, Check } from 'lucide-react';
import CachedImage from '@/components/common/CachedImage';

export default function ProfilePage() {
    const { notify } = useNotification();
    const { currentUser, userData, loading } = useAuth();
    const [name, setName] = useState(userData?.name || '');
    const [isUpdating, setIsUpdating] = useState(false);
    const [uploadStatus, setUploadStatus] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Update name when userData loads
    React.useEffect(() => {
        if (userData?.name) setName(userData.name);
    }, [userData]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="animate-spin text-gray-400" size={32} />
            </div>
        );
    }

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !currentUser) return;

        const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
        if (!validTypes.includes(file.type)) {
            setUploadStatus('Please upload an image (PNG, JPG, or WEBP).');
            return;
        }

        setUploadStatus('Uploading...');
        try {
            const path = `profiles/${currentUser.uid}/${Date.now()}_${file.name}`;
            const storageRef = ref(storage, path);
            await uploadBytes(storageRef, file, { contentType: file.type });
            const downloadUrl = await getDownloadURL(storageRef);

            await updateDoc(doc(db, "users", currentUser.uid), {
                photoURL: downloadUrl
            });

            setUploadStatus('✓ Profile picture updated');
            setTimeout(() => setUploadStatus(null), 3000);
        } catch (error) {
            console.error("Upload error:", error);
            setUploadStatus('Failed to upload image.');
        }
    };

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser) return;

        setIsUpdating(true);
        try {
            await updateDoc(doc(db, "users", currentUser.uid), {
                name: name
            });
            notify("success", "Profile updated successfully");
        } catch (error) {
            console.error("Save error:", error);
            notify("error", "Failed to update profile.");
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <div className="profile-container">
            <header className="profile-header">
                <h1>Account Settings</h1>
                <p>Manage your profile information and account preferences.</p>
            </header>

            <div className="profile-grid">
                {/* Profile Card */}
                <div className="card profile-main-card">
                    <div className="avatar-section">
                        <div className="avatar-wrapper">
                            {userData?.photoURL ? (
                                <CachedImage
                                    src={userData.photoURL}
                                    alt="Profile"
                                    className="profile-img"
                                    style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', border: '4px solid #fff', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                />
                            ) : (
                                <div className="avatar-placeholder">
                                    <UserIcon size={40} color="#fff" />
                                </div>
                            )}
                            <button 
                                className="camera-btn" 
                                onClick={() => fileInputRef.current?.click()}
                                title="Change profile picture"
                            >
                                <Camera size={16} />
                            </button>
                            <input 
                                ref={fileInputRef}
                                type="file"
                                className="hidden"
                                accept="image/*"
                                onChange={handleImageUpload}
                            />
                        </div>
                        <div className="user-intro">
                            <h2>{userData?.name || 'User'}</h2>
                            <span className="role-tag">{userData?.role || 'User'}</span>
                        </div>
                        {uploadStatus && (
                            <p className={`status-msg ${uploadStatus.startsWith('✓') ? 'success' : 'error'}`}>
                                {uploadStatus}
                            </p>
                        )}
                    </div>

                    <form onSubmit={handleUpdateProfile} className="profile-form">
                        <div className="form-group">
                            <label><UserIcon size={14} /> Full Name</label>
                            <input 
                                type="text" 
                                value={name} 
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Enter your full name"
                                required
                            />
                        </div>
                        <div className="form-group readonly">
                            <label><Mail size={14} /> Email Address</label>
                            <input type="email" value={currentUser?.email || ''} readOnly />
                            <span className="hint">Email cannot be changed manually.</span>
                        </div>
                        <div className="form-group readonly">
                            <label><Shield size={14} /> Account Role</label>
                            <input type="text" value={userData?.role || 'Standard User'} readOnly />
                        </div>

                        <button type="submit" className="save-btn" disabled={isUpdating}>
                            {isUpdating ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                            {isUpdating ? 'Saving...' : 'Save Changes'}
                        </button>
                        
                    </form>
                </div>

                {/* Info Card */}
                <div className="card profile-info-card">
                    <h3>Account Security</h3>
                    <div className="security-item">
                        <div className="item-icon">
                            <Check size={16} className="text-green-500" />
                        </div>
                        <div className="item-text">
                            <h4>Secure Authentication</h4>
                            <p>Your account is fully secured with industry-standard encrypted authentication.</p>
                        </div>
                    </div>
                    <div className="security-item">
                        <div className="item-icon">
                            <Check size={16} className="text-green-500" />
                        </div>
                        <div className="item-text">
                            <h4>Cloud Storage</h4>
                            <p>Your profile images are stored securely on Google Cloud infrastructure.</p>
                        </div>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .profile-container {
                    max-width: 1000px;
                    margin: 0 auto;
                }
                .profile-header {
                    margin-bottom: 2.5rem;
                }
                .profile-header h1 {
                    font-size: 2rem;
                    font-weight: 700;
                    margin-bottom: 0.5rem;
                }
                .profile-header p {
                    color: #666;
                }

                .profile-grid {
                    display: grid;
                    grid-template-columns: 1.5fr 1fr;
                    gap: 2rem;
                }

                .card {
                    background: #fff;
                    border-radius: 20px;
                    padding: 2rem;
                    border: 1px solid #f0f0f0;
                    box-shadow: 0 4px 20px rgba(0,0,0,0.03);
                }

                /* Avatar Section */
                .avatar-section {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    margin-bottom: 2.5rem;
                    padding-bottom: 2rem;
                    border-bottom: 1px solid #f1f5f9;
                }
                .avatar-wrapper {
                    position: relative;
                    margin-bottom: 1.5rem;
                }
                .profile-img {
                    width: 120px;
                    height: 120px;
                    border-radius: 50%;
                    object-fit: cover;
                    border: 4px solid #fff;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                }
                .avatar-placeholder {
                    width: 120px;
                    height: 120px;
                    border-radius: 50%;
                    background: #1a1c1e;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border: 4px solid #fff;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                }
                .camera-btn {
                    position: absolute;
                    bottom: 0px;
                    right: 0px;
                    background: #ccff00;
                    color: #000;
                    border: none;
                    width: 32px;
                    height: 32px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.2);
                    transition: transform 0.2s;
                }
                .camera-btn:hover {
                    transform: scale(1.1);
                }
                .user-intro {
                    text-align: center;
                }
                .user-intro h2 {
                    font-size: 1.25rem;
                    font-weight: 700;
                    margin-bottom: 0.25rem;
                }
                .role-tag {
                    font-size: 0.75rem;
                    font-weight: 700;
                    text-transform: uppercase;
                    color: #666;
                    background: #f1f5f9;
                    padding: 4px 12px;
                    border-radius: 20px;
                    letter-spacing: 0.5px;
                }

                /* Form */
                .profile-form {
                    display: flex;
                    flex-direction: column;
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
                    color: #444;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                }
                .form-group input {
                    padding: 0.75rem 1rem;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 0.95rem;
                    outline: none;
                    transition: border-color 0.2s;
                }
                .form-group input:focus {
                    border-color: #1a1c1e;
                }
                .form-group.readonly input {
                    background: #f8fafc;
                    color: #64748b;
                    cursor: not-allowed;
                }
                .hint {
                    font-size: 0.75rem;
                    color: #94a3b8;
                }

                .save-btn {
                    margin-top: 1rem;
                    background: #1a1c1e;
                    color: #fff;
                    border: none;
                    padding: 0.85rem;
                    border-radius: 12px;
                    font-weight: 700;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 10px;
                    cursor: pointer;
                    transition: background 0.2s;
                }
                .save-btn:hover {
                    background: #000;
                }
                .save-btn:disabled {
                    background: #666;
                    cursor: not-allowed;
                }

                .status-msg {
                    font-size: 0.85rem;
                    font-weight: 500;
                    margin-top: 0.5rem;
                    text-align: center;
                }
                .status-msg.success { color: #10b981; }
                .status-msg.error { color: #ef4444; }

                /* Info Card */
                .profile-info-card h3 {
                    font-size: 1.1rem;
                    font-weight: 700;
                    margin-bottom: 1.5rem;
                }
                .security-item {
                    display: flex;
                    gap: 1rem;
                    margin-bottom: 1.5rem;
                }
                .item-icon {
                    width: 32px;
                    height: 32px;
                    background: #f0fdf4;
                    border-radius: 8px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                }
                .item-text h4 {
                    font-size: 0.9rem;
                    font-weight: 600;
                    margin-bottom: 2px;
                }
                .item-text p {
                    font-size: 0.8rem;
                    color: #64748b;
                    line-height: 1.4;
                }

                .hidden { display: none; }

                @media (max-width: 768px) {
                    .profile-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
        </div>
    );
}
