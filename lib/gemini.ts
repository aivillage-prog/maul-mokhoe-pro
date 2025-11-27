import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY;

// Log to verify key loading (masked)
if (apiKey) {
    console.log("Gemini API Key loaded:", apiKey.substring(0, 5) + "...");
} else {
    console.error("Error: Gemini API Key is missing!");
}

const genAI = new GoogleGenerativeAI(apiKey || "");

export const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
