import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Search, User, LogOut, Settings, X, Check, Swords, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

function Navbar() {
  const [searchQuery, setSearchQuery] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const notificationRef = useRef(null);
  const userMenuRef = useRef(null);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 10000);
      return () => clearInterval(interval);
    }
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const [friendRequests, challenges] = await Promise.all([
        api.get('/auth/friends/requests/'),
        api.get('/game/challenges/pending/')
      ]);

      const allNotifications = [
        ...(friendRequests.received || []).map(req => ({
          id: `friend_${req.id}`,
          type: 'friend_request',
          data: req,
          message: `${req.user.username} sent you a friend request`,
          timestamp: new Date(req.created_at)
        })),
        ...(challenges.received || []).map(ch => ({
          id: `challenge_${ch.id}`,
          type: 'game_challenge',
          data: ch,
          message: `${ch.challenger.username} challenged you to a ${ch.time_control} game`,
          timestamp: new Date(ch.created_at)
        }))
      ];

      allNotifications.sort((a, b) => b.timestamp - a.timestamp);
      setNotifications(allNotifications);
      setUnreadCount(allNotifications.length);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchQuery(''); // Clear search after navigating
    }
  };

  const handleLogout = () => {
    logout();
    setShowUserMenu(false);
  };

  const handleAcceptFriendRequest = async (requestId) => {
    try {
      await api.post('/auth/friends/accept/', { request_id: requestId });
      fetchNotifications();
    } catch (error) {
      console.error('Failed to accept friend request:', error);
    }
  };

  const handleRejectFriendRequest = async (requestId) => {
    try {
      await api.post('/auth/friends/reject/', { request_id: requestId });
      fetchNotifications();
    } catch (error) {
      console.error('Failed to reject friend request:', error);
    }
  };

  const handleAcceptChallenge = async (challengeId) => {
    try {
      const response = await api.post(`/game/challenges/accept/${challengeId}/`);
      setShowNotifications(false);
      navigate(`/game/${response.game_id}`);
    } catch (error) {
      console.error('Failed to accept challenge:', error);
    }
  };

  const handleRejectChallenge = async (challengeId) => {
    try {
      await api.post(`/game/challenges/reject/${challengeId}/`);
      fetchNotifications();
    } catch (error) {
      console.error('Failed to reject challenge:', error);
    }
  };

  const getTimeAgo = (timestamp) => {
    const diff = Date.now() - timestamp.getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <nav className="bg-black/30 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2 text-white hover:text-purple-400">
            <div className="text-2xl font-bold">♔</div>
            <span className="text-xl font-bold">ChessHub</span>
          </Link>

          {/* Nav Links */}
          <div className="hidden md:flex items-center space-x-6">
            <Link to="/" className="text-white/80 hover:text-white">Play</Link>
            <Link to="/lobby" className="text-white/80 hover:text-white">Tournaments</Link>
            <Link to="/spectate" className="text-white/80 hover:text-white">Watch</Link>
            <Link to="/friends" className="text-white/80 hover:text-white">Friends</Link>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="hidden md:block flex-1 max-w-md mx-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/40 w-4 h-4" />
              <input
                type="text"
                placeholder="Search players..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg pl-10 pr-4 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
          </form>

          {/* Right Side */}
          <div className="flex items-center space-x-4">
            {/* Notifications */}
            <div className="relative" ref={notificationRef}>
              <button onClick={() => setShowNotifications(!showNotifications)} className="p-2 text-white/80">
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 bg-red-500 text-xs w-5 h-5 rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-96 bg-slate-800 rounded-xl border border-white/10">
                  <div className="p-4 border-b border-white/10 flex justify-between">
                    <h3 className="text-white font-semibold">Notifications</h3>
                    <X onClick={() => setShowNotifications(false)} className="w-5 h-5 text-white/60 cursor-pointer" />
                  </div>

                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-white/60">No notifications</div>
                    ) : (
                      notifications.map(n => (
                        <div key={n.id} className="p-4 border-b border-white/10">
                          <p className="text-white text-sm">{n.message}</p>
                          <p className="text-xs text-white/40">{getTimeAgo(n.timestamp)}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Menu */}
            <div className="relative" ref={userMenuRef}>
              <button onClick={() => setShowUserMenu(!showUserMenu)} className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold">
                  {user?.username?.[0]?.toUpperCase() || 'G'}
                </div>
                <span className="hidden md:block text-white">{user?.username}</span>
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-slate-800 rounded-lg border border-white/10">
                  <Link to={`/profile/${user.username}`} className="block px-4 py-3 text-white hover:bg-white/10">
                    Profile
                  </Link>
                  <Link to="/settings" className="block px-4 py-3 text-white hover:bg-white/10">
                    Settings
                  </Link>
                  <button onClick={handleLogout} className="w-full px-4 py-3 text-red-400 hover:bg-white/10">
                    Logout
                  </button>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;