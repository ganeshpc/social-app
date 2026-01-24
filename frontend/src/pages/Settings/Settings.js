import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import Alert from '../../components/Common/Alert';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';
import { getImageUrl, getInitials } from '../../utils/helpers';
import './Settings.css';

const Settings = () => {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    displayName: user?.displayName || '',
    bio: user?.bio || ''
  });
  const [isPrivate, setIsPrivate] = useState(user?.isPrivate ?? true);
  const [avatar, setAvatar] = useState(user?.avatar || null);
  const [loading, setLoading] = useState(false);
  const [privacyLoading, setPrivacyLoading] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const result = await updateUser(formData);
      if (result.success) {
        setMessage({ type: 'success', text: 'Profile updated successfully!' });
      } else {
        setMessage({ type: 'error', text: result.error || 'Failed to update profile' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to update profile' });
    } finally {
      setLoading(false);
    }
  };

  const handlePrivacyToggle = async () => {
    setPrivacyLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const newPrivacy = !isPrivate;
      await authAPI.updatePrivacy(newPrivacy);
      setIsPrivate(newPrivacy);
      
      // Update user context (skip API call since we just made one)
      await updateUser({ isPrivate: newPrivacy }, true);
      
      setMessage({ 
        type: 'success', 
        text: `Your account is now ${newPrivacy ? 'private' : 'public'}` 
      });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to update privacy setting' });
    } finally {
      setPrivacyLoading(false);
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setMessage({ type: 'error', text: 'Please select a valid image file (JPEG, PNG, GIF, or WebP)' });
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'Image size must be less than 5MB' });
      return;
    }

    setAvatarLoading(true);
    setMessage({ type: '', text: '' });

    const formData = new FormData();
    formData.append('avatar', file);

    try {
      const response = await authAPI.uploadAvatar(formData);
      const newAvatar = response.data.data.user.avatar;
      setAvatar(newAvatar);
      
      // Update user context (skip API call since we just made one)
      await updateUser({ avatar: newAvatar }, true);
      
      setMessage({ type: 'success', text: 'Profile picture updated!' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to upload profile picture' });
    } finally {
      setAvatarLoading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveAvatar = async () => {
    if (!avatar) return;

    setAvatarLoading(true);
    setMessage({ type: '', text: '' });

    try {
      await authAPI.removeAvatar();
      setAvatar(null);
      
      // Update user context (skip API call since we just made one)
      await updateUser({ avatar: null }, true);
      
      setMessage({ type: 'success', text: 'Profile picture removed' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to remove profile picture' });
    } finally {
      setAvatarLoading(false);
    }
  };

  return (
    <Layout>
      <div className="settings-container">
        <div className="settings-card">
          <h1>Settings</h1>

          {message.text && (
            <Alert 
              type={message.type} 
              message={message.text} 
              onClose={() => setMessage({ type: '', text: '' })} 
            />
          )}

          {/* Profile Picture Section */}
          <section className="settings-section">
            <h2>Profile Picture</h2>
            <div className="avatar-section">
              <div 
                className={`avatar-preview ${avatarLoading ? 'loading' : ''}`}
                onClick={handleAvatarClick}
              >
                {avatar ? (
                  <img src={getImageUrl(avatar)} alt="Profile" />
                ) : (
                  <span className="avatar-initials">{getInitials(user?.displayName)}</span>
                )}
                <div className="avatar-overlay">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                    <circle cx="12" cy="13" r="4"></circle>
                  </svg>
                </div>
                {avatarLoading && <div className="avatar-spinner"></div>}
              </div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleAvatarChange}
                accept="image/jpeg,image/png,image/gif,image/webp"
                hidden
              />
              <div className="avatar-actions">
                <button 
                  className="btn btn-secondary btn-small"
                  onClick={handleAvatarClick}
                  disabled={avatarLoading}
                >
                  {avatar ? 'Change Photo' : 'Upload Photo'}
                </button>
                {avatar && (
                  <button 
                    className="btn btn-danger-outline btn-small"
                    onClick={handleRemoveAvatar}
                    disabled={avatarLoading}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Privacy Section */}
          <section className="settings-section">
            <h2>Account Privacy</h2>
            <div className="privacy-toggle">
              <div className="privacy-info">
                <div className="privacy-status">
                  {isPrivate ? (
                    <>
                      <span className="privacy-icon">🔒</span>
                      <div>
                        <strong>Private Account</strong>
                        <p>Only approved followers can see your posts</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="privacy-icon">🌐</span>
                      <div>
                        <strong>Public Account</strong>
                        <p>Anyone can see your posts</p>
                      </div>
                    </>
                  )}
                </div>
              </div>
              <button 
                className={`toggle-btn ${isPrivate ? 'private' : 'public'}`}
                onClick={handlePrivacyToggle}
                disabled={privacyLoading}
              >
                <span className="toggle-slider"></span>
              </button>
            </div>
          </section>

          {/* Profile Section */}
          <section className="settings-section">
            <h2>Edit Profile</h2>
            <form onSubmit={handleProfileSubmit}>
              <div className="form-group">
                <label htmlFor="displayName">Display Name</label>
                <input
                  type="text"
                  id="displayName"
                  name="displayName"
                  value={formData.displayName}
                  onChange={handleChange}
                  placeholder="Your display name"
                  maxLength={50}
                />
              </div>

              <div className="form-group">
                <label htmlFor="bio">Bio</label>
                <textarea
                  id="bio"
                  name="bio"
                  value={formData.bio}
                  onChange={handleChange}
                  placeholder="Tell us about yourself..."
                  rows={3}
                  maxLength={160}
                />
                <span className="char-count">{formData.bio.length}/160</span>
              </div>

              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => navigate(`/profile/${user?.username}`)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={loading}
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </Layout>
  );
};

export default Settings;
