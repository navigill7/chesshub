import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, UserPlus, Users, Trophy, Clock, Loader2 } from 'lucide-react';

function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [activeTab, setActiveTab] = useState('players');
  const [results, setResults] = useState({
    players: [],
    games: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const query = searchParams.get('q');
    if (query) {
      setSearchQuery(query);
      handleSearch(query);
    }
  }, [searchParams]);

  const handleSearch = async (query) => {
    if (query.trim().length < 2) {
      setResults({ players: [], games: [] });
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      
      // Search for players
      const playersResponse = await fetch(
        `https://api.chesshub.sbs/api/auth/users/search/?q=${encodeURIComponent(query)}`,
        {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
            'Content-Type': 'application/json'
          }
        }
      );

      let players = [];
      if (playersResponse.ok) {
        const playersData = await playersResponse.json();
        players = playersData.results || playersData.users || playersData || [];
      }

      // Search for games (optional - if you have this endpoint)
      let games = [];
      try {
        const gamesResponse = await fetch(
          `https://api.chesshub.sbs/api/game/games/?search=${encodeURIComponent(query)}`,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );
        
        if (gamesResponse.ok) {
          const gamesData = await gamesResponse.json();
          games = gamesData.results || gamesData.games || [];
        }
      } catch (err) {
        console.log('Games search not available');
      }

      setResults({
        players: Array.isArray(players) ? players : [],
        games: Array.isArray(games) ? games : [],
      });
    } catch (err) {
      console.error('Search error:', err);
      setError('Failed to search. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setSearchParams({ q: searchQuery });
      handleSearch(searchQuery);
    }
  };

  const sendFriendRequest = async (username) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('https://api.chesshub.sbs/api/auth/friends/request/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send friend request');
      }

      setResults(prev => ({
        ...prev,
        players: prev.players.map(user =>
          user.username === username
            ? { ...user, friendship_status: 'request_sent' }
            : user
        )
      }));

      alert('Friend request sent!');
    } catch (err) {
      console.error('Friend request error:', err);
      alert(err.message || 'Failed to send friend request');
    }
  };

  return (
    <div className="container mx-auto max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-white mb-2">Search</h1>
        <p className="text-white/60">Find players, games, and tournaments</p>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for players, games..."
            className="w-full bg-white/10 border border-white/20 rounded-lg pl-12 pr-4 py-4 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500 text-lg"
          />
          {loading && (
            <Loader2 className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-400 animate-spin" />
          )}
        </div>
      </form>

      {/* Tabs */}
      <div className="flex space-x-2 mb-6">
        <button
          onClick={() => setActiveTab('players')}
          className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
            activeTab === 'players'
              ? 'bg-purple-600 text-white'
              : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Users className="w-5 h-5" />
          <span>Players ({results.players.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('games')}
          className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
            activeTab === 'games'
              ? 'bg-purple-600 text-white'
              : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Trophy className="w-5 h-5" />
          <span>Games ({results.games.length})</span>
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/50 text-red-200 rounded-lg p-4 mb-6">
          {error}
        </div>
      )}

      {/* Results */}
      <div className="bg-white/5 backdrop-blur-lg rounded-xl border border-white/10 p-6">
        {!searchQuery.trim() ? (
          <div className="text-center py-12 text-white/60">
            <Search className="w-16 h-16 mx-auto mb-4 opacity-40" />
            <p className="text-lg">Enter a search term to get started</p>
            <p className="text-sm mt-2 text-white/40">Try searching for player names, usernames, or game IDs</p>
          </div>
        ) : loading ? (
          <div className="text-center py-12 text-white/60">
            <Loader2 className="w-12 h-12 mx-auto mb-4 animate-spin" />
            <p className="text-lg">Searching...</p>
          </div>
        ) : activeTab === 'players' ? (
          results.players.length === 0 ? (
            <div className="text-center py-12 text-white/60">
              <Users className="w-16 h-16 mx-auto mb-4 opacity-40" />
              <p className="text-lg">No players found</p>
              <p className="text-sm mt-2 text-white/40">Try a different search term</p>
            </div>
          ) : (
            <div className="space-y-3">
              {results.players.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <div 
                    className="flex items-center space-x-4 cursor-pointer flex-1"
                    onClick={() => navigate(`/profile/${user.username}`)}
                  >
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xl font-bold">
                      {user.username[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-white font-bold text-lg">{user.username}</p>
                      <div className="flex items-center space-x-3 text-sm text-white/60">
                        <span className="flex items-center">
                          <Trophy className="w-3 h-3 mr-1" />
                          {user.rating || 800}
                        </span>
                        {user.games_played > 0 && (
                          <>
                            <span>•</span>
                            <span>{user.games_played} games</span>
                          </>
                        )}
                        {user.is_online && (
                          <>
                            <span>•</span>
                            <span className="text-green-400">● Online</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {user.friendship_status === 'friend' ? (
                    <button
                      onClick={() => navigate(`/profile/${user.username}`)}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                    >
                      View Profile
                    </button>
                  ) : user.friendship_status === 'request_sent' ? (
                    <div className="px-4 py-2 bg-white/10 text-white/60 rounded-lg">
                      Pending
                    </div>
                  ) : (
                    <button
                      onClick={() => sendFriendRequest(user.username)}
                      className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Add Friend</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )
        ) : (
          results.games.length === 0 ? (
            <div className="text-center py-12 text-white/60">
              <Trophy className="w-16 h-16 mx-auto mb-4 opacity-40" />
              <p className="text-lg">No games found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {results.games.map((game) => (
                <div
                  key={game.id}
                  onClick={() => navigate(`/game/${game.id}`)}
                  className="p-4 bg-white/5 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-white font-semibold">
                        {game.white_player} vs {game.black_player}
                      </p>
                      <div className="flex items-center space-x-2 text-sm text-white/60 mt-1">
                        <Clock className="w-3 h-3" />
                        <span>{game.time_control}</span>
                        <span>•</span>
                        <span>{game.status}</span>
                      </div>
                    </div>
                    {game.result && (
                      <span className="text-white font-bold">{game.result}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}

export default SearchPage;