import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { postsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { getImageUrl, getInitials, formatRelativeTime } from '../../utils/helpers';
import LoadingSpinner from '../Common/LoadingSpinner';
import './Comments.css';

const Comments = ({ postId, postOwnerId, onCommentAdded, onCommentDeleted }) => {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({});
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState({});

  const fetchComments = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    
    try {
      const response = await postsAPI.getComments(postId, page);
      const data = response.data.data;
      
      if (page === 1) {
        setComments(data.comments);
      } else {
        setComments(prev => [...prev, ...data.comments]);
      }
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message || 'Failed to load comments');
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    fetchComments(1);
  }, [fetchComments]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || submitting) return;

    setSubmitting(true);
    try {
      const response = await postsAPI.createComment(postId, newComment.trim());
      const comment = response.data.data.comment;
      setComments(prev => [...prev, comment]);
      setNewComment('');
      if (onCommentAdded) {
        onCommentAdded(comment);
      }
    } catch (err) {
      setError(err.message || 'Failed to add comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId) => {
    setDeleteLoading(prev => ({ ...prev, [commentId]: true }));
    
    try {
      await postsAPI.deleteComment(commentId);
      setComments(prev => prev.filter(c => c.id !== commentId));
      if (onCommentDeleted) {
        onCommentDeleted(commentId);
      }
    } catch (err) {
      setError(err.message || 'Failed to delete comment');
    } finally {
      setDeleteLoading(prev => ({ ...prev, [commentId]: false }));
    }
  };

  const handleLoadMore = () => {
    if (pagination.hasMore && !loading) {
      fetchComments(pagination.page + 1);
    }
  };

  const canDeleteComment = (comment) => {
    // User can delete their own comments or comments on their posts
    return user && (user.id === comment.user.id || user.id === postOwnerId);
  };

  return (
    <div className="comments-section">
      {error && (
        <div className="comments-error">{error}</div>
      )}

      {loading && comments.length === 0 ? (
        <div className="comments-loading">
          <LoadingSpinner size="small" />
        </div>
      ) : (
        <>
          <div className="comments-list">
            {comments.map(comment => (
              <div key={comment.id} className="comment">
                <Link to={`/profile/${comment.user.username}`} className="comment-avatar">
                  {comment.user.avatar ? (
                    <img src={getImageUrl(comment.user.avatar)} alt={comment.user.displayName} />
                  ) : (
                    <span className="avatar-initials">{getInitials(comment.user.displayName)}</span>
                  )}
                </Link>
                <div className="comment-body">
                  <p className="comment-content">
                    <Link to={`/profile/${comment.user.username}`} className="comment-username">
                      {comment.user.username}
                    </Link>
                    {' '}{comment.content}
                  </p>
                  <div className="comment-meta">
                    <span className="comment-time">{formatRelativeTime(comment.createdAt)}</span>
                    {canDeleteComment(comment) && (
                      <button
                        className="comment-delete"
                        onClick={() => handleDelete(comment.id)}
                        disabled={deleteLoading[comment.id]}
                      >
                        {deleteLoading[comment.id] ? '...' : 'Delete'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {loading && comments.length > 0 && (
            <div className="comments-loading-more">
              <LoadingSpinner size="small" />
            </div>
          )}

          {pagination.hasMore && !loading && (
            <button className="load-more-comments" onClick={handleLoadMore}>
              Load more comments
            </button>
          )}
        </>
      )}

      <form className="comment-form" onSubmit={handleSubmit}>
        <div className="comment-input-avatar">
          {user?.avatar ? (
            <img src={getImageUrl(user.avatar)} alt={user.displayName} />
          ) : (
            <span className="avatar-initials">{user ? getInitials(user.displayName) : '?'}</span>
          )}
        </div>
        <input
          type="text"
          className="comment-input"
          placeholder="Add a comment..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          maxLength={500}
          disabled={submitting}
        />
        <button 
          type="submit" 
          className="comment-submit"
          disabled={!newComment.trim() || submitting}
        >
          {submitting ? '...' : 'Post'}
        </button>
      </form>
    </div>
  );
};

export default Comments;