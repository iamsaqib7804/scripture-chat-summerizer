import React, { useState, useEffect, useCallback } from 'react';
import { Folder, FileText, Calendar, Clock, Search, Trash2, X, AlertCircle, Brain, Zap } from 'lucide-react';

export default function SavedSessions({ user }) {
  const [sessions, setSessions] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSession, setSelectedSession] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // Load saved sessions from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(`savedSessions_${user.id}`);

    if (saved) {
      try {
        const parsedSessions = JSON.parse(saved);
        setSessions(parsedSessions);
      } catch (error) {
        console.error('Error parsing saved sessions:', error);
        setSessions([]);
      }
    }
  }, [user.id]);

  // Filter sessions based on search query
  const filteredSessions = useCallback(() => {
    if (!searchQuery) return sessions;
    
    return sessions.filter(session => 
      session.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      session.scripture.toLowerCase().includes(searchQuery.toLowerCase()) ||
      session.content.some(msg => 
        msg.text.toLowerCase().includes(searchQuery.toLowerCase())
      ) ||
      (session.apiResponses && (
        session.apiResponses.gemini?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        session.apiResponses.perplexity?.toLowerCase().includes(searchQuery.toLowerCase())
      ))
    );
  }, [sessions, searchQuery]);

  const handleDeleteSession = (id, e) => {
    e.stopPropagation();
    const updatedSessions = sessions.filter(session => session.id !== id);
    setSessions(updatedSessions);
    
    try {
      localStorage.setItem(`savedSessions_${user.id}`, JSON.stringify(updatedSessions));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
    
    if (selectedSession && selectedSession.id === id) {
      setSelectedSession(null);
    }
    setDeleteConfirm(null);
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Add confirmation dialog for delete
  const confirmDelete = (session, e) => {
    e.stopPropagation();
    setDeleteConfirm(session.id);
    
    // Auto-cancel confirmation after 5 seconds
    setTimeout(() => {
      setDeleteConfirm(null);
    }, 5000);
  };

  // Function to render API responses in two columns
  const renderApiResponses = (session) => {
    if (!session.apiResponses || (!session.apiResponses.gemini && !session.apiResponses.perplexity)) {
      return null;
    }

    return (
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Gemini Response */}
        {session.apiResponses.gemini && (
          <div className="bg-gray-800/50 border border-blue-500/30 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3 text-blue-400">
              <Brain size={18} />
              <h4 className="font-semibold text-sm">Gemini Analysis</h4>
            </div>
            <div className="text-gray-200 text-sm space-y-2 max-h-40 overflow-y-auto">
              {session.apiResponses.gemini.split('\n').map((line, idx) => (
                <p key={idx} className={line.trim() ? '' : 'h-4'}>{line.trim() || ''}</p>
              ))}
            </div>
          </div>
        )}

        {/* Perplexity Response */}
        {session.apiResponses.perplexity && (
          <div className="bg-gray-800/50 border border-purple-500/30 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3 text-purple-400">
              <Zap size={18} />
              <h4 className="font-semibold text-sm">Perplexity Analysis</h4>
            </div>
            <div className="text-gray-200 text-sm space-y-2 max-h-40 overflow-y-auto">
              {session.apiResponses.perplexity.split('\n').map((line, idx) => (
                <p key={idx} className={line.trim() ? '' : 'h-4'}>{line.trim() || ''}</p>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (selectedSession) {
    return (
      <div className="h-full p-6 bg-gray-900/95 backdrop-blur-sm rounded-xl border border-gray-700 overflow-y-auto">
        <div className="mb-6">
          <button 
            onClick={() => setSelectedSession(null)} 
            className="flex items-center gap-2 text-blue-400 hover:text-blue-300 mb-4 transition-colors"
          >
            <X size={20} /> Back to Sessions
          </button>
          <h2 className="text-2xl font-bold text-blue-400 mb-2">{selectedSession.title}</h2>
          <div className="flex flex-wrap items-center gap-4 text-gray-400 mb-4">
            <span className="bg-blue-600/30 text-blue-300 px-3 py-1 rounded-full text-sm">
              {selectedSession.scripture}
            </span>
            <span className="flex items-center gap-1">
              <Calendar size={16} />
              {formatDate(selectedSession.timestamp)}
            </span>
            <span className="flex items-center gap-1">
              <Clock size={16} />
              {formatTime(selectedSession.timestamp)}
            </span>
            {selectedSession.language && (
              <span className="bg-green-600/30 text-green-300 px-3 py-1 rounded-full text-sm">
                {selectedSession.language}
              </span>
            )}
          </div>
        </div>
        
        {/* Chat Conversation */}
        <div className="space-y-4 mb-6">
          <h3 className="text-lg font-semibold text-gray-300 mb-3">Conversation</h3>
          {selectedSession.content.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.isUser ? 'justify-end' : 'justify-start'}`}
>
              <div className={`max-w-3/4 px-4 py-2 rounded-xl text-sm break-words shadow-md ${
                msg.isUser
                  ? "bg-blue-600 text-white rounded-br-none border border-blue-500/30"
                  : msg.isSystem
                  ? "bg-gray-700 text-gray-300 rounded-lg border border-gray-600/50 italic"
                  : "bg-gray-800 text-gray-200 rounded-bl-none border border-gray-700/50"
              }`}>
                {msg.text.split('\n').map((line, i) => (
                  <p key={i} className="mb-1">{line}</p>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* API Responses */}
        {selectedSession.apiResponses && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-300 mb-4">AI Analysis Results</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Gemini Column */}
              {selectedSession.apiResponses.gemini && (
                <div className="bg-gray-800/50 border border-blue-500/30 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-4 text-blue-400">
                    <Brain size={20} />
                    <h4 className="font-semibold text-lg">Gemini Analysis</h4>
                  </div>
                  <div className="text-gray-200 text-sm space-y-3">
                    {selectedSession.apiResponses.gemini.split('\n').map((line, idx) => (
                      <p key={idx} className={line.trim() ? '' : 'h-4'}>{line.trim() || ''}</p>
                    ))}
                  </div>
                </div>
              )}

              {/* Perplexity Column */}
              {selectedSession.apiResponses.perplexity && (
                <div className="bg-gray-800/50 border border-purple-500/30 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-4 text-purple-400">
                    <Zap size={20} />
                    <h4 className="font-semibold text-lg">Perplexity Analysis</h4>
                  </div>
                  <div className="text-gray-200 text-sm space-y-3">
                    {selectedSession.apiResponses.perplexity.split('\n').map((line, idx) => (
                      <p key={idx} className={line.trim() ? '' : 'h-4'}>{line.trim() || ''}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="h-full p-6 bg-gray-900/95 backdrop-blur-sm rounded-xl border border-gray-700 overflow-y-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-blue-400 mb-4">Your Saved Sessions</h2>
        <div className="flex items-center bg-gray-800 px-3 py-2 rounded-lg border border-gray-700">
          <Search size={18} className="text-gray-400 mr-2" />
          <input
            type="text"
            placeholder="Search saved sessions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent outline-none text-white placeholder-gray-400"
          />
        </div>
      </div>

      {filteredSessions().length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSessions().map(session => (
            <div 
              key={session.id} 
              className="bg-gray-800/80 p-4 rounded-lg border border-gray-700 hover:border-blue-500 cursor-pointer transition-colors group relative"
              onClick={() => setSelectedSession(session)}
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center max-w-[80%]">
                  <FileText size={18} className="text-blue-400 mr-2 flex-shrink-0" />
                  <h3 className="font-semibold text-white truncate">{session.title}</h3>
                </div>
                
                {deleteConfirm === session.id ? (
                  <div className="flex items-center gap-2 bg-gray-900 p-1 rounded border border-gray-600">
                    <span className="text-xs text-white">Delete?</span>
                    <button 
                      onClick={(e) => handleDeleteSession(session.id, e)}
                      className="text-red-400 hover:text-red-300 transition-colors"
                      title="Confirm delete"
                    >
                      <AlertCircle size={14} />
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteConfirm(null);
                      }}
                      className="text-gray-400 hover:text-white transition-colors"
                      title="Cancel"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={(e) => confirmDelete(session, e)}
                    className="text-gray-400 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                    title="Delete session"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
              
              <p className="text-gray-300 text-sm mb-3 line-clamp-2">
                {session.content[0]?.text.slice(0, 100)}...
              </p>
              
              {/* API Response Preview */}
              {renderApiResponses(session)}
              
              <div className="flex justify-between items-center mt-3">
                <div className="flex items-center gap-2">
                  <span className="bg-blue-600/30 text-blue-300 px-2 py-1 rounded-full text-xs">
                    {session.scripture}
                  </span>
                  {session.language && (
                    <span className="bg-green-600/30 text-green-300 px-2 py-1 rounded-full text-xs">
                      {session.language}
                    </span>
                  )}
                </div>
                <div className="text-xs text-gray-400">
                  {formatDate(session.timestamp)}
                </div>
              </div>

              {/* API Status Indicators */}
              <div className="flex gap-2 mt-2">
                {session.apiResponses?.gemini && (
                  <div className="flex items-center gap-1 text-xs text-blue-400">
                    <Brain size={12} />
                    <span>Gemini</span>
                  </div>
                )}
                {session.apiResponses?.perplexity && (
                  <div className="flex items-center gap-1 text-xs text-purple-400">
                    <Zap size={12} />
                    <span>Perplexity</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : sessions.length > 0 ? (
        <div className="flex flex-col items-center justify-center h-3/4 text-gray-400">
          <Search size={48} className="mb-4 opacity-50" />
          <h3 className="text-lg mb-2 text-gray-300">No matching sessions</h3>
          <p className="text-center">Try a different search term</p>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-3/4 text-gray-400">
          <Folder size={48} className="mb-4 opacity-50" />
          <h3 className="text-lg mb-2 text-gray-300">No saved sessions yet</h3>
          <p className="text-center">Your saved chats and AI analyses will appear here</p>
        </div>
      )}
    </div>
  );
}