import axios from 'axios';

// Create axios instance with default config
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 15000, // 15 second timeout
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Log error for debugging
    console.error('API Error:', error);
    
    if (error.response) {
      // Server responded with error status
      if (error.response.status === 401) {
        // Token expired or invalid - clear storage and redirect to login
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        
        // Only redirect if not already on auth pages
        if (!window.location.pathname.includes('/login') && 
            !window.location.pathname.includes('/register')) {
          window.location.href = '/login';
        }
      }
      return Promise.reject(error.response.data);
    } else if (error.code === 'ECONNABORTED') {
      // Request timeout
      return Promise.reject({ message: 'Request timed out. Please try again.' });
    } else if (error.request) {
      // Request made but no response - likely server not running
      console.error('No response received. Is the backend server running on port 5000?');
      return Promise.reject({ 
        message: 'Cannot connect to server. Please ensure the backend is running on port 5000.' 
      });
    }
    return Promise.reject({ message: error.message || 'An unexpected error occurred.' });
  }
);

// Auth API calls
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/me', data),
  updatePrivacy: (isPrivate) => api.put('/auth/privacy', { isPrivate }),
  uploadAvatar: (formData) => api.post('/auth/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  removeAvatar: () => api.delete('/auth/avatar')
};

// Posts API calls
export const postsAPI = {
  getAll: (page = 1, limit = 20) => api.get(`/posts?page=${page}&limit=${limit}`),
  getById: (id) => api.get(`/posts/${id}`),
  getByUserId: (userId, page = 1, limit = 20) => 
    api.get(`/posts/user/${userId}?page=${page}&limit=${limit}`),
  create: (formData) => api.post('/posts', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  update: (id, data) => api.put(`/posts/${id}`, data),
  delete: (id) => api.delete(`/posts/${id}`),
  // Like endpoints
  like: (postId) => api.post(`/posts/${postId}/like`),
  unlike: (postId) => api.delete(`/posts/${postId}/like`),
  getLikes: (postId, page = 1, limit = 20) => 
    api.get(`/posts/${postId}/likes?page=${page}&limit=${limit}`),
  // Comment endpoints
  getComments: (postId, page = 1, limit = 20) => 
    api.get(`/posts/${postId}/comments?page=${page}&limit=${limit}`),
  createComment: (postId, content) => api.post(`/posts/${postId}/comments`, { content }),
  deleteComment: (commentId) => api.delete(`/comments/${commentId}`)
};

// Users API calls
export const usersAPI = {
  getAll: () => api.get('/users'),
  getByUsername: (username) => api.get(`/users/${username}`),
  getById: (id) => api.get(`/users/id/${id}`),
  search: (query, limit = 20) => api.get(`/users/search?q=${encodeURIComponent(query)}&limit=${limit}`)
};

// Follow API calls
export const followsAPI = {
  // Send follow request
  sendRequest: (userId) => api.post(`/follows/${userId}`),
  // Accept follow request
  acceptRequest: (userId) => api.put(`/follows/${userId}/accept`),
  // Reject follow request
  rejectRequest: (userId) => api.put(`/follows/${userId}/reject`),
  // Unfollow user
  unfollow: (userId) => api.delete(`/follows/${userId}`),
  // Remove follower
  removeFollower: (userId) => api.delete(`/follows/${userId}/remove`),
  // Get pending requests
  getPendingRequests: () => api.get('/follows/requests'),
  // Get followers
  getFollowers: (userId, page = 1, limit = 20) => 
    api.get(`/follows/${userId}/followers?page=${page}&limit=${limit}`),
  // Get following
  getFollowing: (userId, page = 1, limit = 20) => 
    api.get(`/follows/${userId}/following?page=${page}&limit=${limit}`),
  // Get follow status
  getStatus: (userId) => api.get(`/follows/${userId}/status`),
  // Get counts
  getCounts: () => api.get('/follows/counts')
};

export default api;
