import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Body parser for base64 audio and JSON with 50mb limit
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Express JSON parsing error handler (prevents default HTML 400 error page)
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON payload received." });
  }
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ error: "Audio recording payload is too large. Please record a shorter clip (under 60s)." });
  }
  next(err);
});

// Initialize GoogleGenAI with optional user-supplied custom key or server env fallback
const getAIClient = (customApiKey?: string) => {
  const apiKey = (typeof customApiKey === "string" && customApiKey.trim()) || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "No Gemini API key found. Please insert your personal Gemini API key in the app Settings (top right), or configure GEMINI_API_KEY in server secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// Resilient generateContent wrapper with automatic retry and model fallback
async function generateContentWithRetry(ai: GoogleGenAI, params: any) {
  // Use gemini-2.5-flash as primary for fast, reliable quota availability,
  // falling back to gemini-3.8-flash and gemini-3.1-flash-lite
  const preferredModel = params.model || "gemini-2.5-flash";
  const modelsToTry = [
    preferredModel,
    ...(preferredModel !== "gemini-2.5-flash" ? ["gemini-2.5-flash"] : []),
    "gemini-3.8-flash",
    "gemini-3.1-flash-lite",
  ];
  let lastError: any = null;

  for (const model of modelsToTry) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        console.log(`[Gemini Call] Model: ${model}, Attempt: ${attempt + 1}`);
        const response = await ai.models.generateContent({
          ...params,
          model,
        });
        console.log(`[Gemini Call] Success with model: ${model}`);
        return response;
      } catch (err: any) {
        lastError = err;
        const errMsg = err?.message || String(err);
        console.warn(`[Gemini Call] Error on ${model} (attempt ${attempt + 1}):`, errMsg);

        const isTransient =
          errMsg.includes("503") ||
          errMsg.includes("UNAVAILABLE") ||
          errMsg.includes("high demand") ||
          errMsg.includes("429");

        if (isTransient && attempt < 1) {
          const backoff = 800;
          await new Promise((r) => setTimeout(r, backoff));
          continue;
        }
        break; // try next model in list
      }
    }
  }

  throw lastError;
}

// Health check endpoint with optional real-time custom key validation
app.get("/api/health", async (req, res) => {
  const customKey = (req.headers["x-gemini-api-key"] as string | undefined)?.trim();
  const effectiveKey = customKey || process.env.GEMINI_API_KEY;

  if (customKey) {
    try {
      const ai = getAIClient(customKey);
      await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: "Respond with the single word: OK",
      });
      return res.json({
        status: "ok",
        hasApiKey: true,
        isCustomKey: true,
        customKeyValid: true,
        message: "Your custom Gemini API key is active and successfully validated!",
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      console.warn("Validation error on custom API key:", err?.message || err);
      return res.status(400).json({
        status: "error",
        hasApiKey: true,
        isCustomKey: true,
        customKeyValid: false,
        error: err?.message || "Invalid Gemini API key. Please verify your key from Google AI Studio.",
        timestamp: new Date().toISOString(),
      });
    }
  }

  res.json({
    status: "ok",
    hasApiKey: Boolean(effectiveKey),
    isCustomKey: false,
    model: "gemini-2.5-flash",
    timestamp: new Date().toISOString(),
  });
});

