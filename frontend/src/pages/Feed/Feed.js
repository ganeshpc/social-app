import React, { useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import PostCard from '../../components/Post/PostCard';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import Alert from '../../components/Common/Alert';
import { usePosts } from '../../hooks/usePosts';
import './Feed.css';

const Feed = () => {
  const { 
    posts, 
    loading, 
    error, 
    pagination, 
    fetchPosts, 
    loadMore,
    clearError 
  } = usePosts();

  useEffect(() => {
    fetchPosts(1, 20);
  }, [fetchPosts]);

  const handleScroll = useCallback(() => {
    if (
      window.innerHeight + document.documentElement.scrollTop
      >= document.documentElement.offsetHeight - 500
    ) {
      loadMore();
    }
  }, [loadMore]);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  return (
    <Layout>
      <div className="feed-container">
        {error && (
          <Alert type="error" message={error} onClose={clearError} />
        )}

        {loading && posts.length === 0 ? (
          <LoadingSpinner size="large" text="Loading posts..." />
        ) : posts.length === 0 ? (
          <div className="empty-feed">
            <div className="empty-icon">👥</div>
            <h2>Welcome to SocialSnap!</h2>
            <p>Follow other users to see their posts in your feed, or share your own photos!</p>
            <div className="empty-feed-actions">
              <Link to="/create" className="btn btn-primary">Create a Post</Link>
            </div>
            <p className="empty-feed-hint">
              💡 Tip: Visit user profiles to send follow requests
            </p>
          </div>
        ) : (
          <>
            <div className="posts-grid">
              {posts.map(post => (
                <PostCard 
                  key={post.id} 
                  post={post}
                />
              ))}
            </div>

            {loading && posts.length > 0 && (
              <div className="loading-more">
                <LoadingSpinner size="medium" text="Loading more..." />
              </div>
            )}

            {!pagination.hasMore && posts.length > 0 && (
              <div className="end-of-feed">
                <p>You've seen all posts! 🎉</p>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
};

export default Feed;
