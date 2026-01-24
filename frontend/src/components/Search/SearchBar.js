import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { usersAPI } from '../../services/api';
import { followsAPI } from '../../services/api';
import { getImageUrl, getInitials } from '../../utils/helpers';
import './SearchBar.css';

const SearchBar = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [followingStates, setFollowingStates] = useState({});
  const searchRef = useRef(null);
  const debounceRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced search
  const handleSearch = useCallback(async (searchQuery) => {
    if (!searchQuery.trim()) {
      setResults([]);
      setShowResults(false);
      return;
    }

    setLoading(true);
    try {
      const response = await usersAPI.search(searchQuery, 10);
      const users = response.data.data.users;
      setResults(users);
      
      // Initialize following states
      const states = {};
      users.forEach(user => {
        states[user.id] = {
          isFollowing: user.isFollowing,
          isPending: user.isPending,
          loading: false
        };
      });
      setFollowingStates(states);
      setShowResults(true);
    } catch (error) {
      console.error('Search failed:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInputChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    
    // Debounce search
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    
    debounceRef.current = setTimeout(() => {
      handleSearch(value);
    }, 300);
  };

  const handleFollow = async (userId, e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const currentState = followingStates[userId];
    if (currentState?.loading) return;

    setFollowingStates(prev => ({
      ...prev,
      [userId]: { ...prev[userId], loading: true }
    }));

    try {
      if (currentState?.isFollowing || currentState?.isPending) {
        // Unfollow or cancel request
        await followsAPI.unfollow(userId);
        setFollowingStates(prev => ({
          ...prev,
          [userId]: { isFollowing: false, isPending: false, loading: false }
        }));
      } else {
        // Send follow request
        await followsAPI.sendRequest(userId);
        setFollowingStates(prev => ({
          ...prev,
          [userId]: { isFollowing: false, isPending: true, loading: false }
        }));
      }
    } catch (error) {
      console.error('Follow action failed:', error);
      setFollowingStates(prev => ({
        ...prev,
        [userId]: { ...prev[userId], loading: false }
      }));
    }
  };

  const getFollowButtonText = (userId) => {
    const state = followingStates[userId];
    if (state?.loading) return '...';
    if (state?.isFollowing) return 'Following';
    if (state?.isPending) return 'Requested';
    return 'Follow';
  };

  const getFollowButtonClass = (userId) => {
    const state = followingStates[userId];
    if (state?.isFollowing) return 'following';
    if (state?.isPending) return 'pending';
    return '';
  };

  return (
    <div className="search-container" ref={searchRef}>
      <div className="search-input-wrapper">
        <svg className="search-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input
          type="text"
          placeholder="Search users..."
          value={query}
          onChange={handleInputChange}
          onFocus={() => query && results.length > 0 && setShowResults(true)}
          className="search-input"
        />
        {loading && <div className="search-spinner"></div>}
        {query && !loading && (
          <button 
            className="search-clear"
            onClick={() => {
              setQuery('');
              setResults([]);
              setShowResults(false);
            }}
          >
            ×
          </button>
        )}
      </div>

      {showResults && (
        <div className="search-results">
          {results.length === 0 ? (
            <div className="search-no-results">
              {loading ? 'Searching...' : 'No users found'}
            </div>
          ) : (
            results.map(user => (
              <div key={user.id} className="search-result-item">
                <Link 
                  to={`/profile/${user.username}`}
                  className="search-result-link"
                  onClick={() => setShowResults(false)}
                >
                  <div className="search-result-avatar">
                    {user.avatar ? (
                      <img src={getImageUrl(user.avatar)} alt={user.displayName} />
                    ) : (
                      <span>{getInitials(user.displayName)}</span>
                    )}
                  </div>
                  <div className="search-result-info">
                    <span className="search-result-username">
                      {user.username}
                      {user.isPrivate && <span className="privacy-icon" title="Private">🔒</span>}
                    </span>
                    <span className="search-result-name">{user.displayName}</span>
                  </div>
                </Link>
                <button
                  className={`search-follow-btn ${getFollowButtonClass(user.id)}`}
                  onClick={(e) => handleFollow(user.id, e)}
                  disabled={followingStates[user.id]?.loading}
                >
                  {getFollowButtonText(user.id)}
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