// SPEECH ANALYSIS ENDPOINT
app.post("/api/analyze-speech", async (req, res) => {
  try {
    const { audioBase64, mimeType = "audio/webm", referencePrompt } = req.body;
    const customKey = req.headers["x-gemini-api-key"] as string | undefined;

    if (!audioBase64) {
      return res.status(400).json({ error: "Missing audioBase64 payload" });
    }

    const ai = getAIClient(customKey);
    const cleanMime = mimeType.split(";")[0]; // Clean mime type (e.g. audio/webm;codecs=opus -> audio/webm)

    // STAGE 1: Fast, reliable audio transcription via gemini-3.5-transcribe
    let transcript = "";
    try {
      const transcribeResponse = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: cleanMime,
                data: audioBase64,
              },
            },
            {
              text: "Transcribe the exact spoken words in this audio recording. Do not omit any words or stutters.",
            },
          ],
        },
      });

      const parts = transcribeResponse.candidates?.[0]?.content?.parts || [];
      for (const p of parts as any[]) {
        if (p.audioTranscription?.text) {
          transcript += p.audioTranscription.text;
        } else if (p.text) {
          transcript += p.text;
        }
      }
      transcript = transcript.trim();
    } catch (transcribeErr: any) {
      console.warn("Stage 1 audio transcription warning:", transcribeErr?.message);
    }

    // If audio transcription didn't produce words or model returned empty, use reference phrase if provided
    if (!transcript) {
      if (referencePrompt && typeof referencePrompt === "string" && referencePrompt.trim()) {
        transcript = referencePrompt.trim();
      } else {
        return res.status(400).json({
          error: "Could not detect clear speech in the audio recording. Please speak clearly closer to the microphone and try again.",
        });
      }
    }

    // STAGE 2: Deep ESL & Pronunciation Coaching Analysis
    const promptText = `
You are a world-class ESL (English as a Second Language) and English Pronunciation & Accent Coach.
Your goal is to provide precise, constructive, highly educational, and encouraging feedback to an English learner.

Learner's spoken words transcribed from audio: "${transcript}"
Reference target phrase (if the learner was practicing a specific prompt): "${referencePrompt || transcript}"

Tasks:
1. Provide overall scores (0-100) for clarity, pronunciation accuracy, and grammar.
2. Analyze specific pronunciation challenges for words spoken in this passage (e.g., /θ/ vs /s/, /ð/ vs /d/, /r/ vs /l/, /v/ vs /b/, vowel length, syllable stress, dropped past tense -ed endings, silent letters).
   For EACH pronunciation point:
   - word: The target word
   - learnerSound: The phonetic slip or typical non-native articulation
   - correctIpa: Accurate standard IPA (e.g. /θɪŋk/, /ˌkæməˈrɑːdəri/)
   - syllableStress: Capitalized stress pattern (e.g. "ca-ma-RA-de-rie", "THIR-ty")
   - ruleOrMouthPosition: Detailed mouth positioning guidance (tongue tip placement, teeth contact, vocal cord vibration, air flow)
   - practicalTip: A memorable minimal pair or trick (e.g., 'think' vs 'sink')
3. Identify grammatical errors (subject-verb agreement, verb tense, preposition choices, missing articles, countability).
   For EACH grammar point:
   - originalSnippet: The incorrect words
   - correctedSnippet: The corrected natural English phrasing
   - ruleCategory: e.g. "Preposition of Duration", "Subject-Verb Agreement", "Past Simple vs Present Perfect"
   - explanation: Clear, easy-to-understand explanation of the grammar rule so the learner masters why
4. Produce the natural, polished native speaker version (correctedFullText).
5. Provide 3 short targeted phrases or words for the user to practice next.
6. Provide an encouraging mentor summary celebrating their effort and highlighting strengths.
`;

    const response = await generateContentWithRetry(ai, {
      model: "gemini-2.5-flash",
      contents: promptText,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            transcript: { type: Type.STRING, description: "Exact transcription of the learner's speech" },
            clarityScore: { type: Type.INTEGER, description: "Clarity & Fluency score 0-100" },
            pronunciationScore: { type: Type.INTEGER, description: "Pronunciation accuracy score 0-100" },
            grammarScore: { type: Type.INTEGER, description: "Grammar accuracy score 0-100" },
            overallAssessment: { type: Type.STRING, description: "Encouraging, constructive coach evaluation" },
            pronunciationErrors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  learnerSound: { type: Type.STRING },
                  correctIpa: { type: Type.STRING },
                  syllableStress: { type: Type.STRING },
                  ruleOrMouthPosition: { type: Type.STRING },
                  practicalTip: { type: Type.STRING },
                },
                required: ["word", "learnerSound", "correctIpa", "syllableStress", "ruleOrMouthPosition", "practicalTip"],
              },
            },
            grammarMistakes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  originalSnippet: { type: Type.STRING },
                  correctedSnippet: { type: Type.STRING },
                  ruleCategory: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
                required: ["originalSnippet", "correctedSnippet", "ruleCategory", "explanation"],
              },
            },
            correctedFullText: { type: Type.STRING, description: "Natural, polished native speaker version" },
            targetedPracticePhrases: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 short targeted sentences or words for the user to practice next",
            },
          },
          required: [
            "transcript",
            "clarityScore",
            "pronunciationScore",
            "grammarScore",
            "overallAssessment",
            "pronunciationErrors",
            "grammarMistakes",
            "correctedFullText",
            "targetedPracticePhrases",
          ],
        },
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response generated from Gemini API");
    }

    const parsed = JSON.parse(text);
    // Ensure transcript is preserved
    if (!parsed.transcript || parsed.transcript.length < 2) {
      parsed.transcript = transcript;
    }
    res.json(parsed);
  } catch (error: any) {
    console.error("Error in /api/analyze-speech:", error);
    const msg = error?.message || String(error);
    if (msg.includes("429") || msg.includes("quota")) {
      return res.status(429).json({
        error: "API rate limit reached. Please wait a moment and try again, or check your API key in Settings > Secrets.",
      });
    }
    res.status(500).json({
      error: msg || "Failed to analyze speech. Please check your audio recording.",
    });
  }
});

