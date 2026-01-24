import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { followsAPI } from '../../services/api';
import { getImageUrl, getInitials } from '../../utils/helpers';
import LoadingSpinner from '../Common/LoadingSpinner';
import './FollowRequests.css';

const FollowRequests = ({ onRequestHandled }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  const fetchRequests = useCallback(async () => {
    try {
      const response = await followsAPI.getPendingRequests();
      setRequests(response.data.data.requests);
    } catch (error) {
      console.error('Failed to fetch follow requests:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleAccept = async (userId) => {
    setProcessingId(userId);
    try {
      await followsAPI.acceptRequest(userId);
      setRequests(prev => prev.filter(req => req.user.id !== userId));
      if (onRequestHandled) onRequestHandled();
    } catch (error) {
      console.error('Failed to accept request:', error);
      alert(error.message || 'Failed to accept request');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (userId) => {
    setProcessingId(userId);
    try {
      await followsAPI.rejectRequest(userId);
      setRequests(prev => prev.filter(req => req.user.id !== userId));
      if (onRequestHandled) onRequestHandled();
    } catch (error) {
      console.error('Failed to reject request:', error);
      alert(error.message || 'Failed to reject request');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return <LoadingSpinner size="small" />;
  }

  if (requests.length === 0) {
    return (
      <div className="no-requests">
        <p>No pending follow requests</p>
      </div>
    );
  }

  return (
    <div className="follow-requests">
      <h3 className="requests-title">Follow Requests ({requests.length})</h3>
      <div className="requests-list">
        {requests.map(request => (
          <div key={request.id} className="request-item">
            <Link to={`/profile/${request.user.username}`} className="request-user">
              <div className="request-avatar">
                {request.user.avatar ? (
                  <img src={getImageUrl(request.user.avatar)} alt={request.user.displayName} />
                ) : (
                  <span className="avatar-initials">{getInitials(request.user.displayName)}</span>
                )}
              </div>
              <div className="request-info">
                <span className="request-username">{request.user.username}</span>
                <span className="request-display-name">{request.user.displayName}</span>
              </div>
            </Link>
            <div className="request-actions">
              <button 
                className="request-btn accept"
                onClick={() => handleAccept(request.user.id)}
                disabled={processingId === request.user.id}
              >
                {processingId === request.user.id ? '...' : 'Accept'}
              </button>
              <button 
                className="request-btn reject"
                onClick={() => handleReject(request.user.id)}
                disabled={processingId === request.user.id}
              >
                {processingId === request.user.id ? '...' : 'Reject'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FollowRequests;
