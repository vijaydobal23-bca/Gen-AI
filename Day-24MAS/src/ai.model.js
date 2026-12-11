import { ChatMistralAI } from "@langchain/mistralai";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatCohere } from "@langchain/cohere";
import { config } from "dotenv";

config();

const googleKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

// Primary & Fallback Gemini models to handle 503 capacity spikes
const primaryGemini = new ChatGoogleGenerativeAI({
  model: process.env.GEMINI_MODEL || "gemini-3.1-flash-lite",
  apiKey: googleKey,
  maxRetries: 2,
});

const fallbackGemini = new ChatGoogleGenerativeAI({
  model: "gemini-3.8-flash",
  apiKey: googleKey,
  maxRetries: 2,
});

// Gemini (Main Orchestrator Agent)
export const gemini = primaryGemini.withFallbacks({
  fallbacks: [fallbackGemini],
});

// Mistral (Research & Review Sub-Agents)
export const mistralai = new ChatMistralAI({
  model: process.env.MISTRAL_MODEL || "open-mistral-7b",
  apiKey: process.env.MISTRAL_API_KEY,
  timeout: 120000,
  maxRetries: 3,
});

// Cohere (Code Generation Sub-Agent)
export const cohere = new ChatCohere({
  model: process.env.COHERE_MODEL || "command-a-03-2025",
  apiKey: process.env.COHERE_API_KEY,
  maxRetries: 3,
});

export const cohoreAi = cohere;
