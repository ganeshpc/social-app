import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { followsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getImageUrl, getInitials } from '../../utils/helpers';
import LoadingSpinner from '../Common/LoadingSpinner';
import './FollowList.css';

const FollowList = ({ userId, type, onClose, onCountChange }) => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({});
  const [actionLoading, setActionLoading] = useState({});

  const isOwnProfile = currentUser?.id === userId;
  const title = type === 'followers' ? 'Followers' : 'Following';

  const fetchUsers = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    
    try {
      const response = type === 'followers'
        ? await followsAPI.getFollowers(userId, page)
        : await followsAPI.getFollowing(userId, page);
      
      const data = response.data.data;
      const userList = type === 'followers' ? data.followers : data.following;
      
      if (page === 1) {
        setUsers(userList);
      } else {
        setUsers(prev => [...prev, ...userList]);
      }
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message || `Failed to load ${type}`);
    } finally {
      setLoading(false);
    }
  }, [userId, type]);

  useEffect(() => {
    fetchUsers(1);
  }, [fetchUsers]);

  const handleRemoveFollower = async (followerId) => {
    setActionLoading(prev => ({ ...prev, [followerId]: true }));
    
    try {
      await followsAPI.removeFollower(followerId);
      setUsers(prev => prev.filter(u => u.id !== followerId));
      if (onCountChange) {
        onCountChange(type, -1);
      }
    } catch (err) {
      alert(err.message || 'Failed to remove follower');
    } finally {
      setActionLoading(prev => ({ ...prev, [followerId]: false }));
    }
  };

  const handleUnfollow = async (followingId) => {
    setActionLoading(prev => ({ ...prev, [followingId]: true }));
    
    try {
      await followsAPI.unfollow(followingId);
      setUsers(prev => prev.filter(u => u.id !== followingId));
      if (onCountChange) {
        onCountChange(type, -1);
      }
    } catch (err) {
      alert(err.message || 'Failed to unfollow');
    } finally {
      setActionLoading(prev => ({ ...prev, [followingId]: false }));
    }
  };

  const handleLoadMore = () => {
    if (pagination.hasMore && !loading) {
      fetchUsers(pagination.page + 1);
    }
  };

  return (
    <div className="follow-list-overlay" onClick={onClose}>
      <div className="follow-list-modal" onClick={e => e.stopPropagation()}>
        <div className="follow-list-header">
          <h2>{title}</h2>
          <button className="close-btn" onClick={onClose}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div className="follow-list-content">
          {error && (
            <div className="follow-list-error">{error}</div>
          )}

          {loading && users.length === 0 ? (
            <div className="follow-list-loading">
              <LoadingSpinner size="medium" />
            </div>
          ) : users.length === 0 ? (
            <div className="follow-list-empty">
              <p>
                {type === 'followers' 
                  ? 'No followers yet' 
                  : 'Not following anyone yet'}
              </p>
            </div>
          ) : (
            <>
              <ul className="follow-list">
                {users.map(user => (
                  <li key={user.id} className="follow-list-item">
                    <Link 
                      to={`/profile/${user.username}`} 
                      className="user-info"
                      onClick={onClose}
                    >
                      <div className="user-avatar">
                        {user.avatar ? (
                          <img src={getImageUrl(user.avatar)} alt={user.displayName} />
                        ) : (
                          <span className="avatar-initials">{getInitials(user.displayName)}</span>
                        )}
                      </div>
                      <div className="user-details">
                        <span className="username">{user.username}</span>
                        <span className="display-name">{user.displayName}</span>
                      </div>
                    </Link>

                    {isOwnProfile && user.id !== currentUser.id && (
                      <div className="action-buttons">
                        {type === 'followers' ? (
                          <button
                            className="btn btn-small btn-danger"
                            onClick={() => handleRemoveFollower(user.id)}
                            disabled={actionLoading[user.id]}
                          >
                            {actionLoading[user.id] ? '...' : 'Remove'}
                          </button>
                        ) : (
                          <button
                            className="btn btn-small btn-secondary"
                            onClick={() => handleUnfollow(user.id)}
                            disabled={actionLoading[user.id]}
                          >
                            {actionLoading[user.id] ? '...' : 'Unfollow'}
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>

              {loading && users.length > 0 && (
                <div className="follow-list-loading-more">
                  <LoadingSpinner size="small" />
                </div>
              )}

              {pagination.hasMore && !loading && (
                <button className="load-more-btn" onClick={handleLoadMore}>
                  Load More
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default FollowList;