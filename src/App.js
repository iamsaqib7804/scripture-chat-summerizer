import React, { useState, useEffect, useRef } from "react";
import ChatWindow from "./components/ChatWindow";
import Sidebar from "./components/Sidebar";
import Book from "./components/Book";
import Login from "./components/Login";
import SavedSessions from "./components/SavedSessions";
import axios from "axios";

function App() {
  const [selectedScripture, setSelectedScripture] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState("home");
  const [showLogin, setShowLogin] = useState(false);
  const [showBook, setShowBook] = useState(false);
  const videoRef = useRef(null);

  // Check for existing token on app load
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      verifyToken(token);
    } else {
      setLoading(false);
    }
  }, []);

  // Handle video loop
  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.addEventListener('ended', () => {
        video.currentTime = 0;
        video.play();
      });
    }
  }, []);

  const verifyToken = async (token) => {
    try {
      const response = await axios.get('http://localhost:5000/api/verify', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsLoggedIn(true);
      setUser(response.data.user);
    } catch (error) {
      console.error("Token verification failed:", error);
      localStorage.removeItem('token');
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (title) => {
    setSelectedScripture(title);
  };

  const handleExitBook = () => {
    setShowBook(false);
  };

  const handleOpenBook = () => {
    if (selectedScripture) {
      setShowBook(true);
    }
  };

  const handleLogin = (userData) => {
    setIsLoggedIn(true);
    setUser(userData);
    setShowLogin(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsLoggedIn(false);
    setUser(null);
    setSelectedScripture(null);
    setCurrentView("home");
  };

  const handleHistoryClick = (historyItem) => {
    if (historyItem.type === "scripture_selection") {
      setSelectedScripture(historyItem.content);
    }
  };

  const navigateTo = (view) => {
    if (view === "saved" && !isLoggedIn) {
      setShowLogin(true);
      return;
    }
    setCurrentView(view);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-blue-300 text-lg font-light">Connecting to divine wisdom...</p>
        </div>
      </div>
    );
  }

  if (showLogin) {
    return <Login onLogin={handleLogin} onClose={() => setShowLogin(false)} />;
  }

  return (
    <div className="flex flex-col h-screen text-white overflow-hidden relative">
      {/* Video Background - Reduced Brightness */}
      <div className="fixed inset-0 w-full h-full z-0">
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          className="w-full h-full object-cover brightness-80"
        >
          <source src="/videos/spiritual-bg.mp4" type="video/mp4" />
          <source src="/videos/spiritual-bg.webm" type="video/webm" />
          {/* Fallback gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900"></div>
        </video>
        {/* Subtle overlay for contrast */}
        <div className="absolute inset-0 bg-black/30"></div>
      </div>

      {/* Header with Navigation */}
      <header className="bg-gray-900/95 border-b border-blue-600/30 py-4 px-6 relative z-10 shadow-xl">
        <div className="flex justify-between items-center">
          <div className="flex items-center">
            <h1 className="text-3xl font-bold text-blue-400 mr-8">
              Scripture Insights
            </h1>
            
            {/* Navigation buttons - Only visible on non-home pages */}
            {currentView !== "home" && (
              <nav className="flex space-x-3">
                <button 
                  className={`px-5 py-2 rounded-lg transition-all duration-300 ${
                    currentView === 'summarizer' 
                      ? 'bg-blue-700 text-white shadow-lg shadow-blue-600/30' 
                      : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
                  }`}
                  onClick={() => navigateTo('summarizer')}
                >
                  Summarizer
                </button>
                <button 
                  className={`px-5 py-2 rounded-lg transition-all duration-300 ${
                    currentView === 'saved' 
                      ? 'bg-blue-700 text-white shadow-lg shadow-blue-600/30' 
                      : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
                  }`}
                  onClick={() => navigateTo('saved')}
                >
                  Saved Sessions
                </button>
                <button 
                  className="px-5 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 transition-all duration-300"
                  onClick={() => navigateTo('home')}
                >
                  Back to Home
                </button>
              </nav>
            )}
          </div>
          
          <div className="flex items-center space-x-4">
            {isLoggedIn ? (
              <>
                <span className="text-blue-300 font-medium bg-gray-800 px-4 py-2 rounded-lg">
                  Welcome, <span className="text-white">{user.username}</span>
                </span>
                <button 
                  onClick={handleLogout} 
                  className="bg-red-700 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-all duration-300"
                >
                  Logout
                </button>
              </>
            ) : (
              <button 
                onClick={() => setShowLogin(true)} 
                className="bg-blue-700 hover:bg-blue-600 text-white px-5 py-2 rounded-lg transition-all duration-300"
              >
                Login
              </button>
            )}
          </div>
        </div>
      </header>
      
      <main className="flex-1 overflow-hidden relative z-10">
        {currentView === "home" && (
          <div className="h-full overflow-y-auto">
            {/* Hero Section */}
            <div className="flex flex-col items-center justify-center min-h-[70vh] px-6 text-center relative">
              <div className="relative z-10 max-w-4xl mx-auto">
                <h2 className="text-5xl md:text-6xl font-bold mb-6 text-blue-300">
                  Discover Wisdom Across Scriptures
                </h2>
                <p className="text-xl text-gray-300 mb-10 leading-relaxed max-w-2xl mx-auto">
                  Explore, summarize, and gain insights from sacred texts with AI-powered analysis. 
                  Connect with divine wisdom through technology.
                </p>
                <div className="flex flex-col sm:flex-row gap-5 justify-center">
                  <button 
                    className="bg-blue-700 hover:bg-blue-600 text-white font-semibold py-4 px-8 rounded-xl transition-all duration-300 shadow-lg shadow-blue-700/30"
                    onClick={() => navigateTo('summarizer')}
                  >
                    Try Summarizer
                  </button>
                  <button 
                    className="bg-gray-800 hover:bg-gray-700 border border-blue-600/30 text-white font-semibold py-4 px-8 rounded-xl transition-all duration-300 shadow-lg"
                    onClick={() => navigateTo('saved')}
                  >
                    {isLoggedIn ? 'View Saved Sessions' : 'Login to Save Sessions'}
                  </button>
                </div>
              </div>
            </div>
            
            {/* Features Section */}
            <div className="py-20 px-6 relative">
              <div className="relative z-10 max-w-6xl mx-auto">
                <h3 className="text-4xl font-bold text-center mb-16 text-blue-300">
                  Divine Features
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="bg-gray-800/90 p-8 rounded-xl border border-blue-600/30 hover:border-blue-600/60 transition-all duration-300 group">
                    <div className="text-5xl mb-6 text-blue-400">📖</div>
                    <h4 className="text-2xl font-semibold mb-4 text-blue-300">Multi-Scripture Support</h4>
                    <p className="text-gray-300 leading-relaxed">Access and explore texts from Quran, Gita, Bible and more sacred scriptures.</p>
                  </div>
                  <div className="bg-gray-800/90 p-8 rounded-xl border border-purple-600/30 hover:border-purple-600/60 transition-all duration-300 group">
                    <div className="text-5xl mb-6 text-purple-400">🤖</div>
                    <h4 className="text-2xl font-semibold mb-4 text-purple-300">AI-Powered Insights</h4>
                    <p className="text-gray-300 leading-relaxed">Get meaningful summaries and interpretations of verses with advanced AI.</p>
                  </div>
                  <div className="bg-gray-800/90 p-8 rounded-xl border border-green-600/30 hover:border-green-600/60 transition-all duration-300 group">
                    <div className="text-5xl mb-6 text-green-400">💾</div>
                    <h4 className="text-2xl font-semibold mb-4 text-green-300">Save Your Sessions</h4>
                    <p className="text-gray-300 leading-relaxed">Keep track of your spiritual explorations and insights.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {currentView === "summarizer" && (
          <div className="h-full flex">
            <div className="w-80 h-full border-r border-blue-600/30 bg-gray-900/95">
              <Sidebar 
                onSelect={handleSelect} 
                user={user} 
                onLogout={handleLogout}
                onHistoryClick={handleHistoryClick}
                onOpenBook={handleOpenBook}
                selectedScripture={selectedScripture}
              />
            </div>
            <div className="flex-1 h-full">
              {showBook ? (
                <Book selectedScripture={selectedScripture} onExit={handleExitBook} />
              ) : (
                <ChatWindow selectedScripture={selectedScripture} user={user} />
              )}
            </div>
          </div>
        )}
        
        {currentView === "saved" && isLoggedIn && (
          <div className="h-full p-6">
            <SavedSessions user={user} />
          </div>
        )}
      </main>

      {/* Subtle floating elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        {[...Array(15)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-blue-500/30 rounded-full animate-float"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${10 + Math.random() * 5}s`
            }}
          ></div>
        ))}
      </div>
    </div>
  );
}

export default App;