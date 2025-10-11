import React, { useState, useEffect, useRef } from "react";
import ChatBubble from "./ChatBubble";
import axios from "axios";
import { Save, Volume2, VolumeX, Languages, Copy, Brain, Zap } from "lucide-react";
import { Upload, Image } from 'lucide-react';

export default function ChatWindow({ selectedScripture, user }) {
  const [messages, setMessages] = useState([
  { text: `Welcome back ${user?.username || 'friend'}! 👋`, isUser: false },
]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingDots, setLoadingDots] = useState(".");
  const [showTranslationOptions, setShowTranslationOptions] = useState(false);
  const [targetLanguage, setTargetLanguage] = useState("english");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentSpeech, setCurrentSpeech] = useState(null);
  const [copiedMessageId, setCopiedMessageId] = useState(null);
  const messagesEndRef = useRef(null);
  const [tesseractLoaded, setTesseractLoaded] = useState(false);
  const [apiResponses, setApiResponses] = useState({
    gemini: null,
    perplexity: null
  });

  const languages = [
    { code: "english", name: "English", native: "English" },
    { code: "urdu", name: "Urdu", native: "اردو" },
    { code: "hindi", name: "Hindi", native: "हिन्दी" },
    { code: "marathi", name: "Marathi", native: "मराठी" },
    { code: "sanskrit", name: "Sanskrit", native: "संस्कृतम्" },
    { code: "arabic", name: "Arabic", native: "العربية" },
    { code: "bengali", name: "Bengali", native: "বাংলা" },
    { code: "tamil", name: "Tamil", native: "தமிழ்" },
    { code: "telugu", name: "Telugu", native: "తెలుగు" },
    { code: "gujarati", name: "Gujarati", native: "ગુજરાતી" },
    { code: "punjabi", name: "Punjabi", native: "ਪੰਜਾਬੀ" }
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!loading) return;
    const interval = setInterval(() => {
      setLoadingDots((prev) => (prev.length < 3 ? prev + "." : "."));
    }, 500);
    return () => clearInterval(interval);
  }, [loading]);

  // Load Tesseract.js dynamically
  useEffect(() => {
    const loadTesseract = async () => {
      try {
        if (window.Tesseract) {
          setTesseractLoaded(true);
          return;
        }
        const { default: Tesseract } = await import('tesseract.js');
        window.Tesseract = Tesseract;
        setTesseractLoaded(true);
        console.log('Tesseract.js loaded successfully');
      } catch (error) {
        console.error('Failed to load Tesseract:', error);
        setTesseractLoaded(false);
      }
    };
    loadTesseract();
  }, []);

  // Clean up speech synthesis on component unmount
  useEffect(() => {
    return () => {
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSaveSession = () => {
    if (messages.length <= 1) return;
    
    const title = prompt(
  "Name this session:",
  `${selectedScripture || "Scripture"} Discussion - ${new Date().toLocaleDateString()}`
);

    if (!title) return;
    
    const session = {
      id: Date.now(),
      title,
      scripture: selectedScripture || "General",
      content: messages,
      timestamp: Date.now(),
      language: targetLanguage,
      apiResponses: apiResponses
    };
    
    const existingSessions = JSON.parse(
      localStorage.getItem(`savedSessions_${user.id}`) || "[]"

    );
    
    const updatedSessions = [session, ...existingSessions];
    
    localStorage.setItem(
  `savedSessions_${user.id}`,
  JSON.stringify(updatedSessions)
);

    
    alert("Session saved successfully!");
  };

  const handleTextToSpeech = (text) => {
    if ('speechSynthesis' in window) {
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        return;
      }

      const speech = new SpeechSynthesisUtterance(text);
      const voices = speechSynthesis.getVoices();
      const preferredVoice = voices.find(voice => 
        voice.lang.includes(targetLanguage) || 
        voice.lang.includes(targetLanguage.substring(0, 2))
      );
      
      if (preferredVoice) {
        speech.voice = preferredVoice;
      }
      
      speech.rate = 0.8;
      speech.pitch = 1;
      speech.volume = 1;
      
      speech.onstart = () => {
        setIsSpeaking(true);
        setCurrentSpeech(speech);
      };
      
      speech.onend = () => {
        setIsSpeaking(false);
        setCurrentSpeech(null);
      };
      
      speech.onerror = () => {
        setIsSpeaking(false);
        setCurrentSpeech(null);
      };
      
      window.speechSynthesis.speak(speech);
    } else {
      alert("Text-to-speech is not supported in your browser.");
    }
  };

  const stopSpeech = () => {
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setCurrentSpeech(null);
    }
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg = { text: input, isUser: true, id: Date.now() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setApiResponses({ gemini: null, perplexity: null });

    const loadingMsg = { 
  text: `Analyzing with both AI models${loadingDots}`, 
  isUser: false, 
  id: Date.now() + 1 
};

    setMessages((prev) => [...prev, loadingMsg]);

    try {
      const promptText = `Source: ${selectedScripture || "Scripture"}
      
Please follow these steps:
1. First identify which book and verse this is from
2. Provide details about the context and meaning
3. Summarize into 5 insightful lines
4. Translate the summary to ${targetLanguage}
5. Provide the response in ${targetLanguage}

Text to analyze:
${input}`;

      // Call both APIs simultaneously
      const [geminiResponse, perplexityResponse] = await Promise.allSettled([
        axios.post("http://localhost:5000/api/summarize", { text: promptText }),
        axios.post("http://localhost:5000/api/summarize-perplexity", { text: promptText })
      ]);

      setLoading(false);
      
      // Process Gemini response
      let geminiResult = "Error generating summary";
      if (geminiResponse.status === 'fulfilled') {
        geminiResult = geminiResponse.value.data.summary;
      }

      // Process Perplexity response
      let perplexityResult = "Error generating summary";
      if (perplexityResponse.status === 'fulfilled') {
        perplexityResult = perplexityResponse.value.data.summary;
      }

      // Store both responses
      setApiResponses({
        gemini: geminiResult,
        perplexity: perplexityResult
      });

      // Remove loading message and add user message
      setMessages((prev) => [
        ...prev.filter((msg) => !msg.text.startsWith("Analyzing with both AI models")),
        { 
          text: "Here are the insights from both AI models:", 
          isUser: false,
          isSystem: true,
          id: Date.now() + 2
        }
      ]);

    } catch (err) {
      console.error("API Error:", err);
      setLoading(false);
      setMessages((prev) => [
        ...prev.filter((msg) => !msg.text.startsWith("Analyzing with both AI models")),
        { text: "⚠ Error generating summaries.", isUser: false, id: Date.now() },
      ]);
    }
  };

  const handleLanguageChange = (languageCode) => {
    setTargetLanguage(languageCode);
    setShowTranslationOptions(false);
    
    const language = languages.find(lang => lang.code === languageCode);
    if (language) {
      setMessages(prev => [...prev, {
        text: `🌐 Translation set to ${language.name} (${language.native})`,

        isUser: false,
        isSystem: true,
        id: Date.now()
      }]);
    }
  };

  const [showOCRUpload, setShowOCRUpload] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  
  const handleOCRUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    if (file.size > 5 * 1024 * 1024) {
      alert('Please select an image smaller than 5MB');
      return;
    }
    
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file');
      return;
    }
    
    setOcrLoading(true);
    
    try {
      if (!tesseractLoaded && !window.Tesseract) {
        try {
          const { default: Tesseract } = await import('tesseract.js');
          window.Tesseract = Tesseract;
          setTesseractLoaded(true);
        } catch (error) {
          console.error('Failed to load Tesseract:', error);
          alert('OCR functionality not available. Please try copying the text manually.');
          setOcrLoading(false);
          setShowOCRUpload(false);
          return;
        }
      }

      const result = await window.Tesseract.recognize(
        file,
        'hin+eng',
        { 
          logger: m => console.log(m),
          workerPath: 'https://unpkg.com/tesseract.js@v2.1.0/dist/worker.min.js',
          langPath: 'https://tessdata.projectnaptha.com/4.0.0',
          corePath: 'https://unpkg.com/tesseract.js-core@v2.0.0/tesseract-core.wasm.js',
        }
      );
      
      setInput(result.data.text);
      setShowOCRUpload(false);
      
      setMessages(prev => [...prev, {
        text: `✅ Text extracted from image successfully!`,
        isUser: false,
        isSystem: true,
        id: Date.now()
      }]);
      
    } catch (error) {
      console.error('OCR Error:', error);
      alert('OCR failed. Please try:\n1. A clearer image\n2. Better lighting\n3. Copying the text manually');
    }
    
    setOcrLoading(false);
  };

  const copyToClipboard = async (text, messageId) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessageId(messageId);
      setTimeout(() => setCopiedMessageId(null), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopiedMessageId(messageId);
      setTimeout(() => setCopiedMessageId(null), 2000);
    }
  };

  return (
    <div className="flex flex-col w-full h-full bg-gray-900/95 backdrop-blur-sm rounded-xl p-6 shadow-xl border border-gray-700">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h1 className="text-2xl font-bold text-blue-400">
            "Welcome, beloved" !
          </h1>
          <p className="text-gray-400">
            Peace be with you. Which verse inspires you today?
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Language Selector */}
          <div className="relative">
            <button
              onClick={() => setShowTranslationOptions(!showTranslationOptions)}
              className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-white px-3 py-2 rounded-lg transition-colors border border-gray-600"
              title="Select translation language"
            >
              <Languages size={18} />
              <span className="hidden sm:inline">{languages.find(l => l.code === targetLanguage)?.native}</span>
            </button>
            
            {showTranslationOptions && (
              <div className="absolute top-full right-0 mt-2 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-10 w-48 max-h-60 overflow-y-auto">
                {languages.map((language) => (
                  <button
                    key={language.code}
                    onClick={() => handleLanguageChange(language.code)}
                    className={`w-full text-left px-4 py-2 hover:bg-gray-700 transition-colors ${
                      targetLanguage === language.code ? 'bg-blue-600 text-white' : 'text-gray-300'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span>{language.native}</span>
                      <span className="text-xs text-gray-400">{language.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Stop Speech Button */}
          {isSpeaking && (
            <button
              onClick={stopSpeech}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white px-3 py-2 rounded-lg transition-colors"
              title="Stop voice playback"
            >
              <VolumeX size={18} />
              <span className="hidden sm:inline">Stop</span>
            </button>
          )}

          {messages.length > 1 && (
            <button
              onClick={handleSaveSession}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg transition-colors"
              title="Save this conversation"
            >
              <Save size={18} />
              <span className="hidden sm:inline">Save Session</span>
            </button>
          )}
        </div>
      </div>

      {/* Current Language Indicator */}
      <div className="mb-4 flex items-center gap-2 text-sm text-blue-400 bg-blue-600/20 px-3 py-2 rounded-lg">
        <Languages size={16} />
        <span>Output in: {languages.find(l => l.code === targetLanguage)?.name} ({languages.find(l => l.code === targetLanguage)?.native})</span>
      </div>

      {/* Chat messages with independent scroll */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-6 pr-2 custom-scroll">
        {messages.map((msg, idx) => (
          <div key={msg.id || idx} className="relative group">
            <ChatBubble
              text={
                msg.text.startsWith("Analyzing with both AI models") && loading
                  ? `Analyzing with both AI models${loadingDots}`
                  : msg.text
              }
              isUser={msg.isUser}
              isSystem={msg.isSystem}
            />
            <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {!msg.isUser && !msg.isSystem && !msg.text.startsWith("Analyzing with both AI models") && (
                <>
                  <button
                    onClick={() => handleTextToSpeech(msg.text)}
                    className={`p-1 rounded ${
                      isSpeaking && currentSpeech && currentSpeech.text === msg.text
                        ? 'bg-red-600 hover:bg-red-500'
                        : 'bg-gray-700 hover:bg-gray-600'
                    }`}
                    title={
                      isSpeaking && currentSpeech && currentSpeech.text === msg.text
                        ? "Stop playback"
                        : "Listen to this message"
                    }
                  >
                    {isSpeaking && currentSpeech && currentSpeech.text === msg.text ? (
                      <VolumeX size={14} />
                    ) : (
                      <Volume2 size={14} />
                    )}
                  </button>
                  <button
                    onClick={() => copyToClipboard(msg.text, msg.id)}
                    className="p-1 rounded bg-gray-700 hover:bg-gray-600"
                    title="Copy text"
                  >
                    <Copy size={14} />
                  </button>
                </>
              )}
              {copiedMessageId === msg.id && (
                <span className="absolute -top-6 right-0 bg-green-600 text-white text-xs px-2 py-1 rounded">
                  Copied!
                </span>
              )}
            </div>
          </div>
        ))}

        {/* Two Column API Results */}
        {(apiResponses.gemini || apiResponses.perplexity) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            {/* Gemini Column */}
            <div className="bg-gray-800/50 border border-blue-500/30 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3 text-blue-400">
                <Brain size={20} />
                <h3 className="font-semibold">Gemini Analysis</h3>
              </div>
              <div className="text-gray-200 text-sm space-y-2">
                {apiResponses.gemini.split('\n').map((line, idx) => (
                  <p key={idx}>{line}</p>
                ))}
              </div>
              <div className="flex gap-2 mt-3">
                <button
                  onClick={() => handleTextToSpeech(apiResponses.gemini)}
                  className="flex items-center gap-1 text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded transition-colors"
                >
                  <Volume2 size={12} />
                  Listen
                </button>
                <button
                  onClick={() => copyToClipboard(apiResponses.gemini, 'gemini')}
                  className="flex items-center gap-1 text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded transition-colors"
                >
                  <Copy size={12} />
                  Copy
                </button>
              </div>
            </div>

            {/* Perplexity Column */}
            <div className="bg-gray-800/50 border border-purple-500/30 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3 text-purple-400">
                <Zap size={20} />
                <h3 className="font-semibold">Perplexity Analysis</h3>
              </div>
              <div className="text-gray-200 text-sm space-y-2">
                {apiResponses.perplexity.split('\n').map((line, idx) => (
                  <p key={idx}>{line}</p>
                ))}
              </div>
              <div className="flex gap-2 mt-3">
                <button
                  onClick={() => handleTextToSpeech(apiResponses.perplexity)}
                  className="flex items-center gap-1 text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded transition-colors"
                >
                  <Volume2 size={12} />
                  Listen
                </button>
                <button
                  onClick={() => copyToClipboard(apiResponses.perplexity, 'perplexity')}
                  className="flex items-center gap-1 text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded transition-colors"
                >
                  <Copy size={12} />
                  Copy
                </button>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input (fixed at bottom) */}
      <div className="flex items-center gap-2 bg-gray-800 px-4 py-3 rounded-xl border border-gray-600">
        <input
          type="text"
          placeholder="Paste verse or ask..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          className="flex-1 bg-transparent outline-none text-white placeholder-gray-400"
        />
        <button
          onClick={() => setShowOCRUpload(true)}
          className="p-2 text-gray-400 hover:text-blue-400 transition-colors"
          title="Upload image for text extraction"
          disabled={!tesseractLoaded}
        >
          <Image size={20} />
          {!tesseractLoaded && (
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          )}
        </button>

        {showOCRUpload && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
            <div className="bg-gray-800 p-6 rounded-lg w-80">
              <h3 className="text-lg font-semibold mb-4">Extract Text from Image</h3>
              <p className="text-sm text-gray-400 mb-4">
                Upload an image containing Hindi or English text
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={handleOCRUpload}
                className="w-full mb-4 p-2 border border-gray-600 rounded"
                disabled={ocrLoading}
              />
              {ocrLoading && (
                <div className="mb-4">
                  <p className="text-blue-400">Extracting text...</p>
                  <div className="w-full bg-gray-600 rounded-full h-2 mt-2">
                    <div className="bg-blue-500 h-2 rounded-full animate-pulse"></div>
                  </div>
                </div>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => setShowOCRUpload(false)}
                  className="bg-gray-600 hover:bg-gray-500 text-white px-4 py-2 rounded flex-1"
                  disabled={ocrLoading}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
        <button
          onClick={handleSend}
          className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg transition-colors"
          disabled={loading}
        >
          {loading ? "..." : "Send"}
        </button>
      </div>
    </div>
  );
}