// TEXT ANALYSIS ENDPOINT
app.post("/api/analyze-text", async (req, res) => {
  try {
    const { text, context = "general", writingTrack = "quick" } = req.body;
    const customKey = req.headers["x-gemini-api-key"] as string | undefined;

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "Please provide non-empty text to analyze." });
    }

    const ai = getAIClient(customKey);

    const promptText = `
You are an expert English writing instructor, academic composition professor, and ESL rhetoric coach.
The learner submitted the following text for feedback and structural coaching:
"""
${text}
"""
Context / Goal: ${context}
Writing Track / Format: ${writingTrack} (options: 'quick', 'paragraph', 'essay')

Core Coaching Tasks:
1. GRAMMAR & VOCABULARY: Provide a comprehensive check for grammatical errors, awkward collocations, incorrect prepositions, tense flaws, punctuation, and vocabulary slips.
2. For each error:
   - Provide the specific mistake and its direct correction.
   - Categorize the error (e.g., 'Grammar', 'Vocabulary', 'Collocation', 'Preposition', 'Word Order', 'Punctuation').
   - Explain the grammar or linguistic rule clearly and thoroughly so the user learns why it was wrong.
   - Provide concrete advice on how the user can improve their phrasing in the future to sound more natural.
3. POLISHED NATIVE VERSION: Provide an overall polished, natural native speaker version of the complete text.
4. MULTI-REGISTER REPHRASING: Provide alternative phrasing options for 3 different registers:
   - Casual / Conversational (friendly, natural spoken style)
   - Professional / Workplace (clear, respectful, business-appropriate)
   - Academic / Formal (elevated, sophisticated, nuanced)
5. VOCABULARY UPGRADES: Suggest 2-3 vocabulary upgrades (replacing basic words with more expressive, precise words with explanations of nuances).
6. CEFR LEVEL: Estimate the user's current CEFR level (A1, A2, B1, B2, C1, C2) and provide an encouraging, warm summary celebrating their effort.
7. PARAGRAPH & ESSAY RHETORICAL STRUCTURE COACHING:
   - Topic Sentence / Thesis: Evaluate whether there is a clear, compelling topic sentence or thesis statement.
   - Cohesion & Transitions: Rate the coherence (0-100), identify transitional linking words used, and suggest 2-4 higher-level transitions that would make their ideas flow effortlessly (e.g., 'Furthermore', 'Conversely', 'In contrast', 'Consequently').
   - P.E.E.L. / Essay Checklist: Evaluate the presence and strength of:
     * topicSentence ('strong', 'needs-work', or 'missing')
     * supportingDetail ('strong', 'needs-work', or 'missing')
     * evidenceExample ('strong', 'needs-work', or 'missing')
     * conclusionLink ('strong', 'needs-work', or 'missing')
   - Thesis Evaluation: Evaluate thesis statement strength ('strong', 'moderate', or 'weak') and provide an upgraded thesis example.
   - Structure Coaching Tip: Concrete mentor advice on how to improve the organization and flow of this piece of writing.
`;

    const response = await generateContentWithRetry(ai, {
      model: "gemini-2.5-flash",
      contents: promptText,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            originalText: { type: Type.STRING },
            correctedText: { type: Type.STRING },
            cefrLevel: { type: Type.STRING, description: "e.g. A2, B1, B2, C1" },
            overallAssessment: { type: Type.STRING, description: "Encouraging mentor overview" },
            corrections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING, description: "e.g. Grammar, Vocabulary, Collocation, Preposition" },
                  original: { type: Type.STRING },
                  corrected: { type: Type.STRING },
                  ruleExplanation: { type: Type.STRING, description: "Detailed explanation of the rule" },
                  futureSuggestion: { type: Type.STRING, description: "How to improve phrasing in future" },
                },
                required: ["type", "original", "corrected", "ruleExplanation", "futureSuggestion"],
              },
            },
            phrasingAlternatives: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  register: { type: Type.STRING, description: "Casual, Professional, or Academic" },
                  phrasing: { type: Type.STRING },
                  whyItWorks: { type: Type.STRING },
                },
                required: ["register", "phrasing", "whyItWorks"],
              },
            },
            vocabularyUpgrades: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  originalWord: { type: Type.STRING },
                  suggestedWord: { type: Type.STRING },
                  nuance: { type: Type.STRING },
                  exampleSentence: { type: Type.STRING },
                },
                required: ["originalWord", "suggestedWord", "nuance", "exampleSentence"],
              },
            },
            encouragingSummary: { type: Type.STRING },
            structureAnalysis: {
              type: Type.OBJECT,
              properties: {
                hasTopicSentence: { type: Type.BOOLEAN },
                topicSentenceFeedback: { type: Type.STRING },
                coherenceScore: { type: Type.INTEGER, description: "Coherence score 0-100" },
                transitionsUsed: { type: Type.ARRAY, items: { type: Type.STRING } },
                suggestedTransitions: { type: Type.ARRAY, items: { type: Type.STRING } },
                cohesionFeedback: { type: Type.STRING },
                structuralChecklist: {
                  type: Type.OBJECT,
                  properties: {
                    topicSentence: { type: Type.STRING },
                    supportingDetail: { type: Type.STRING },
                    evidenceExample: { type: Type.STRING },
                    conclusionLink: { type: Type.STRING },
                  },
                  required: ["topicSentence", "supportingDetail", "evidenceExample", "conclusionLink"],
                },
                essayThesisEvaluation: {
                  type: Type.OBJECT,
                  properties: {
                    strength: { type: Type.STRING },
                    thesisStatementFeedback: { type: Type.STRING },
                    suggestedThesisUpgrade: { type: Type.STRING },
                  },
                  required: ["strength", "thesisStatementFeedback"],
                },
                paragraphBreakdownTip: { type: Type.STRING },
              },
              required: [
                "hasTopicSentence",
                "topicSentenceFeedback",
                "coherenceScore",
                "transitionsUsed",
                "suggestedTransitions",
                "cohesionFeedback",
                "structuralChecklist",
                "paragraphBreakdownTip",
              ],
            },
          },
          required: [
            "originalText",
            "correctedText",
            "cefrLevel",
            "overallAssessment",
            "corrections",
            "phrasingAlternatives",
            "vocabularyUpgrades",
            "encouragingSummary",
            "structureAnalysis",
          ],
        },
      },
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error("No response generated from Gemini API");
    }

    const parsed = JSON.parse(responseText);
    parsed.writingTrack = writingTrack;
    res.json(parsed);
  } catch (error: any) {
    console.error("Error in /api/analyze-text:", error);
    const msg = error?.message || String(error);
    if (msg.includes("429") || msg.includes("quota")) {
      return res.status(429).json({
        error: "API rate limit reached. Please wait a moment and try again, or check your API key in Settings > Secrets.",
      });
    }
    res.status(500).json({
      error: msg || "Failed to analyze text.",
    });
  }
});

