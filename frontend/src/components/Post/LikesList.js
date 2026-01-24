import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { postsAPI } from '../../services/api';
import { getImageUrl, getInitials } from '../../utils/helpers';
import LoadingSpinner from '../Common/LoadingSpinner';
import './LikesList.css';

const LikesList = ({ postId, onClose }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({});

  const fetchLikes = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    
    try {
      const response = await postsAPI.getLikes(postId, page);
      const data = response.data.data;
      
      if (page === 1) {
        setUsers(data.users);
      } else {
        setUsers(prev => [...prev, ...data.users]);
      }
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message || 'Failed to load likes');
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    fetchLikes(1);
  }, [fetchLikes]);

  const handleLoadMore = () => {
    if (pagination.hasMore && !loading) {
      fetchLikes(pagination.page + 1);
    }
  };

  return (
    <div className="likes-list-overlay" onClick={onClose}>
      <div className="likes-list-modal" onClick={e => e.stopPropagation()}>
        <div className="likes-list-header">
          <h2>Likes</h2>
          <button className="close-btn" onClick={onClose}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div className="likes-list-content">
          {error && (
            <div className="likes-list-error">{error}</div>
          )}

          {loading && users.length === 0 ? (
            <div className="likes-list-loading">
              <LoadingSpinner size="medium" />
            </div>
          ) : users.length === 0 ? (
            <div className="likes-list-empty">
              <p>No likes yet</p>
            </div>
          ) : (
            <>
              <ul className="likes-list">
                {users.map(user => (
                  <li key={user.id} className="likes-list-item">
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
                  </li>
                ))}
              </ul>

              {loading && users.length > 0 && (
                <div className="likes-list-loading-more">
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

export default LikesList;