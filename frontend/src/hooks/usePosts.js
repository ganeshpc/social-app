import { useState, useCallback } from 'react';
import { postsAPI } from '../services/api';

export const usePosts = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
    hasMore: false
  });

  const fetchPosts = useCallback(async (page = 1, limit = 20, append = false) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await postsAPI.getAll(page, limit);
      const { data, pagination: paginationData } = response.data;
      
      if (append) {
        setPosts(prev => [...prev, ...data]);
      } else {
        setPosts(data);
      }
      setPagination(paginationData);
    } catch (err) {
      setError(err.message || 'Failed to fetch posts');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchUserPosts = useCallback(async (userId, page = 1, limit = 20, append = false) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await postsAPI.getByUserId(userId, page, limit);
      const { data, pagination: paginationData } = response.data;
      
      if (append) {
        setPosts(prev => [...prev, ...data]);
      } else {
        setPosts(data);
      }
      setPagination(paginationData);
    } catch (err) {
      setError(err.message || 'Failed to fetch user posts');
    } finally {
      setLoading(false);
    }
  }, []);

  const createPost = useCallback(async (formData) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await postsAPI.create(formData);
      const newPost = response.data.data.post;
      setPosts(prev => [newPost, ...prev]);
      return { success: true, post: newPost };
    } catch (err) {
      const message = err.message || 'Failed to create post';
      setError(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  }, []);

  const deletePost = useCallback(async (postId) => {
    try {
      await postsAPI.delete(postId);
      setPosts(prev => prev.filter(post => post.id !== postId));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const loadMore = useCallback(() => {
    if (pagination.hasMore && !loading) {
      fetchPosts(pagination.page + 1, pagination.limit, true);
    }
  }, [fetchPosts, loading, pagination]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    posts,
    loading,
    error,
    pagination,
    fetchPosts,
    fetchUserPosts,
    createPost,
    deletePost,
    loadMore,
    clearError
  };
};

export default usePosts;
