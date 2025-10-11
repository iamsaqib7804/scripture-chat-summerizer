import express from "express";
import bodyParser from "body-parser";
import axios from "axios";
import dotenv from "dotenv";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

dotenv.config();
const app = express();

// CORS middleware
app.use(cors({ 
  origin: "http://localhost:3000",
  credentials: true 
}));
app.use(bodyParser.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/scripture-app', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// User Schema
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Authentication Routes
app.post("/api/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const existingUser = await User.findOne({ 
      $or: [{ email }, { username }] 
    });
    
    if (existingUser) {
      return res.status(400).json({ 
        error: 'User with this email or username already exists' 
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = new User({ username, email, password: hashedPassword });
    await user.save();

    const token = jwt.sign(
      { userId: user._id, username: user.username },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User created successfully',
      token,
      user: { id: user._id, username: user.username, email: user.email }
    });

  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ 
      $or: [{ email: username }, { username }] 
    });
    
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user._id, username: user.username },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: { id: user._id, username: user.username, email: user.email }
    });

  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

app.get("/api/verify", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    res.json({ user });
  } catch (error) {
    console.error("Token verification error:", error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Gemini API Route
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

app.post("/api/summarize", async (req, res) => {
  try {
    const { text } = req.body;

    const response = await axios.post(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        contents: [{ parts: [{ text }] }]
      },
      {
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": GEMINI_API_KEY,
        },
      }
    );

    const summary = response.data.candidates?.[0]?.content?.parts?.[0]?.text || "No response";
    res.json({ summary });
  } catch (error) {
    console.error("Gemini API Error:", error.response?.data || error.message);
    res.status(500).json({ error: "Failed to summarize text" });
  }
});

// Perplexity API Route
app.post("/api/summarize-perplexity", async (req, res) => {
  try {
    const { text } = req.body;

    // Validate input
    if (!text || text.trim() === '') {
      return res.status(400).json({ error: "Text is required" });
    }

    // Check if API key exists
    if (!process.env.PERPLEXITY_API_KEY) {
      console.error("Perplexity API key is missing");
      return res.status(500).json({ error: "Perplexity API key is not configured" });
    }

    console.log("Calling Perplexity API with model: sonar-pro");

    const response = await axios.post(
      "https://api.perplexity.ai/chat/completions",
      {
        model: "sonar-pro",
        messages: [
          {
            role: "system",
            content: `You are an expert scholar in religious scriptures, spiritual texts, and theological analysis. 
            Provide detailed, accurate, and insightful analysis of religious texts.
            
            Please provide:
            1. Book and verse identification (if identifiable)
            2. Historical and cultural context
            3. Spiritual meaning and significance
            4. 5 key insights or takeaways
            5. Practical application for modern life
            
            Keep the response clear, meaningful, and respectful.`
          },
          {
            role: "user",
            content: text
          }
        ],
        max_tokens: 1500,
        temperature: 0.2,
        top_p: 0.9
      },
      {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.PERPLEXITY_API_KEY}`,

          "accept": "application/json"
        },
        timeout: 30000
      }
    );

    console.log("✅ Perplexity API call successful");
    
    const summary = response.data.choices?.[0]?.message?.content || "No response generated";
    res.json({ summary });

  } catch (error) {
    console.error("Perplexity API Error:");
    
    if (error.response) {
      console.error("Status:", error.response.status);
      console.error("Error Data:", JSON.stringify(error.response.data, null, 2));
      
      if (error.response.status === 401) {
        return res.status(500).json({ error: "Invalid Perplexity API key" });
      } else if (error.response.status === 429) {
        return res.status(500).json({ error: "Rate limit exceeded for Perplexity API" });
      } else if (error.response.status === 400) {
        return res.status(500).json({ 
          error: `Perplexity API: ${error.response.data?.error?.message || "Bad request"}`
 
        });
      }
    } else if (error.request) {
      console.error("No response received - Network error");
      return res.status(500).json({ error: "No response from Perplexity API - check network connection" });
    } else {
      console.error("Error:", error.message);
    }
    
    return res.status(500).json({ 
      error: "Failed to summarize text with Perplexity API" 
    });
  }
});

// Test endpoint for Perplexity
app.get("/api/test-perplexity", async (req, res) => {
  try {
    if (!process.env.PERPLEXITY_API_KEY) {
      return res.status(500).json({ error: "PERPLEXITY_API_KEY not found in environment" });
    }

    console.log("Testing Perplexity API with model: sonar-pro");

    const response = await axios.post(
      "https://api.perplexity.ai/chat/completions",
      {
        model: "sonar-pro",
        messages: [
          {
            role: "system",
            content: "You are a helpful assistant. Respond very briefly."
          },
          {
            role: "user", 
            content: "Just say 'API test successful' and nothing else."
          }
        ],
        max_tokens: 10
      },
      {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.PERPLEXITY_API_KEY}`,

          "accept": "application/json"
        },
        timeout: 10000
      }
    );

    res.json({
      status: "✅ SUCCESS",
      model: "sonar-pro",
      apiKey: "✅ Present",
      response: response.data.choices[0]?.message?.content,
      fullResponse: response.data
    });

  } catch (error) {
    res.status(500).json({ 
      status: "❌ FAILED",
      model: "sonar-pro", 
      error: error.response?.data || error.message 
    });
  }
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ 
    status: "OK", 
    message: "Server is running",
    environment: {
      hasPerplexityKey: !!process.env.PERPLEXITY_API_KEY,
      hasGeminiKey: !!process.env.GEMINI_API_KEY,
      hasJwtSecret: !!process.env.JWT_SECRET
    }
  });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`🔑 Perplexity API Key: ${process.env.PERPLEXITY_API_KEY ? '✅ Present' : '❌ Missing'}`);
  console.log(`🔑 Gemini API Key: ${process.env.GEMINI_API_KEY ? '✅ Present' : '❌ Missing'}`);
});


// MongoDB connection events
mongoose.connection.on('connected', () => {
  console.log('✅ Connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB connection error:', err);
});