import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getInitials, getImageUrl } from '../../utils/helpers';
import SearchBar from '../Search/SearchBar';
import FollowRequests from '../Follow/FollowRequests';
import { followsAPI } from '../../services/api';
import './Navbar.css';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [pendingCount, setPendingCount] = useState(0);
  const [showRequests, setShowRequests] = useState(false);

  const fetchPendingCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const response = await followsAPI.getCounts();
      setPendingCount(response.data.data.counts.pendingRequests);
    } catch (err) {
      console.error('Failed to fetch pending count:', err);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchPendingCount();
  }, [fetchPendingCount]);

  const handleRequestHandled = useCallback(() => {
    fetchPendingCount();
  }, [fetchPendingCount]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand">
          <span className="brand-icon">📸</span>
          <span className="brand-text">SocialSnap</span>
        </Link>

        {isAuthenticated && <SearchBar />}

        <div className="navbar-actions">
          {isAuthenticated ? (
            <>
              <Link to="/" className="nav-link" title="Feed">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                  <polyline points="9 22 9 12 15 12 15 22"></polyline>
                </svg>
              </Link>
              
              <Link to="/create" className="nav-link create-post-btn" title="Create Post">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="12" y1="8" x2="12" y2="16"></line>
                  <line x1="8" y1="12" x2="16" y2="12"></line>
                </svg>
              </Link>

              <div className="follow-requests-nav">
                <button 
                  className="nav-link requests-btn"
                  onClick={() => setShowRequests(!showRequests)}
                  title="Follow Requests"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                    <circle cx="8.5" cy="7" r="4"></circle>
                    <line x1="20" y1="8" x2="20" y2="14"></line>
                    <line x1="23" y1="11" x2="17" y2="11"></line>
                  </svg>
                  {pendingCount > 0 && (
                    <span className="requests-badge">{pendingCount}</span>
                  )}
                </button>
                
                {showRequests && (
                  <div className="requests-dropdown">
                    <div className="requests-dropdown-header">
                      <h3>Follow Requests</h3>
                      <button 
                        className="close-dropdown"
                        onClick={() => setShowRequests(false)}
                      >
                        ×
                      </button>
                    </div>
                    <div className="requests-dropdown-content">
                      <FollowRequests onRequestHandled={handleRequestHandled} />
                    </div>
                  </div>
                )}
              </div>

              <div className="user-menu">
                <Link to={`/profile/${user.username}`} className="user-avatar" title="Profile">
                  {user.avatar ? (
                    <img src={getImageUrl(user.avatar)} alt={user.displayName} />
                  ) : (
                    <span className="avatar-initials">{getInitials(user.displayName)}</span>
                  )}
                </Link>
                
                <button onClick={handleLogout} className="logout-btn" title="Logout">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                    <polyline points="16 17 21 12 16 7"></polyline>
                    <line x1="21" y1="12" x2="9" y2="12"></line>
                  </svg>
                </button>
              </div>
            </>
          ) : (
            <div className="auth-links">
              <Link to="/login" className="nav-link-text">Login</Link>
              <Link to="/register" className="btn btn-primary">Sign Up</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
