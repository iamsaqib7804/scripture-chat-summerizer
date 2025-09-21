// src/api/gemini.js
import { GoogleGenerativeAI } from "@google/generative-ai";

// Use your API key here (better: keep in .env file)
const API_KEY = process.env.GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(API_KEY);

// Initialize the Gemini 1.5 Flash model
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

export async function summarizeText(text) {
  try {
    const result = await model.generateContent(
      `First tell from which book the verse is and its detail and then Summarize the following text into 5 insightful lines:\n\n${text}`
    );
    return result.response.text();
  } catch (error) {
    console.error("Error with Gemini API:", error);
    return "Sorry, something went wrong.";
  }
}
