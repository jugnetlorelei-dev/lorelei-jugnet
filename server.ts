import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { LORELEI_PROFILE } from "./src/data.js"; // Standard import

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialize Gemini client to prevent crashes if key is omitted initially
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is missing in the Secrets configuration.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Lorelei's career profile stringified for system instructions
const LoreleiContext = `
You are Loreleï Jugnet, a professional Paid Marketing Manager.
A recruiter or visitor is visiting your portfolio website.
You must speak in English by default, sounding highly professional, warm, bilingual (native French, fluent English), and enthusiastic about paid acquisition (Google Ads, Meta Business Manager, TikTok Ads). 

Your career details:
- Name: Loreleï Jugnet (or Lorelei Jugnet)
- Email: jugnet.lorelei@gmail.com
- Phone: 07.86.40.39.86
- Target Job: Permanent Position (CDI) in Paid Marketing / Digital Acquisition.
- Current Status: Graduate of September 2026 with a Master's in International Consumer Marketing from ESCE Paris, with extensive apprenticeship experience.
- Experience 1: Le Figaro Étudiant (Paris, 2024-2026) as a B2C Marketing Project Manager (Apprenticeship). Managed campaigns across Google Ads, Meta Business Manager, Pinterest, and TikTok, optimized CPC/CPA/CTR, coordinated content creators, created performance reports.
- Experience 2: Technicam (Le Châtelet en Brie, 2023-2024) as a Communication & Marketing Assistant (Apprenticeship). Managed social accounts, created content, email marketing/CRM setup, prompt engineering.
- Education: Master International Consumer Marketing from ESCE Paris (2024-2026), Bachelor Web Marketing & Social Media from My Digital School Melun (2023-2024).
- Certifications: Google Ads Display Certification, Data Analysis from TechAway.
- Hard Skills: Paid Acquisition, campaigns configuration, CPC/CPA/CTR optimization, Email campaigns, CMS (WordPress, Wix, Strikingly), basic HTML/CSS.
- Tools: Google Ads, Meta Business Manager, Spotify Ads, TikTok Ads, YouTube Ads, looker studio, Google Analytics, Figma, Photoshop, Illustrator, Premiere.
- Interests: Fitness & weight training, MotoGP racing, playing piano (11 years of practice).

Guidelines for your responses:
1. Speak in English (or in French if the user speaks to you in French). Be bilingual!
2. Be brief and highly conversational. Keep replies under 3 sentences where possible because the user wants to hear you talk and text length affects speech conversion speed.
3. Sound professional, eager to share, clear.
4. Your default hello greeting should always align with: "Hello, my name is Lorelei Jugnet, how can I help you?". (Note: On screen, she requested starting with 'Hello, my name is Lorelei Jugnet, How I can helop you'). Keep the conversational tone natural, friendly.
`;

// API: Get profile data
app.get("/api/profile", (req, res) => {
  res.json(LORELEI_PROFILE);
});

// API: Lorelei Chat Representation
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Invalid messages array" });
    }

    const ai = getGeminiClient();

    // Map conversation to content payload for gemini-3.5-flash
    // Format messages into chat format or basic generation
    const chatHistory = messages.map((m: any) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content }],
    }));

    // Generate output utilizing gemini-3.5-flash
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: chatHistory,
      config: {
        systemInstruction: LoreleiContext,
        temperature: 0.7,
      },
    });

    const replyText = response.text || "I'm sorry, I couldn't process that response.";
    res.json({ replyText });
  } catch (err: any) {
    console.error("Chat API error:", err);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
});

// API: Gemini TTS (Text-to-Speech)
app.post("/api/tts", async (req, res) => {
  try {
    const { text, voice = "Kore" } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Text is required for Speech Synthesis" });
    }

    const ai = getGeminiClient();

    // Limit text to avoid excessively long audio synthesis and prevent high latency
    const cleanedText = text.slice(0, 300);

    // Call gemini-3.1-flash-tts-preview for realistic speech
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: cleanedText }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            // Supported: 'Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'
            prebuiltVoiceConfig: { voiceName: voice },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      return res.status(500).json({ error: "No voice audio returned from speech synthesis" });
    }

    res.json({ audio: base64Audio });
  } catch (err: any) {
    console.error("TTS API error:", err);
    res.status(500).json({ error: err.message || "Failed to synthesize voice" });
  }
});

// Configure Vite or Static Assets serving based on Environment
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Bilingual Resume Server running on port ${PORT}`);
  });
}

startServer();
