import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-loaded Gemini Client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not defined. Please add it to your secrets via the Settings tab.");
  }
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return geminiClient;
}

// API Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    apiKeyConfigured: !!process.env.GEMINI_API_KEY,
  });
});

// Dynamic Lesson Generation endpoint
app.post("/api/lesson", async (req: any, res: any) => {
  try {
    const { index, title, level, category, description } = req.body;
    if (!index || !title) {
      return res.status(400).json({ error: "Missing chapter index or title." });
    }

    let ai;
    try {
      ai = getGeminiClient();
    } catch (err: any) {
      return res.status(403).json({
        error: "GEMINI_API_KEY_MISSING",
        message: err.message || "Gemini API Key is not configured."
      });
    }

    const isMoneyOrNumbers = category === "Money" || category === "Numbers";

    const prompt = `You are Martin, a charming, witty, and highly supportive Spanish Language Coach who is teaching a student in "Learn Spanish with Martin".
Create an interactive lesson for Chapter ${index} of 100.
Chapter Title: "${title}"
Level: "${level}"
Category: "${category}" (General purpose: "${description}")

${isMoneyOrNumbers ? "IMPORTANT: This chapter specifically targets COUNTING NUMBERS or MONEY! Make sure your explanation, vocabulary, and questions revolve deeply around numbers, calculations, naming digits, prices (e.g. pesos, euros), bills, coins, or transaction phrases." : ""}

Generate a JSON response conforming strictly to the requested schema. Ensure the explanation has 2-3 detailed paragraphs written in your personal, encouraging voice as Martin, containing helpful cultural tips, real-life examples, and pronunciation suggestions.
Provide exactly:
1. 5 vocabulary cards
2. 3 multiple-choice questions with 4 logical options
3. 2 structured interactive translation or grammar conjugation questions
4. 1 listeningChallenge: A voice message in conversational Spanish for this chapter, plus the correct English translation of it and a helpful hint.
5. 1 speakingChallenge: A practical Spanish phrase related to this lesson's topic for the student to repeat aloud, with its English meaning and pronunciation phonetic helper.`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        explanation: { 
          type: Type.STRING, 
          description: "2-3 paragraphs of lesson explanation written as Coach Martin in conversational style (supports Markdown). Be engaging, friendly, insert parenthetical jokes, and explain words. Focus on core pronunciation and context." 
        },
        vocabulary: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              spanish: { type: Type.STRING, description: "Spanish word or phrase" },
              english: { type: Type.STRING, description: "English translation" },
              pronunciation: { type: Type.STRING, description: "Phonetic aid, e.g., 'grar-syas'" },
              context: { type: Type.STRING, description: "Martin's context or usage tip for this item" }
            },
            required: ["spanish", "english", "pronunciation"]
          }
        },
        numbersOrMoneyFocus: {
          type: Type.STRING,
          description: "Summary tip or rules specifically on how to speak/write Spanish numbers or money for this chapter."
        },
        multipleChoice: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "Array of exactly 4 options" 
              },
              correctIndex: { type: Type.INTEGER, description: "Zero-based index of the correct option" },
              explanation: { type: Type.STRING, description: "Martin's breakdown explanation of why this choice is right" }
            },
            required: ["question", "options", "correctIndex", "explanation"]
          }
        },
        structuredQuestions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              question: { type: Type.STRING, description: "Translation prompt or calculation prompt from Martin." },
              instruction: { type: Type.STRING, description: "User instructions, e.g., 'Translate to Spanish:' or 'Write the cost in Spanish:'" },
              referenceAnswer: { type: Type.STRING, description: "The highly accurate reference Spanish translation/answer" }
            },
            required: ["id", "question", "instruction", "referenceAnswer"]
          }
        },
        listeningChallenge: {
          type: Type.OBJECT,
          properties: {
            voiceMessageSpanish: { type: Type.STRING, description: "A realistic and slightly challenging Spanish phrase spoken by Martin related to this chapter." },
            englishTranslation: { type: Type.STRING, description: "The exact, direct and correct English translation the student must supply." },
            hint: { type: Type.STRING, description: "A supportive hint by Martin pointing out specific tenses or vocabulary clues." }
          },
          required: ["voiceMessageSpanish", "englishTranslation", "hint"]
        },
        speakingChallenge: {
          type: Type.OBJECT,
          properties: {
            targetSpanish: { type: Type.STRING, description: "An important authentic Spanish sentence for the student to speak aloud." },
            englishMeaning: { type: Type.STRING, description: "The English translation of this spoken phrase." },
            pronunciationPhonetic: { type: Type.STRING, description: "A phonetic guide on how to project your voice like a native." }
          },
          required: ["targetSpanish", "englishMeaning", "pronunciationPhonetic"]
        }
      },
      required: ["title", "explanation", "vocabulary", "multipleChoice", "structuredQuestions", "listeningChallenge", "speakingChallenge"]
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema,
        systemInstruction: "You are Martin, the world's most supportive and engaging Spanish tutor. Always return structured JSON data that strictly matches the expected JSON Schema. Ensure vocabulary entries focus on the specified chapter level and help the user build conversational confidence.",
      },
    });

    const jsonText = response.text;
    if (!jsonText) {
      throw new Error("No text output returned from Gemini.");
    }

    const lessonData = JSON.parse(jsonText.trim());
    res.json(lessonData);
  } catch (err: any) {
    console.error("Error in /api/lesson:", err);
    res.status(500).json({ error: "INTERNAL_ERROR", message: err.message || "Failed to generate lesson content." });
  }
});

