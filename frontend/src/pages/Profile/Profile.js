import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import Layout from '../../components/Layout/Layout';
import PostCard from '../../components/Post/PostCard';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import Alert from '../../components/Common/Alert';
import FollowButton from '../../components/Follow/FollowButton';
import FollowList from '../../components/Follow/FollowList';
import { useAuth } from '../../context/AuthContext';
import { usersAPI } from '../../services/api';
import { usePosts } from '../../hooks/usePosts';
import { getImageUrl, getInitials, formatDate } from '../../utils/helpers';
import './Profile.css';

const Profile = () => {
  const { username } = useParams();
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [canViewPosts, setCanViewPosts] = useState(false);
  const [showFollowList, setShowFollowList] = useState(null); // 'followers' or 'following'
  
  const { 
    posts, 
    loading: postsLoading, 
    error: postsError, 
    pagination,
    fetchUserPosts, 
    deletePost,
    clearError 
  } = usePosts();

  const isOwnProfile = currentUser?.username === username;

  const loadProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError('');
    
    try {
      const response = await usersAPI.getByUsername(username);
      const userData = response.data.data.user;
      setProfile(userData);
      
      // Use canViewPosts from API response (accounts for public/private setting)
      const canView = userData.canViewPosts !== false;
      setCanViewPosts(canView);
      
      // Only fetch posts if user can view them
      if (canView) {
        fetchUserPosts(userData.id, 1, 20);
      }
    } catch (err) {
      setProfileError(err.message || 'Failed to load profile');
    } finally {
      setProfileLoading(false);
    }
  }, [username, fetchUserPosts]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleFollowChange = useCallback(({ isFollowing, isPending }) => {
    setProfile(prev => {
      const wasFollowing = prev.isFollowing;
      const newFollowerCount = isFollowing 
        ? (prev.followerCount || 0) + 1 
        : Math.max(0, (prev.followerCount || 0) - (wasFollowing ? 1 : 0));
      
      // For public accounts, can always view. For private, need to follow.
      const canView = !prev.isPrivate || isFollowing;
      
      return {
        ...prev,
        isFollowing,
        isPending,
        followerCount: newFollowerCount,
        canViewPosts: canView
      };
    });
    
    // Update local state and reload posts if now following
    if (isFollowing && profile) {
      setCanViewPosts(true);
      fetchUserPosts(profile.id, 1, 20);
    } else if (profile?.isPrivate) {
      // Only hide posts if account is private
      setCanViewPosts(false);
    }
  }, [profile, fetchUserPosts]);

  const handleDelete = useCallback(async (postId) => {
    const result = await deletePost(postId);
    if (!result.success) {
      alert(result.error || 'Failed to delete post');
    }
  }, [deletePost]);

  const handleLoadMore = useCallback(() => {
    if (profile && pagination.hasMore && !postsLoading) {
      fetchUserPosts(profile.id, pagination.page + 1, pagination.limit, true);
    }
  }, [profile, pagination, postsLoading, fetchUserPosts]);

  const handleFollowCountChange = useCallback((type, delta) => {
    setProfile(prev => {
      if (!prev) return prev;
      if (type === 'followers') {
        return { ...prev, followerCount: Math.max(0, (prev.followerCount || 0) + delta) };
      } else {
        return { ...prev, followingCount: Math.max(0, (prev.followingCount || 0) + delta) };
      }
    });
  }, []);

  if (profileLoading) {
    return (
      <Layout>
        <LoadingSpinner size="large" text="Loading profile..." />
      </Layout>
    );
  }

  if (profileError) {
    return (
      <Layout>
        <div className="profile-error">
          <Alert type="error" message={profileError} />
          <Link to="/" className="btn btn-secondary">Back to Feed</Link>
        </div>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout>
        <div className="profile-not-found">
          <h2>User not found</h2>
          <p>The user you're looking for doesn't exist.</p>
          <Link to="/" className="btn btn-primary">Back to Feed</Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="profile-container">
        <header className="profile-header">
          <div className="profile-avatar-large">
            {profile.avatar ? (
              <img src={getImageUrl(profile.avatar)} alt={profile.displayName} />
            ) : (
              <span className="avatar-initials-large">{getInitials(profile.displayName)}</span>
            )}
          </div>
          
          <div className="profile-info">
            <div className="profile-name-row">
              <h1>
                {profile.username}
                {profile.isPrivate ? (
                  <span className="privacy-badge private" title="Private Account">🔒</span>
                ) : (
                  <span className="privacy-badge public" title="Public Account">🌐</span>
                )}
              </h1>
              {isOwnProfile ? (
                <Link to="/settings" className="btn btn-secondary btn-small">
                  Edit Profile
                </Link>
              ) : (
                <FollowButton
                  userId={profile.id}
                  initialIsFollowing={profile.isFollowing}
                  initialIsPending={profile.isPending}
                  onFollowChange={handleFollowChange}
                />
              )}
            </div>
            
            <div className="profile-stats">
              <div className="stat">
                <span className="stat-value">{profile.postCount || 0}</span>
                <span className="stat-label">posts</span>
              </div>
              <button 
                className="stat stat-clickable"
                onClick={() => setShowFollowList('followers')}
              >
                <span className="stat-value">{profile.followerCount || 0}</span>
                <span className="stat-label">followers</span>
              </button>
              <button 
                className="stat stat-clickable"
                onClick={() => setShowFollowList('following')}
              >
                <span className="stat-value">{profile.followingCount || 0}</span>
                <span className="stat-label">following</span>
              </button>
            </div>
            
            <div className="profile-bio">
              <h2 className="display-name">{profile.displayName}</h2>
              {profile.bio && <p className="bio-text">{profile.bio}</p>}
              <p className="joined-date">Joined {formatDate(profile.createdAt)}</p>
              {profile.isFollowedBy && !isOwnProfile && (
                <span className="follows-you-badge">Follows you</span>
              )}
            </div>
          </div>
        </header>

        <div className="profile-divider"></div>

        <section className="profile-posts">
          <h3 className="section-title">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7"></rect>
              <rect x="14" y="3" width="7" height="7"></rect>
              <rect x="14" y="14" width="7" height="7"></rect>
              <rect x="3" y="14" width="7" height="7"></rect>
            </svg>
            Posts
          </h3>

          {postsError && (
            <Alert type="error" message={postsError} onClose={clearError} />
          )}

          {!canViewPosts && !isOwnProfile && profile.isPrivate ? (
            <div className="no-posts private-profile">
              <div className="no-posts-icon">🔒</div>
              <h4>This Account is Private</h4>
              <p>Follow this account to see their photos</p>
              {profile.isPending && (
                <p className="pending-text">Follow request pending...</p>
              )}
            </div>
          ) : postsLoading && posts.length === 0 ? (
            <LoadingSpinner size="medium" text="Loading posts..." />
          ) : posts.length === 0 ? (
            <div className="no-posts">
              <div className="no-posts-icon">📷</div>
              <h4>No Posts Yet</h4>
              {isOwnProfile ? (
                <>
                  <p>Share your first photo!</p>
                  <Link to="/create" className="btn btn-primary">Create Post</Link>
                </>
              ) : (
                <p>This user hasn't shared any photos yet.</p>
              )}
            </div>
          ) : (
            <>
              <div className="profile-posts-list">
                {posts.map(post => (
                  <PostCard 
                    key={post.id} 
                    post={post} 
                    onDelete={isOwnProfile ? handleDelete : null}
                  />
                ))}
              </div>

              {postsLoading && posts.length > 0 && (
                <LoadingSpinner size="medium" text="Loading more..." />
              )}

              {pagination.hasMore && !postsLoading && (
                <div className="load-more-container">
                  <button className="btn btn-secondary" onClick={handleLoadMore}>
                    Load More Posts
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {showFollowList && (
          <FollowList
            userId={profile.id}
            type={showFollowList}
            onClose={() => setShowFollowList(null)}
            onCountChange={handleFollowCountChange}
          />
        )}
      </div>
    </Layout>
  );
};

export default Profile;
