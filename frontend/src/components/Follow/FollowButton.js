import React, { useState } from 'react';
import { followsAPI } from '../../services/api';
import './FollowButton.css';

const FollowButton = ({ 
  userId, 
  initialIsFollowing = false, 
  initialIsPending = false,
  onFollowChange,
  size = 'medium'
}) => {
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [isPending, setIsPending] = useState(initialIsPending);
  const [loading, setLoading] = useState(false);
  const [showUnfollowConfirm, setShowUnfollowConfirm] = useState(false);

  const handleFollow = async () => {
    if (loading) return;
    
    setLoading(true);
    try {
      await followsAPI.sendRequest(userId);
      setIsPending(true);
      if (onFollowChange) {
        onFollowChange({ isFollowing: false, isPending: true });
      }
    } catch (error) {
      console.error('Failed to send follow request:', error);
      alert(error.message || 'Failed to send follow request');
    } finally {
      setLoading(false);
    }
  };

  const handleUnfollow = async () => {
    if (loading) return;
    
    setLoading(true);
    try {
      await followsAPI.unfollow(userId);
      setIsFollowing(false);
      setIsPending(false);
      setShowUnfollowConfirm(false);
      if (onFollowChange) {
        onFollowChange({ isFollowing: false, isPending: false });
      }
    } catch (error) {
      console.error('Failed to unfollow:', error);
      alert(error.message || 'Failed to unfollow');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRequest = async () => {
    if (loading) return;
    
    setLoading(true);
    try {
      await followsAPI.unfollow(userId);
      setIsPending(false);
      if (onFollowChange) {
        onFollowChange({ isFollowing: false, isPending: false });
      }
    } catch (error) {
      console.error('Failed to cancel request:', error);
      alert(error.message || 'Failed to cancel request');
    } finally {
      setLoading(false);
    }
  };

  if (isFollowing) {
    return (
      <>
        <button 
          className={`follow-btn following ${size}`}
          onClick={() => setShowUnfollowConfirm(true)}
          disabled={loading}
        >
          {loading ? '...' : 'Following'}
        </button>
        
        {showUnfollowConfirm && (
          <div className="unfollow-modal-overlay">
            <div className="unfollow-modal">
              <h3>Unfollow?</h3>
              <p>Are you sure you want to unfollow this user?</p>
              <div className="unfollow-modal-actions">
                <button 
                  className="btn btn-secondary"
                  onClick={() => setShowUnfollowConfirm(false)}
                >
                  Cancel
                </button>
                <button 
                  className="btn btn-danger"
                  onClick={handleUnfollow}
                  disabled={loading}
                >
                  {loading ? 'Unfollowing...' : 'Unfollow'}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  if (isPending) {
    return (
      <button 
        className={`follow-btn pending ${size}`}
        onClick={handleCancelRequest}
        disabled={loading}
      >
        {loading ? '...' : 'Requested'}
      </button>
    );
  }

  return (
    <button 
      className={`follow-btn ${size}`}
      onClick={handleFollow}
      disabled={loading}
    >
      {loading ? '...' : 'Follow'}
    </button>
  );
};

export default FollowButton;