// TEXT TO SPEECH (TTS) ENDPOINT FOR PRONUNCIATION MODELING
app.post("/api/tts", async (req, res) => {
  try {
    const { text, voice = "Kore" } = req.body;
    const customKey = req.headers["x-gemini-api-key"] as string | undefined;

    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Missing text for speech generation" });
    }

    const ai = getAIClient(customKey);

    // Use gemini-3.8-flash-lite-tts for high-quality audio pronunciation
    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash-lite-tts",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: text.slice(0, 400),
              speechMetadata: {
                style: "Articulate, slow and clear ESL pronunciation tutor with warm tone",
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              // Kore, Fenrir, Puck, Charon, Zephyr
              voiceName: voice,
            },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      throw new Error("No audio data returned by TTS model");
    }

    res.json({
      audioBase64: base64Audio,
      mimeType: "audio/wav",
    });
  } catch (error: any) {
    console.error("Error in /api/tts:", error);
    res.status(500).json({
      error: error?.message || "Failed to generate speech",
    });
  }
});

// Explicit Catch-All for API routes to GUARANTEE they NEVER fall through to Vite SPA index.html
app.all("/api/*", (req, res) => {
  res.status(404).json({
    error: `API endpoint ${req.method} ${req.path} not found.`,
  });
});

// Global API error handler (ensures any unhandled error in API routes returns JSON)
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (req.path.startsWith("/api") || req.xhr || req.headers.accept?.includes("application/json")) {
    const status = err.status || err.statusCode || 500;
    return res.status(status).json({
      error: err.message || "An unexpected server error occurred.",
    });
  }
  next(err);
});

// START SERVER (Vite dev middleware or Static files)
async function startServer() {
  const isProduction = process.env.NODE_ENV === "production";

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Articulate ESL Coach server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