// Intelligent Automatic Grading endpoint
app.post("/api/grade", async (req: any, res: any) => {
  const { chapterIndex, question, userAnswer, referenceAnswer } = req.body || {};
  try {
    if (!question || userAnswer === undefined) {
      return res.status(400).json({ error: "Missing question or userAnswer." });
    }

    let ai;
    try {
      ai = getGeminiClient();
    } catch (err: any) {
      // Offline fallback grading logic (case insensitive exact match or word overlap)
      const cleanUser = String(userAnswer || "").toLowerCase().trim().replace(/[¡!¿?.,]/g, "");
      const cleanRef = String(referenceAnswer || "").toLowerCase().trim().replace(/[¡!¿?.,]/g, "");
      const isMatch = cleanUser === cleanRef || cleanRef.includes(cleanUser);
      
      return res.json({
        passed: isMatch,
        score: isMatch ? 100 : 30,
        feedback: isMatch 
          ? `¡Excelente! (Martin here - Offline grading mode) You got it completely right! Ideal answer is: "${referenceAnswer}".` 
          : `¡Buen intento! (Martin here - Offline grading mode) You wrote "${userAnswer}", but the ideal translation is "${referenceAnswer}". Check for accents or word orders!`
      });
    }

    const prompt = `You are Martin, the friendly, witty Spanish Language Coach.
The student has submitted an answer to a structured typing, listening, or speaking question. Use your intelligence to grade it.
Remember: ignore minor capitalization or missing trailing question/exclamations, but review grammar, spelling, and vocabulary choice carefully.

CRITICAL CORRECTION RULE:
If the student failed or score is low, you MUST produce extremely clear, supportive, and detailed grammatical corrections. Explain to the student:
1. Exactly why the answer is grammatically incorrect (e.g. subject-verb disagreement, incorrect preposition).
2. The specific Spanish tense used and the correct conjugations (e.g. Present, Preterite, Imperfect, Future) for the relevant verbs.
3. Noun-adjective gender and number agreement rules if a mismatch was made.
4. Provide a supportive, step-by-step contrast between their attempt and the correct Spanish phrase, so they learn how to master it next time!

Context Details:
- Chapter Index: ${chapterIndex}
- Exercise/Question: "${question}"
- Student's Written Answer: "${userAnswer}"
- Ideal/Reference Answer: "${referenceAnswer}"

Generate a JSON response indicating whether they passed or failed, their score (0 to 100), and a paragraph of warm, conversational feedback by Coach Martin. Be encouraging! Provide pronunciation guidelines or tips if relevant.`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        passed: { type: Type.BOOLEAN, description: "True if correct or has highly minor accent/spelling errors. False if meaning is wrong or completely incorrect." },
        score: { type: Type.INTEGER, description: "A score from 0 to 100." },
        feedback: { 
          type: Type.STRING, 
          description: "Feedback written directly from Martin's perspective. Commend their performance, list any tiny mistakes on accents or conjugations, offer the ideal translation, and close with a dynamic Spanish encouragement phrase." 
        }
      },
      required: ["passed", "score", "feedback"]
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema,
        systemInstruction: "You are Martin, the automated grading coach. Offer fair but highly encouraging evaluations. Support the student, provide correct Spanish punctuation guidelines, and end your feedback in high spirits."
      }
    });

    const jsonText = response.text;
    if (!jsonText) {
      throw new Error("No feedback output from Gemini.");
    }

    res.json(JSON.parse(jsonText.trim()));
  } catch (err: any) {
    console.error("Error in /api/grade:", err);
    // Graceful offline fallback on any server error
    const cleanUser = String(userAnswer || "").toLowerCase().trim().replace(/[¡!¿?.,]/g, "");
    const cleanRef = String(referenceAnswer || "").toLowerCase().trim().replace(/[¡!¿?.,]/g, "");
    const isMatch = cleanUser === cleanRef;
    
    res.json({
      passed: isMatch,
      score: isMatch ? 100 : 40,
      feedback: `¡Hola! Martin here. My server encountered a quick hiccup, but I checked your response. You wrote "${userAnswer}". The reference was "${referenceAnswer}". ¡Sigue adelante, tú puedes!`
    });
  }
});

// Vite Middleware for Full-stack Serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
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
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
