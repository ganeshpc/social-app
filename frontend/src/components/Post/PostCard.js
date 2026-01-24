import React, { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { postsAPI } from '../../services/api';
import { getImageUrl, formatRelativeTime, getInitials } from '../../utils/helpers';
import LikesList from './LikesList';
import Comments from './Comments';
import './PostCard.css';

const PostCard = ({ post, onDelete, onPostUpdate }) => {
  const { user } = useAuth();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isLiked, setIsLiked] = useState(post.isLiked || false);
  const [likeCount, setLikeCount] = useState(post.likeCount || 0);
  const [commentCount, setCommentCount] = useState(post.commentCount || 0);
  const [likeLoading, setLikeLoading] = useState(false);
  const [showLikesList, setShowLikesList] = useState(false);
  const [showComments, setShowComments] = useState(false);

  const isOwner = user && user.id === post.userId;
  const imageUrl = getImageUrl(post.imageUrl);

  const handleDelete = () => {
    if (onDelete) {
      onDelete(post.id);
    }
    setShowDeleteConfirm(false);
  };

  const handleLike = useCallback(async () => {
    if (likeLoading) return;
    
    setLikeLoading(true);
    try {
      if (isLiked) {
        await postsAPI.unlike(post.id);
        setIsLiked(false);
        setLikeCount(prev => Math.max(0, prev - 1));
      } else {
        await postsAPI.like(post.id);
        setIsLiked(true);
        setLikeCount(prev => prev + 1);
      }
    } catch (err) {
      console.error('Failed to toggle like:', err);
    } finally {
      setLikeLoading(false);
    }
  }, [isLiked, likeLoading, post.id]);

  const handleDoubleClick = useCallback(() => {
    if (!isLiked && !likeLoading) {
      handleLike();
    }
  }, [isLiked, likeLoading, handleLike]);

  const handleCommentAdded = useCallback(() => {
    setCommentCount(prev => prev + 1);
  }, []);

  const handleCommentDeleted = useCallback(() => {
    setCommentCount(prev => Math.max(0, prev - 1));
  }, []);

  return (
    <article className="post-card">
      <header className="post-header">
        <Link to={`/profile/${post.user.username}`} className="post-author">
          <div className="author-avatar">
            {post.user.avatar ? (
              <img src={getImageUrl(post.user.avatar)} alt={post.user.displayName} />
            ) : (
              <span className="avatar-initials">{getInitials(post.user.displayName)}</span>
            )}
          </div>
          <div className="author-info">
            <span className="author-username">{post.user.username}</span>
            <span className="post-time">{formatRelativeTime(post.createdAt)}</span>
          </div>
        </Link>
        
        {isOwner && onDelete && (
          <div className="post-actions">
            <button 
              className="action-btn"
              onClick={() => setShowDeleteConfirm(true)}
              title="Delete post"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>
          </div>
        )}
      </header>

      <div className="post-image-container" onDoubleClick={handleDoubleClick}>
        {!imageLoaded && !imageError && (
          <div className="image-placeholder">
            <div className="loading-spinner"></div>
          </div>
        )}
        {imageError ? (
          <div className="image-error">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <circle cx="8.5" cy="8.5" r="1.5"></circle>
              <polyline points="21 15 16 10 5 21"></polyline>
            </svg>
            <span>Image not available</span>
          </div>
        ) : (
          <img
            src={imageUrl}
            alt={post.caption || 'Post image'}
            className={`post-image ${imageLoaded ? 'loaded' : ''}`}
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
          />
        )}
      </div>

      <div className="post-interactions">
        <div className="interaction-buttons">
          <button 
            className={`interaction-btn like-btn ${isLiked ? 'liked' : ''}`}
            onClick={handleLike}
            disabled={likeLoading}
            title={isLiked ? 'Unlike' : 'Like'}
          >
            {isLiked ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
            )}
          </button>
          <button 
            className="interaction-btn comment-btn"
            onClick={() => setShowComments(!showComments)}
            title="Comments"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
          </button>
        </div>

        {likeCount > 0 && (
          <button 
            className="like-count"
            onClick={() => setShowLikesList(true)}
          >
            {likeCount} {likeCount === 1 ? 'like' : 'likes'}
          </button>
        )}
      </div>

      {post.caption && (
        <div className="post-content">
          <p className="post-caption">
            <Link to={`/profile/${post.user.username}`} className="caption-username">
              {post.user.username}
            </Link>
            {' '}{post.caption}
          </p>
        </div>
      )}

      {commentCount > 0 && !showComments && (
        <button 
          className="view-comments-btn"
          onClick={() => setShowComments(true)}
        >
          View {commentCount === 1 ? '1 comment' : `all ${commentCount} comments`}
        </button>
      )}

      {showComments && (
        <Comments 
          postId={post.id}
          postOwnerId={post.userId}
          onCommentAdded={handleCommentAdded}
          onCommentDeleted={handleCommentDeleted}
        />
      )}

      {showLikesList && (
        <LikesList 
          postId={post.id}
          onClose={() => setShowLikesList(false)}
        />
      )}

      {showDeleteConfirm && (
        <div className="delete-confirm-overlay">
          <div className="delete-confirm-modal">
            <h3>Delete Post?</h3>
            <p>Are you sure you want to delete this post? This action cannot be undone.</p>
            <div className="delete-confirm-actions">
              <button className="btn btn-secondary" onClick={() => setShowDeleteConfirm(false)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
};

export default PostCard;
