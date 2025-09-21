import React, { useState, useMemo, useEffect } from "react";
import { Search, Book, LogOut, User, X, History, Clock, Trash2, FileText } from "lucide-react";

export default function Sidebar({ onSelect, user, onLogout, onHistoryClick, onOpenBook, selectedScripture }) {
  const scriptures = ["Quran", "Gita", "Bible"];
  const [searchQuery, setSearchQuery] = useState("");
  
  const [history, setHistory] = useState(() => {
    try {
      const savedHistory = localStorage.getItem('scriptureHistory');
      return savedHistory ? JSON.parse(savedHistory) : [];
    } catch (error) {
      console.error("Error loading history from localStorage:", error);
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('scriptureHistory', JSON.stringify(history));
    } catch (error) {
      console.error("Error saving history to localStorage:", error);
    }
  }, [history]);

  const filteredScriptures = useMemo(() => {
    if (!searchQuery.trim()) return scriptures;
    return scriptures.filter(scripture =>
      scripture.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery, scriptures]);

  const handleScriptureClick = (title) => {
    if (onSelect && typeof onSelect === "function") {
      onSelect(title);
      setSearchQuery("");
      
      const newHistoryItem = {
        id: Date.now(),
        type: "scripture_selection",
        content: title,
        timestamp: new Date().toLocaleTimeString(),
        date: new Date().toLocaleDateString()
      };
      
      setHistory(prev => {
        const filtered = prev.filter(item => item.content !== title);
        return [newHistoryItem, ...filtered].slice(0, 10);
      });
    }
  };

  const handleHistoryItemClick = (historyItem) => {
    if (onHistoryClick && typeof onHistoryClick === "function") {
      onHistoryClick(historyItem);
      
      setHistory(prev => prev.map(item =>
        item.id === historyItem.id
          ? { 
              ...item, 
              timestamp: new Date().toLocaleTimeString(),
              date: new Date().toLocaleDateString()
            }
          : item
      ));
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('scriptureHistory');
  };

  const removeHistoryItem = (id, e) => {
    e.stopPropagation();
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  return (
    <div className="w-full h-full flex flex-col bg-gray-900/95 p-4 text-gray-300 border-r border-gray-700">
      {/* User Info */}
      <div className="flex items-center gap-3 mb-6 p-3 bg-gray-800 rounded-lg border border-gray-700">
        <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
          <User className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1">
          <p className="font-medium text-white">{user?.username}</p>
          <p className="text-xs text-gray-400">{user?.email || "Welcome back!"}</p>
        </div>
        <button
          onClick={onLogout}
          className="p-2 text-gray-400 hover:text-red-400 transition-colors"
          title="Logout"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {/* Selected Scripture Section */}
      {selectedScripture && (
        <div className="mb-6 p-3 bg-gray-800 rounded-lg border border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-medium text-white">Selected Scripture</h3>
            <span className="text-xs bg-blue-600/30 text-blue-300 px-2 py-1 rounded-full">
              {selectedScripture}
            </span>
          </div>
          <button
            onClick={onOpenBook}
            className="w-full flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-600 text-white py-2 rounded-md transition-colors"
          >
            <FileText className="w-4 h-4" />
            Open {selectedScripture}
          </button>
        </div>
      )}

      {/* Search */}
      <div className="flex items-center gap-2 bg-gray-800 px-3 py-2 rounded-lg mb-6 relative border border-gray-700">
        <Search className="w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search scriptures..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="bg-transparent outline-none text-sm w-full pr-8 text-white placeholder-gray-400"
        />
        {searchQuery && (
          <button
            onClick={clearSearch}
            className="absolute right-3 text-gray-400 hover:text-blue-400 transition-colors"
            title="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Scriptures List */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scroll mb-4">
        {filteredScriptures.length > 0 ? (
          filteredScriptures.map((s, i) => (
            <div
              key={i}
              onClick={() => handleScriptureClick(s)}
              className="flex items-center justify-between bg-gray-800 px-3 py-2 rounded-lg hover:bg-gray-700 cursor-pointer transition-colors group border border-gray-700"
            >
              <span className="group-hover:text-blue-300 transition-colors">{s}</span>
              <Book className="w-4 h-4 text-gray-400 group-hover:text-blue-300 transition-colors" />
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-gray-500">
            <Search className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No scriptures found</p>
            <p className="text-xs">Try a different search term</p>
          </div>
        )}
      </div>

      {/* Search results count */}
      {searchQuery && (
        <div className="text-xs text-gray-500 text-center mb-4">
          Found {filteredScriptures.length} scripture{filteredScriptures.length !== 1 ? 's' : ''}
        </div>
      )}

      {/* History Section */}
      <div className="bg-gray-800 rounded-lg p-4 mt-auto border border-gray-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-blue-400" />
            <h3 className="font-semibold text-white">Recent Activity</h3>
          </div>
          {history.length > 0 && (
            <button
              onClick={clearHistory}
              className="text-gray-400 hover:text-red-400 transition-colors text-xs"
              title="Clear all history"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>

        {history.length > 0 ? (
          <div className="space-y-2 max-h-40 overflow-y-auto pr-1 custom-scroll">
            {history.map((item) => (
              <div
                key={item.id}
                onClick={() => handleHistoryItemClick(item)}
                className="flex items-center justify-between p-2 bg-gray-700 rounded-md group hover:bg-gray-600 cursor-pointer transition-colors border border-gray-600"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {item.type === "scripture_selection" ? `Selected: ${item.content}` : item.content}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-blue-400 bg-blue-400/10 px-2 py-1 rounded-full">
                      {item.type === "scripture_selection" ? "Selection" : "Activity"}
                    </span>
                    <div className="flex items-center gap-1 text-xs text-gray-400">
                      <Clock className="w-3 h-3" />
                      {item.timestamp}
                    </div>
                  </div>
                </div>
                <button
                  onClick={(e) => removeHistoryItem(item.id, e)}
                  className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-400 transition-all ml-2"
                  title="Remove from history"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-4 text-gray-500">
            <History className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No activity yet</p>
            <p className="text-xs">Your selections will appear here</p>
          </div>
        )}
      </div>
    </div>
  );
}