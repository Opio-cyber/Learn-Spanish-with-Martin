import React, { useState, useEffect, useRef } from "react";
import { 
  BookOpen, 
  CheckCircle, 
  Lock, 
  Play, 
  Volume2, 
  HelpCircle, 
  Award, 
  Flame, 
  ChevronRight, 
  ChevronDown,
  Sparkles, 
  X, 
  Check, 
  MessageSquare, 
  RotateCcw, 
  User, 
  Search, 
  BookOpenCheck,
  AlertCircle,
  HelpCircle as QuestionIcon,
  Mic,
  LogOut
} from "lucide-react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, signInWithGoogle, logOut, db } from "./firebase";
import { CHAPTERS, ChapterMeta } from "./chaptersData";
import { OFFLINE_LESSONS } from "./offlineChapters";
import { LessonData, UserProgress, QuizState } from "./types";

// Helper function to pronouce words via Web Speech API in authentic Spanish
function playSpanishVoice(text: string, speed: number = 0.9) {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    // Clean text from symbols
    const cleanText = text.replace(/[¡!¿?()\-*"']/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = "es-ES";
    utterance.rate = speed;
    window.speechSynthesis.speak(utterance);
  } else {
    console.warn("Speech Synthesis is not supported in this browser environment.");
  }
}

// Generate an automated client-side fallback lesson if backend is offline/no API key configured
function produceFallbackLesson(chapter: ChapterMeta): LessonData {
  const isNumbers = chapter.category === "Numbers";
  const isMoney = chapter.category === "Money";
  const isPhrases = chapter.category === "Phrases" || chapter.category === "Greetings";

  // Provide realistic custom lists based on category
  let explanation = `¡Hola, mi estudiante estrella! I am **Martin**, your AI Spanish tutor. Let's embark on **Chapter ${chapter.index}: ${chapter.title}** designed for your **${chapter.level}** stage.\n\n`;
  if (isNumbers) {
    explanation += `Numbers are essential for counting and bargaining. We will explore structural values, naming digits, and building conversational blocks. Memorizing simple digits allows you to confidently purchase food, identify bus routes, and give phone numbers!\n\nFor example, 'uno' is 1, 'dos' is 2, etc. Practice aloud!`;
  } else if (isMoney) {
    explanation += `Let's discuss coins and bills (**dinero**). Whether you are using Euros in Spain or Pesos in Latin America, you should know '¿Cuánto cuesta?' (How much is it?) and standard payment terms like 'es efectivo' (cash) and 'tarjeta de crédito' (credit card).`;
  } else {
    explanation += `In this lesson, we will focus on communication shortcuts and practical phrases (**frases útiles**). Speaking Spanish is about rhythm and confidence. Don't worry about being absolutely perfect yet; focused exposure and clear articulation will take you to fluency!`;
  }

  let vocabulary = [
    { spanish: "dinero", english: "money", pronunciation: "dee-neh-roh", context: "General Spanish term for cash/capital." },
    { spanish: "¿Cuánto cuesta?", english: "How much does it cost?", pronunciation: "cwan-toe cwes-tah", context: "Your ultimate survival shopping phrase!" },
    { spanish: "¡La cuenta, por favor!", english: "The bill, please!", pronunciation: "lah cwen-tah por fah-vor", context: "Polite restaurant request." },
    { spanish: "muchas gracias", english: "thank you very much", pronunciation: "moo-chahs grah-see-ahs", context: "Warm gratitude used everywhere." },
    { spanish: "¡buen viaje!", english: "have a good trip!", pronunciation: "bwen bee-ah-heh", context: "Wishing someone safe travels." }
  ];

  if (isNumbers) {
    vocabulary = [
      { spanish: "uno", english: "one", pronunciation: "oo-noh", context: "Starts any counting sequence." },
      { spanish: "cinco", english: "five", pronunciation: "seen-coh", context: "Often sounds like 'theen-coh' in Madrid." },
      { spanish: "diez", english: "ten", pronunciation: "dee-ehs", context: "Double digits base." },
      { spanish: "cincuenta", english: "fifty", pronunciation: "seen-cwen-tah", context: "Middle milestone." },
      { spanish: "cien", english: "one hundred", pronunciation: "see-en", context: "A perfect score!" }
    ];
  } else if (isMoney) {
    vocabulary = [
      { spanish: "un peso", english: "one peso", pronunciation: "oon peh-soh", context: "Currency in Mexico, Colombia & Argentina." },
      { spanish: "un euro", english: "one euro", pronunciation: "oon eh-oo-roh", context: "Currency in Spain and the EU." },
      { spanish: "un billete", english: "a bill / banknote", pronunciation: "oon bee-yeh-teh", context: "Paper cash." },
      { spanish: "suelto / cambio", english: "change / loose coins", pronunciation: "swel-toe / cahm-byoh", context: "Small coins you carry." },
      { spanish: "costar", english: "to cost", pronunciation: "cohs-tar", context: "Irregular verb to indicate value." }
    ];
  }

  return {
    title: chapter.title,
    explanation,
    vocabulary,
    numbersOrMoneyFocus: isNumbers ? "Pro Tip: Pronounce standard numbers with crisp accent on the final vowels." : "Pro Tip: 'Cambio' means change. Keep coins for vending machines!",
    multipleChoice: [
      {
        question: `How do you translate "${chapter.title}" in professional contexts?`,
        options: [
          `El capítulo de ${chapter.title}`,
          "Nada de importancia",
          "Un saludo ordinario",
          "Una comida deliciosa"
        ],
        correctIndex: 0,
        explanation: "Capítulo is the native Spanish term for chapter."
      },
      {
        question: isMoney ? "What does 'pesos' describe in Mexico?" : "Select the equivalent of 'one' inside standard counting:",
        options: isMoney ? ["Food", "The beach", "The official currency", "A train"] : ["Uno", "Dos", "Tres", "Cincuenta"],
        correctIndex: isMoney ? 2 : 0,
        explanation: isMoney ? "Pesos is the local currency." : "Uno means 1."
      },
      {
        question: "How does Coach Martin advise you to practice?",
        options: [
          "Study 10 hours a day only on Sundays",
          "Speak aloud confidently and listen to pronunciation buttons regularly",
          "Never practice speaking, just write text",
          "Hire 10 other tutors and ignore Martin"
        ],
        correctIndex: 1,
        explanation: "Martin values vocal repetition, micro-checkdowns, and daily commitment!"
      }
    ],
    structuredQuestions: [
      {
        id: `fall_${chapter.index}_1`,
        question: `Translate this word: "${vocabulary[0].english}"`,
        instruction: "Type the exact Spanish translation in lowercase.",
        referenceAnswer: vocabulary[0].spanish
      },
      {
        id: `fall_${chapter.index}_2`,
        question: `Write this phrase in Spanish: "${vocabulary[3].english}"`,
        instruction: "Pay attention to spacing or correct Spanish spelling.",
        referenceAnswer: vocabulary[3].spanish
      }
    ],
    listeningChallenge: {
      voiceMessageSpanish: isNumbers 
        ? "Tengo dos euros y tres pesos en efectivo." 
        : isMoney 
          ? "La cuenta cuesta diez euros en total." 
          : "Hola, buenos días, mi buen amigo.",
      englishTranslation: isNumbers 
        ? "I have two euros and three pesos in cash." 
        : isMoney 
          ? "The bill costs ten euros in total." 
          : "Hello, good morning, my good friend.",
      hint: "Pay careful attention to the currency words and greetings."
    },
    speakingChallenge: {
      targetSpanish: isNumbers 
        ? "Uno, dos, tres, cuatro, cinco" 
        : isMoney 
          ? "Un peso y un euro por favor" 
          : "Muchas gracias, mi amigo",
      englishMeaning: isNumbers 
        ? "One, two, three, four, five" 
        : isMoney 
          ? "One peso and one euro please" 
          : "Thank you very much, my friend",
      pronunciationPhonetic: isNumbers 
        ? "Oo-noh, dohs, trehss, cwah-troh, seen-coh" 
        : isMoney 
          ? "Oon peh-soh ee oon eh-oo-roh por fah-vor" 
          : "Moo-chahs grah-see-ahs, mee ah-mee-goh"
    }
  };
}

export default function App() {
  // Navigation & level filters
  const [selectedLevel, setSelectedLevel] = useState<string>("All");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [activeChapter, setActiveChapter] = useState<number>(1);
  
  // Game states derived from local storage
  const [userProgress, setUserProgress] = useState<UserProgress>(() => {
    const saved = localStorage.getItem("martin_spanish_progress_100");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // use default
      }
    }
    return {
      unlockedChapters: [1],
      completedChapters: {},
      streak: 3, // Start with a nice motivational streak
      lastActive: new Date().toISOString(),
      xp: 120,
    };
  });

  // Current lesson data state
  const [lessonData, setLessonData] = useState<LessonData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiErrorHint, setApiErrorHint] = useState<boolean>(false);
  
  // Quiz evaluation state
  const [selectedChoices, setSelectedChoices] = useState<Record<number, number>>({});
  const [structuredInputs, setStructuredInputs] = useState<Record<string, string>>({});
  const [gradingResults, setGradingResults] = useState<Record<string, { passed: boolean; score: number; feedback: string }>>({});
  const [isGrading, setIsGrading] = useState<boolean>(false);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [chapterFinishedData, setChapterFinishedData] = useState<{ passed: boolean; score: number; xpGained: number } | null>(null);
  const [guideOpen, setGuideOpen] = useState<boolean>(false);

  // Sound speed setting
  const [speechRate, setSpeechRate] = useState<number>(0.9);

  // New audio listening and speaking session states
  const [listeningInput, setListeningInput] = useState<string>("");
  const [speakingInput, setSpeakingInput] = useState<string>("");
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [speakingFallback, setSpeakingFallback] = useState<boolean>(false);
  const [speechSupported, setSpeechSupported] = useState<boolean>(true);

  // Martin Chat Assistant (Bonus highly interactive practice feature so they can practice conversation with Martin)
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'student' | 'martin'; text: string; time: string }>>([
    { 
      sender: 'martin', 
      text: "¡Hola! I am Martin, your absolute biggest supporter and Spanish coach! Type anything in Spanish here to practice, or ask me for tips on numbers or money. I can correct your grammar in a blink!",
      time: "15:42" 
    }
  ]);
  const [chatInput, setChatInput] = useState<string>("");
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  // Listen to Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setAuthLoading(true);
      if (firebaseUser) {
        setCurrentUser(firebaseUser);
        try {
          const userDocRef = doc(db, "users", firebaseUser.uid);
          const docSnap = await getDoc(userDocRef);
          
          if (docSnap.exists()) {
            const data = docSnap.data();
            setUserProgress({
              unlockedChapters: data.unlockedChapters || [1],
              completedChapters: data.completedChapters || {},
              streak: data.streak !== undefined ? data.streak : 3,
              lastActive: data.lastActive || new Date().toISOString(),
              xp: data.xp !== undefined ? data.xp : 120,
            });
          } else {
            // New account: initialize stats utilizing their current local progress if positive
            const initialProgress = {
              email: firebaseUser.email || "",
              unlockedChapters: userProgress.unlockedChapters || [1],
              completedChapters: userProgress.completedChapters || {},
              streak: userProgress.streak || 3,
              lastActive: new Date().toISOString(),
              xp: userProgress.xp || 120
            };
            await setDoc(userDocRef, initialProgress);
          }
        } catch (error) {
          console.error("Error reading progress from Firestore", error);
        }
      } else {
        setCurrentUser(null);
      }
      setAuthLoading(false);
    });
    
    return () => unsubscribe();
  }, []);

  // Save progress changes helper inside local storage & Google Firestore (Auto-Sync)
  useEffect(() => {
    localStorage.setItem("martin_spanish_progress_100", JSON.stringify(userProgress));
    
    if (currentUser) {
      const syncProgressToFirestore = async () => {
        try {
          const userDocRef = doc(db, "users", currentUser.uid);
          await setDoc(userDocRef, {
            email: currentUser.email || "",
            unlockedChapters: userProgress.unlockedChapters,
            completedChapters: userProgress.completedChapters,
            streak: userProgress.streak,
            lastActive: userProgress.lastActive || new Date().toISOString(),
            xp: userProgress.xp
          });
        } catch (error) {
          console.error("Failed to update progress on cloud database", error);
        }
      };
      syncProgressToFirestore();
    }
  }, [userProgress, currentUser]);

  // Read current active chapter from CHAPTERS array
  const currentMeta = CHAPTERS.find(c => c.index === activeChapter) || CHAPTERS[0];

  // Load lesson logic
  useEffect(() => {
    async function loadLesson() {
      setIsLoading(true);
      setApiErrorHint(false);
      setQuizSubmitted(false);
      setChapterFinishedData(null);
      setSelectedChoices({});
      setStructuredInputs({});
      setGradingResults({});
      setListeningInput("");
      setSpeakingInput("");
      setIsRecording(false);

      // 1. Try preconfigured offline chapters first
      if (OFFLINE_LESSONS[activeChapter]) {
        // Slow down slightly to feel realistic
        setTimeout(() => {
          setLessonData(OFFLINE_LESSONS[activeChapter]);
          setIsLoading(false);
        }, 300);
        return;
      }

      // 2. Fetch from full-stack endpoint
      try {
        const res = await fetch("/api/lesson", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(currentMeta),
        });

        if (!res.ok) {
          throw new Error("Failed to load custom chapter from backend.");
        }

        const data = await res.json();
        if (data.error === "GEMINI_API_KEY_MISSING") {
          setApiErrorHint(true);
          // Fallback immediately to high-quality interactive offline lesson
          const fallback = produceFallbackLesson(currentMeta);
          setLessonData(fallback);
        } else {
          setLessonData(data);
        }
      } catch (err) {
        console.warn("API Error, utilizing standalone offline interactive mode", err);
        const fallback = produceFallbackLesson(currentMeta);
        setLessonData(fallback);
      } finally {
        setIsLoading(false);
      }
    }
    loadLesson();
  }, [activeChapter]);

  // Scroll to bottom of practice chat
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatOpen]);

  // Handle free-form student chatting
  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = chatInput;
    setChatInput("");
    setChatMessages(prev => [...prev, { sender: 'student', text: userMsg, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    setChatLoading(true);

    try {
      // Use the grading/AI capability of Gemini via a custom instructions parameter in API if configured. Or call Gemini.
      // We can reuse the AI capability of the dynamic endpoint, let's call API lesson or simply have Martin reply!
      // To keep it fast, we can call a smart prompt or have a client fallback. Let's make a real call to get Martin's correction feedback!
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chapterIndex: activeChapter,
          question: "The student is initiating a general conversation. Correct spelling, grammar, accent marks, and recommend how to reply in professional or casual Spanish.",
          userAnswer: userMsg,
          referenceAnswer: "Any correct Spanish reply"
        })
      });

      if (!res.ok) throw new Error("Correction API failed");
      const grading = await res.json();
      
      setChatMessages(prev => [...prev, {
        sender: 'martin',
        text: grading.feedback || `¡Fantástico! You said: "${userMsg}". Keep talking and practicing. You are doing beautiful work!`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } catch (err) {
      // Friendly responsive manual chatbot responses
      setTimeout(() => {
        let martinReply = `¡Excelente esfuerzo, mi amigo! I checked your words: "${userMsg}". `;
        if (userMsg.toLowerCase().includes("hola")) {
          martinReply += "¡Hola! ¿Cómo estás hoy? Tell me what numbers or currency details you are mastering today!";
        } else if (userMsg.toLowerCase().match(/\d+/) || userMsg.toLowerCase().includes("peso") || userMsg.toLowerCase().includes("euro")) {
          martinReply += "Loving the numbers focus! Remember, 'diez' is 10, 'cincuenta' is 50, and 'un millón' is a million. In Spain, we talk in 'euros'!";
        } else {
          martinReply += "Indeed! Spanish has beautiful cadence. Continue writing and speaking aloud. ¡Vamos!";
        }
        setChatMessages(prev => [...prev, {
          sender: 'martin',
          text: martinReply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      }, 700);
    } finally {
      setChatLoading(false);
    }
  }

  // Handle single MCQ choice
  function handleSelectMCQ(qIndex: number, optionIndex: number) {
    if (quizSubmitted) return;
    setSelectedChoices(prev => ({
      ...prev,
      [qIndex]: optionIndex
    }));
  }

  // Handle text area choice
  function handleTypedInput(questionId: string, value: string) {
    if (quizSubmitted) return;
    setStructuredInputs(prev => ({
      ...prev,
      [questionId]: value
    }));
  }

  // Submit and Auto-grade Quiz
  async function handleSubmitQuiz() {
    if (isGrading || !lessonData) return;
    setIsGrading(true);

    let totalPoints = 0;
    let maxPoints = 0;
    const tempResults: Record<string, { passed: boolean; score: number; feedback: string }> = {};

    // 1. Grade multiple choice questions immediately
    lessonData.multipleChoice.forEach((mc, i) => {
      maxPoints += 100;
      const userChoice = selectedChoices[i];
      const isCorrect = userChoice === mc.correctIndex;
      if (isCorrect) {
        totalPoints += 100;
        tempResults[`mc_${i}`] = {
          passed: true,
          score: 100,
          feedback: `¡Excelente! ${mc.explanation}`
        };
      } else {
        totalPoints += 0;
        const chosenText = mc.options[userChoice] || "No answer provided";
        tempResults[`mc_${i}`] = {
          passed: false,
          score: 0,
          feedback: `Incorrect. You chose "${chosenText}". Ideal answer is: "${mc.options[mc.correctIndex]}". ${mc.explanation}`
        };
      }
    });

    // 2. Grade structured typed questions using AI Automatic Grading!
    for (const sq of lessonData.structuredQuestions) {
      maxPoints += 100;
      const usrAns = (structuredInputs[sq.id] || "").trim();
      
      if (!usrAns) {
        tempResults[sq.id] = {
          passed: false,
          score: 0,
          feedback: `No answer was written. Coach Martin recommends: "${sq.referenceAnswer}"`
        };
        continue;
      }

      try {
        const response = await fetch("/api/grade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chapterIndex: activeChapter,
            question: sq.question,
            userAnswer: usrAns,
            referenceAnswer: sq.referenceAnswer
          })
        });

        if (!response.ok) {
          throw new Error("Server feedback failed");
        }

        const gradeResponse = await response.json();
        tempResults[sq.id] = gradeResponse;
        if (gradeResponse.passed) {
          totalPoints += gradeResponse.score;
        } else {
          totalPoints += (gradeResponse.score / 2); // partial points
        }
      } catch (err) {
        // Fallback Client Grade
        const cleanUser = usrAns.toLowerCase().trim().replace(/[¡!¿?.,]/g, "");
        const cleanRef = sq.referenceAnswer.toLowerCase().trim().replace(/[¡!¿?.,]/g, "");
        const isMatch = cleanUser === cleanRef || cleanRef.includes(cleanUser);

        tempResults[sq.id] = {
          passed: isMatch,
          score: isMatch ? 100 : 30,
          feedback: isMatch 
            ? `¡Formidable! You translated "${usrAns}" correctly! Exact match to: "${sq.referenceAnswer}".` 
            : `Almost there, keep trying. You typed "${usrAns}" but Martin recommends: "${sq.referenceAnswer}".`
        };

        if (isMatch) totalPoints += 100;
        else totalPoints += 35;
      }
    }

    // 3. Grade Listening Challenge: translate Spanish voice message into English
    maxPoints += 100;
    const listenAns = listeningInput.trim();
    if (!listenAns) {
      tempResults["listeningChallenge"] = {
        passed: false,
        score: 0,
        feedback: `No listening translation submitted. The correct direct English translation of "${lessonData.listeningChallenge.voiceMessageSpanish}" is: "${lessonData.listeningChallenge.englishTranslation}"`
      };
    } else {
      try {
        const response = await fetch("/api/grade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chapterIndex: activeChapter,
            question: `In this high-focus Listening challenge, translate the spoken Spanish sentence "${lessonData.listeningChallenge.voiceMessageSpanish}" into English.`,
            userAnswer: listenAns,
            referenceAnswer: lessonData.listeningChallenge.englishTranslation
          })
        });
        if (response.ok) {
          const gradeResponse = await response.json();
          tempResults["listeningChallenge"] = gradeResponse;
          if (gradeResponse.passed) {
            totalPoints += gradeResponse.score;
          } else {
            totalPoints += Math.max(10, Math.round(gradeResponse.score / 2));
          }
        } else {
          throw new Error();
        }
      } catch (err) {
        const cleanUser = listenAns.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()¡!¿?]/g,"").trim();
        const cleanRef = lessonData.listeningChallenge.englishTranslation.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()¡!¿?]/g,"").trim();
        const isMatch = cleanUser === cleanRef || cleanRef.includes(cleanUser) || cleanUser.includes(cleanRef);
        tempResults["listeningChallenge"] = {
          passed: isMatch,
          score: isMatch ? 100 : 35,
          feedback: isMatch 
            ? `Fantastic listening translation! Exact direct match: "${lessonData.listeningChallenge.englishTranslation}"`
            : `Almost there! You translated: "${listenAns}". Coach Martin recommends translating it as: "${lessonData.listeningChallenge.englishTranslation}"`
        };
        if (isMatch) totalPoints += 100;
        else totalPoints += 35;
      }
    }

    // 4. Grade Speaking/Repetition Challenge: Speak after Coach Martin
    maxPoints += 100;
    const speakAns = speakingInput.trim();
    if (!speakAns) {
      tempResults["speakingChallenge"] = {
        passed: false,
        score: 0,
        feedback: `No speaking text recorded. Aloud, you need to say: "${lessonData.speakingChallenge.targetSpanish}"`
      };
    } else {
      try {
        const response = await fetch("/api/grade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chapterIndex: activeChapter,
            question: `In this active Speaking challenge, repeat aloud in Spanish after Martin: "${lessonData.speakingChallenge.targetSpanish}"`,
            userAnswer: speakAns,
            referenceAnswer: lessonData.speakingChallenge.targetSpanish
          })
        });
        if (response.ok) {
          const gradeResponse = await response.json();
          tempResults["speakingChallenge"] = gradeResponse;
          if (gradeResponse.passed) {
            totalPoints += gradeResponse.score;
          } else {
            totalPoints += Math.max(10, Math.round(gradeResponse.score / 2));
          }
        } else {
          throw new Error();
        }
      } catch (err) {
        const cleanUser = speakAns.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()¡!¿?]/g,"").trim();
        const cleanRef = lessonData.speakingChallenge.targetSpanish.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()¡!¿?]/g,"").trim();
        const isMatch = cleanUser === cleanRef || cleanRef.includes(cleanUser) || cleanUser.includes(cleanRef);
        tempResults["speakingChallenge"] = {
          passed: isMatch,
          score: isMatch ? 100 : 35,
          feedback: isMatch 
            ? `Your vocal pronunciation is gorgeous! Native equivalent of "${lessonData.speakingChallenge.targetSpanish}" matched offline.`
            : `Nice effort! You pronounced: "${speakAns}". Practice speaking: "${lessonData.speakingChallenge.targetSpanish}"`
        };
        if (isMatch) totalPoints += 100;
        else totalPoints += 35;
      }
    }

    const calculatedAvgScore = Math.round((totalPoints / maxPoints) * 100);
    const hasPassed = calculatedAvgScore >= 70; // Pass mark 70% as requested

    setGradingResults(tempResults);
    setQuizSubmitted(true);
    setIsGrading(false);

    // Update student credentials & unlock state
    const xpGained = hasPassed ? 80 : 20;
    
    setUserProgress(prev => {
      const updatedUnlocked = [...prev.unlockedChapters];
      const nextCh = activeChapter + 1;
      if (hasPassed && nextCh <= 100 && !updatedUnlocked.includes(nextCh)) {
        updatedUnlocked.push(nextCh);
      }

      const updatedCompleted = { ...prev.completedChapters };
      updatedCompleted[activeChapter] = {
        score: calculatedAvgScore,
        passed: hasPassed,
        date: new Date().toLocaleDateString()
      };

      return {
        ...prev,
        unlockedChapters: updatedUnlocked,
        completedChapters: updatedCompleted,
        xp: prev.xp + xpGained,
        streak: prev.streak + 1
      };
    });

    setChapterFinishedData({
      passed: hasPassed,
      score: calculatedAvgScore,
      xpGained
    });

    // Make Coach Martin speak the final verdict and motivate
    if (hasPassed) {
      playSpanishVoice("¡Felicidades! Has aprobado este examen con el setenta por ciento o más. Excelente trabajo.");
    } else {
      playSpanishVoice("No te preocupes. Vamos a revisar los errores y a intentarlo de nuevo juntos. ¡Tú puedes!");
    }
  }

  // Navigate next chapter
  function handleNextChapter() {
    if (activeChapter < 100) {
      setActiveChapter(activeChapter + 1);
    }
  }

  // Filter Chapters
  const filteredChapters = CHAPTERS.filter(ch => {
    const matchesLevel = selectedLevel === "All" || ch.level === selectedLevel;
    const matchesSearch = ch.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          ch.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          ch.index.toString() === searchTerm;
    return matchesLevel && matchesSearch;
  });

  // Clean custom feedback text from any residual asterisks dynamically
  function cleanFeedbackText(text: string) {
    if (!text) return "";
    return text.replaceAll("**", "").replaceAll("*", "").replaceAll("###", "").trim();
  }

  // Split explanation text into beautifully-presented "small bubbles" (coaching bubbles from Coach Martin) removing any double or single asterisks.
  function parseAndFormatExplanations(explanationText: string) {
    if (!explanationText) return null;
    
    // Split by paragraph lines
    const paragraphs = explanationText.split(/\n+/).map(p => p.trim()).filter(p => p.length > 0);
    
    return (
      <div className="space-y-4 mb-6" id="small-bubbles-explanations">
        {paragraphs.map((para, pIdx) => {
          let cleaned = para.replace(/^#+\s+/, "");
          
          // Separate and parse standard asterisks cleanly
          const parts = cleaned.split(/(\*\*.*?\*\*|\*.*?\*)/g);
          const renderedText = parts.map((part, index) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={index} className="font-extrabold text-[#C2410C]">{part.slice(2, -2)}</strong>;
            }
            if (part.startsWith('*') && part.endsWith('*')) {
              return <span key={index} className="text-[#EA580C] bg-[#FFF7ED] px-1.5 py-0.5 rounded font-bold text-xs inline-block">{part.slice(1, -1)}</span>;
            }
            return part;
          });

          return (
            <div key={pIdx} className="flex gap-3 items-start max-w-[92%] transition-all duration-300">
              <div className="w-8 h-8 rounded-full bg-orange-100 flex-shrink-0 border border-orange-200 overflow-hidden flex items-center justify-center shadow-xs">
                <img 
                  src="https://api.dicebear.com/7.x/notionists/svg?seed=Martin&backgroundColor=ffdfbf" 
                  alt="Martin mini" 
                  className="w-10 h-10 object-cover" 
                />
              </div>
              <div className="relative bg-[#FFFDFB] border border-orange-200/40 hover:border-orange-200/85 rounded-2xl rounded-tl-none p-3.5 shadow-sm transition-all text-left">
                {/* Micro speech bubble arrow pointing left */}
                <div className="absolute top-3 -left-1.5 w-3 h-3 bg-[#FFFDFB] border-l border-t border-orange-200/40 rotate-45 transform pointer-events-none"></div>
                <p className="leading-relaxed font-semibold text-xs md:text-sm text-slate-700 relative z-10">{renderedText}</p>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FFFDFB] flex flex-col items-center justify-center p-6" id="auth-loading-screen">
        <div className="flex flex-col items-center gap-4 text-center animate-pulse">
          <div className="relative">
            <img 
              src="https://api.dicebear.com/7.x/notionists/svg?seed=Martin&backgroundColor=ffdfbf" 
              alt="Martin Coach" 
              className="w-24 h-24 rounded-full border-4 border-orange-400 bg-[#FFEDD5] object-cover shadow-md"
            />
            <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-emerald-500 border-4 border-white"></span>
          </div>
          <div>
            <h2 className="text-xl font-black text-[#EA580C]">Loading Spanish with Martin...</h2>
            <p className="text-xs text-slate-500 font-bold mt-1">Checking secure credentials with Google...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#FFF7ED] via-[#FFFDFB] to-[#F0F9FF] flex flex-col items-center justify-center p-4" id="google-signin-required-view">
        <div className="max-w-md w-full bg-white border-2 border-orange-200/60 rounded-3xl p-8 shadow-[0_20px_50px_rgba(234,88,12,0.08)] text-center relative overflow-hidden flex flex-col gap-6">
          <div className="absolute top-0 right-0 w-32 h-32 bg-orange-100 rounded-full blur-3xl opacity-40"></div>
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-blue-100 rounded-full blur-3xl opacity-40"></div>
          
          <div className="relative mx-auto -mt-4 mb-2">
            <img 
              src="https://api.dicebear.com/7.x/notionists/svg?seed=Martin&backgroundColor=ffdfbf" 
              alt="Coach Martin" 
              className="w-28 h-28 rounded-full border-4 border-orange-400 bg-[#FFEDD5] object-cover shadow-lg hover:scale-105 transition-transform"
            />
            <span className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-emerald-500 border-4 border-white animate-bounce"></span>
          </div>

          <div>
            <span className="text-[10px] uppercase tracking-widest font-black text-orange-600 bg-orange-100/80 px-3 py-1 rounded-full border border-orange-200">
              Interactive AI Spanish Coach
            </span>
            <h1 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight mt-3">
              Spanish with <span className="text-[#EA580C]">Martin</span>
            </h1>
            <p className="text-sm font-semibold text-slate-500 leading-relaxed mt-2.5 max-w-[320px] mx-auto">
              Master numbers, money, and typical travel conversations with your personalized, highly active tutor.
            </p>
          </div>

          <div className="border-t border-slate-100 my-1"></div>

          <div className="space-y-3.5">
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full bg-[#EA580C] hover:bg-orange-600 active:scale-[0.98] text-white font-extrabold text-sm md:text-base py-3 px-4 rounded-2xl flex items-center justify-center gap-3 shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              <svg className="w-5 h-5 shrink-0 fill-current animate-pulse" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" stroke="none" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              Sign In with Google
            </button>
            <p className="text-[10px] text-slate-400 font-extrabold">
              Secure authentication powered by Firebase Google Auth. No password or verification link needed.
            </p>
          </div>

          <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100 flex items-center gap-3 text-left">
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-[#EA580C]" />
            </div>
            <div>
              <p className="text-[11px] font-black text-slate-705 text-slate-700">Autosave Connected</p>
              <p className="text-[10px] text-slate-405 text-slate-400 font-bold mt-0.5">Your streak, scores, and unlocked chapters synchronize automatically.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="vibrant-learning-hub" className="min-h-screen bg-[#F0F9FF] text-slate-800 flex flex-col font-sans">
      
      {/* Dynamic Native Compact Header */}
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-40 px-4 py-2.5 flex justify-between items-center shadow-sm h-14 select-none">
        
        {/* Left side: branding & status */}
        <div className="flex items-center gap-2.5">
          <div className="relative shrink-0">
            <img 
              src="https://api.dicebear.com/7.x/notionists/svg?seed=Martin&backgroundColor=ffdfbf" 
              alt="Martin Coach" 
              className="w-10 h-10 rounded-full border border-orange-200 bg-[#FFEDD5] object-cover"
            />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white" title="Martin is always active!"></span>
          </div>
          <div className="leading-tight">
            <h1 className="text-sm md:text-base font-black text-[#EA580C] tracking-tight flex items-center gap-1.5">
              Spanish with Martin
              <span className="hidden sm:inline text-[9px] font-extrabold bg-[#FFEDD5] text-[#EA580C] px-1.5 py-0.2 rounded-full border border-[#FED7AA]">AI PASS</span>
            </h1>
            <p className="text-[10px] text-slate-500 font-bold hidden xs:block">100 Guided Chapters • 70% to Pass</p>
          </div>
        </div>

        {/* Right side: Dropdown selector and compact indicators */}
        <div className="flex items-center gap-2">
          {/* Chapter curriculum dropdown button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setGuideOpen(!guideOpen)}
              className="bg-[#EA580C] hover:bg-orange-600 text-white font-extrabold text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer text-nowrap select-none"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Chapter {activeChapter} / 100</span>
              <span className="xs:hidden">Ch {activeChapter}</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${guideOpen ? "rotate-180" : ""}`} />
            </button>

            {/* Curriculum Guide Dropdown menu */}
            {guideOpen && (
              <div className="absolute right-0 top-full mt-2 w-[340px] xs:w-[380px] bg-white border-2 border-[#E2E8F0] rounded-2xl shadow-xl z-50 p-4 max-h-[70vh] flex flex-col gap-3 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="flex justify-between items-center border-b pb-2">
                  <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">Curriculum Guide</h3>
                  <button 
                    onClick={() => setGuideOpen(false)} 
                    className="text-[10px] font-bold text-slate-400 hover:text-red-500 px-2 py-0.5 border rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors"
                  >
                    Close
                  </button>
                </div>

                {/* Search Input */}
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-slate-400">
                    <Search className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="text"
                    placeholder="Search chapters, keywords..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 focus:border-[#F97316] outline-none rounded-lg text-xs transition-all text-slate-705"
                  />
                </div>

                {/* Level Quick Select Tabs */}
                <div className="flex gap-1 flex-wrap">
                  {["All", "Beginner", "Elementary", "Intermediate", "Advanced"].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSelectedLevel(lvl)}
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border text-nowrap transition-colors cursor-pointer ${
                        selectedLevel === lvl 
                          ? "bg-[#EA580C] text-white border-transparent" 
                          : "bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>

                {/* Chapters list */}
                <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5 max-h-[40vh] custom-scroll">
                  {filteredChapters.length === 0 ? (
                    <div className="py-6 text-center text-slate-400 text-xs font-semibold">
                      No chapters match.
                    </div>
                  ) : (
                    filteredChapters.map((ch) => {
                      const isUnlocked = userProgress.unlockedChapters.includes(ch.index);
                      const status = userProgress.completedChapters[ch.index];
                      const isActive = ch.index === activeChapter;

                      let stateColor = "border-slate-100 hover:bg-slate-50 text-slate-700";
                      if (isActive) {
                        stateColor = "border-[#F97316] bg-[#FFF7ED] text-[#9A3412] font-semibold";
                      } else if (!isUnlocked) {
                        stateColor = "border-slate-100 bg-slate-50 opacity-40 cursor-not-allowed";
                      } else if (status?.passed) {
                        stateColor = "border-emerald-100 bg-emerald-50 text-emerald-950 hover:bg-emerald-100/50";
                      }

                      return (
                        <button
                          key={ch.index}
                          type="button"
                          disabled={!isUnlocked}
                          onClick={() => {
                            setActiveChapter(ch.index);
                            setGuideOpen(false);
                          }}
                          className={`w-full text-left p-1.5 rounded-xl border flex items-center gap-2 transition-all text-xs outline-none cursor-pointer ${stateColor}`}
                        >
                          <div className="shrink-0 leading-none">
                            {status?.passed ? (
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100" />
                            ) : !isUnlocked ? (
                              <Lock className="w-3 h-3 text-slate-400" />
                            ) : (
                              <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center text-[8px] font-bold ${
                                isActive ? "border-orange-500 bg-orange-100 text-orange-700" : "border-slate-300 text-slate-500"
                              }`}>
                                {ch.index}
                              </span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1 leading-none">
                              <span className="text-[8px] uppercase font-bold text-slate-400">
                                {ch.level} • {ch.category}
                              </span>
                              {status && (
                                <span className={`text-[8px] font-bold px-1 rounded ${status.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                                  {status.score}%
                                </span>
                              )}
                            </div>
                            <h4 className="font-extrabold truncate mt-0.5 text-slate-800 leading-tight">{ch.title}</h4>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Journey footer */}
                <div className="border-t pt-2 grid grid-cols-5 gap-0.5 text-center font-bold text-[8px] text-slate-550">
                  <span className="bg-orange-50 text-orange-850 p-0.5 rounded" title="Chapters 1-20">Beg</span>
                  <span className="bg-blue-50 text-blue-800 p-0.5 rounded" title="Chapters 21-40">Elem</span>
                  <span className="bg-teal-50 text-teal-850 p-0.5 rounded" title="Chapters 41-60">Int</span>
                  <span className="bg-purple-50 text-purple-850 p-0.5 rounded" title="Chapters 61-80">Up-Int</span>
                  <span className="bg-indigo-50 text-indigo-850 p-0.5 rounded" title="Chapters 81-100">Adv</span>
                </div>
              </div>
            )}
          </div>

          {/* Streak compact indicator */}
          <div className="bg-[#FFF7ED] text-[#EA580C] px-2 py-1 md:py-1.5 rounded-xl border border-[#FED7AA] font-extrabold text-xs flex items-center gap-1 shadow-sm shrink-0">
            <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500" />
            <span className="hidden sm:inline">{userProgress.streak} Days</span>
            <span className="sm:hidden">{userProgress.streak}d</span>
          </div>

          {/* XP compact indicator */}
          <div className="bg-yellow-50 text-yellow-850 px-2 py-1 md:py-1.5 rounded-xl border border-yellow-200 font-extrabold text-xs flex items-center gap-1 shadow-sm shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
            <span>{userProgress.xp} XP</span>
          </div>

          {/* Reset progression trigger */}
          <button 
            type="button" 
            onClick={() => {
              if (confirm("Are you sure you want to reset your accomplishments and start back at Chapter 1?")) {
                setUserProgress({
                  unlockedChapters: [1],
                  completedChapters: {},
                  streak: 1,
                  lastActive: new Date().toISOString(),
                  xp: 100,
                });
                setActiveChapter(1);
              }
            }}
            title="Reset Lesson Progress"
            className="p-1 px-1.5 border border-slate-200 text-slate-400 hover:text-red-500 hover:border-red-200 rounded-lg hover:bg-red-50 transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Student Profile Pill with Google Info */}
          {currentUser && (
            <div title={`Logged in as ${currentUser.email}`} className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 px-2 py-1 rounded-xl transition-all select-none font-bold text-[10px] text-slate-650 shrink-0">
              <img 
                src={currentUser.photoURL || `https://api.dicebear.com/7.x/fun-emoji/svg?seed=${currentUser.uid}`} 
                alt="Profile" 
                className="w-4 h-4 rounded-full border border-slate-200/80 bg-orange-50 shrink-0 object-cover"
                referrerPolicy="no-referrer"
              />
              <span className="hidden xs:inline max-w-[80px] truncate">
                {currentUser.displayName || currentUser.email?.split("@")[0]}
              </span>
            </div>
          )}

          {/* Cloud Sign Out trigger */}
          {currentUser && (
            <button 
              type="button" 
              onClick={async () => {
                if (confirm("Are you sure you want to sign out? Your cloud Spanish progress will remain safe and secure in Firestore!")) {
                  await logOut();
                }
              }}
              title="Sign Out from Google"
              className="p-1 px-1.5 border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200 rounded-lg hover:bg-red-50 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Main Container Layout - Compact Centered Container for Wide Screens */}
      <div className="flex-1 max-w-[900px] w-full mx-auto p-4 md:py-6 md:px-4 space-y-6 flex flex-col">

        {/* Central Lesson Board & Evaluation Panel */}
        <main className="flex flex-col gap-6 w-full">

          {/* Dynamic feedback panel about server status */}
          {apiErrorHint && (
            <div className="bg-[#FFFBEB] border-2 border-[#FCD34D] p-4 rounded-3xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-amber-800 text-sm">Running in premium offline mode!</h4>
                <p className="text-xs text-amber-700/90 mt-1">
                  Martin's AI capabilities are ready! To unlock advanced adaptive dynamic learning, add your <code className="bg-amber-100 text-amber-800 px-1 py-0.2 rounded font-mono font-bold">GEMINI_API_KEY</code> in the **Secrets** panel in the top-right Settings cog of AI Studio. Until then, you can enjoy all 100 offline lessons seamlessly!
                </p>
              </div>
            </div>
          )}

          {/* Active Lesson Display card */}
          {isLoading ? (
            <div className="bg-white border-4 border-[#FDBA74] rounded-[32px] p-16 flex flex-col items-center justify-center gap-4 text-center shadow-md animate-pulse">
              <div className="w-16 h-16 rounded-full border-4 border-t-orange-500 border-orange-100 animate-spin"></div>
              <div>
                <h3 className="text-xl font-bold text-slate-700">Martin is compiling your lesson details...</h3>
                <p className="text-sm text-slate-400 mt-1">Syllabus validation & pronunciation audio caching</p>
              </div>
            </div>
          ) : lessonData ? (
            <div className="space-y-6">

              {/* Title Header with level progress tracker */}
              <div className="bg-white border-2 border-slate-200/80 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex gap-2 items-center mb-1">
                    <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[#EA580C] text-white">
                      Chapter {activeChapter} of 100
                    </span>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-600">
                      {currentMeta.level} level
                    </span>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                      {currentMeta.category} focus
                    </span>
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight font-display mt-2">
                    {lessonData.title}
                  </h2>
                  <p className="text-slate-500 text-sm mt-1">{currentMeta.description}</p>
                </div>

                {/* Big pronunciation prompt or interactive buttons */}
                <div className="flex items-center gap-3">
                  <div className="text-right hidden md:block">
                    <p className="text-xs text-slate-400 uppercase font-bold tracking-widest">Listen to title</p>
                    <p className="text-[11px] text-slate-500 italic mt-0.5">Click for voice guidance</p>
                  </div>
                  <button
                    onClick={() => playSpanishVoice(lessonData.title, speechRate)}
                    className="w-14 h-14 bg-[#FFEDD5] text-[#EA580C] border-2 border-[#FED7AA] hover:bg-[#FDBA74]/30 rounded-full flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-all text-slate-800"
                    title="Pronounce Chapter Title"
                  >
                    <Volume2 className="w-7 h-7" />
                  </button>
                </div>
              </div>

              {/* Martin's Explanation section */}
              <div className="bg-white border-4 border-[#FDBA74] rounded-[32px] p-6 md:p-8 shadow-[0_10px_25px_-5px_rgba(0,0,0,0.03)] relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#FFEDD5]/30 rounded-bl-full pointer-events-none -z-10"></div>
                
                <div className="flex items-start gap-4 mb-4">
                  <div className="bg-[#FED7AA] p-2 rounded-2xl shrink-0">
                    <img 
                      src="https://api.dicebear.com/7.x/notionists/svg?seed=Martin&backgroundColor=ffdfbf" 
                      alt="Martin" 
                      className="w-12 h-12 rounded-xl bg-orange-100"
                    />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-[#9A3412] uppercase tracking-wider">Coach Martin's Lesson</h4>
                    <p className="text-xs text-slate-400">Read and tap highlighted phrases below to hear me pronounce them!</p>
                  </div>
                </div>

                {parseAndFormatExplanations(lessonData.explanation)}

                {/* Speach control sliders */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/60 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500">Listen Speech Rate:</span>
                    <button 
                      onClick={() => setSpeechRate(0.6)} 
                      className={`px-2 py-0.5 text-xs font-bold rounded ${speechRate === 0.6 ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-700'}`}
                    >
                      Muy despacio (Slow)
                    </button>
                    <button 
                      onClick={() => setSpeechRate(0.9)} 
                      className={`px-2 py-0.5 text-xs font-bold rounded ${speechRate === 0.9 ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-700'}`}
                    >
                      Normal
                    </button>
                  </div>

                  {lessonData.numbersOrMoneyFocus && (
                    <div className="bg-[#FFFBEB] border border-[#FCD34D] text-[#92400E] text-xs font-semibold px-3.5 py-1.5 rounded-xl flex items-center gap-2">
                      <span className="text-sm">💡</span>
                      <span>{lessonData.numbersOrMoneyFocus}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Vocabulary Display Section with Pronunciation buttons */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="font-black text-xl text-slate-800 tracking-tight flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-[#EA580C]" />
                    Vocabulary cards
                  </h3>
                  <span className="text-xs font-bold text-slate-400">Click speaker to hear the authentic pronunciation!</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
                  {lessonData.vocabulary.map((vocab, vIndex) => (
                    <div 
                      key={vIndex}
                      className="bg-white border-2 border-slate-200/70 hover:border-[#FDBA74] rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-sm hover:translate-y-[-2px] transition-all min-h-[160px]"
                    >
                      <div>
                        <div className="flex justify-between items-start gap-1">
                          <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded-md text-slate-500">#{vIndex + 1}</span>
                          <button
                            onClick={() => playSpanishVoice(vocab.spanish, speechRate)}
                            className="p-1 px-2.5 bg-[#FFEDD5] hover:bg-[#FDBA74] text-[#EA580C] hover:text-white rounded-lg transition-colors flex items-center gap-1.5 text-xs font-black"
                            title="Hear word"
                          >
                            <Volume2 className="w-3.5 h-3.5" /> Speak
                          </button>
                        </div>
                        <h4 className="text-xl font-bold text-slate-900 tracking-tight mt-2 inline-block font-display text-emerald-800">
                          {vocab.spanish}
                        </h4>
                        <p className="text-xs text-[#EA580C] font-mono font-medium tracking-tight mt-0.5 italic">
                          Pronunciation: "{vocab.pronunciation}"
                        </p>
                        <p className="text-sm font-semibold text-slate-600 mt-1">{vocab.english}</p>
                      </div>
                      <p className="text-[10px] text-slate-400 italic mt-2 border-t pt-1 border-slate-100">{vocab.context}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Interactive Chapter End Quiz (Both MCQs and Structured) */}
              <div className="bg-white border-2 border-slate-200 rounded-[32px] p-6 md:p-8 shadow-sm space-y-8">
                
                <div className="border-b pb-4 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                  <div>
                    <h3 className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                      <Award className="w-6 h-6 text-[#EA580C]" />
                      Chapter Review Challenge
                    </h3>
                    <p className="text-sm text-slate-400 mt-0.5">Solve structured typing and multiple-choice questions below to test your knowledge.</p>
                  </div>
                  <div className="text-xs font-bold text-[#EA580C] bg-[#FFF7ED] px-4 py-1.5 rounded-full border border-[#FED7AA]">
                    70% correct required to pass
                  </div>
                </div>

                {/* Multiple choice section */}
                <div className="space-y-6">
                  <h4 className="font-extrabold text-slate-700 text-md uppercase tracking-wider flex items-center gap-2">
                    <span className="bg-orange-100 text-[#EA580C] w-6 h-6 rounded-full inline-flex items-center justify-center text-xs">A</span>
                    Multiple Choice Review
                  </h4>

                  {lessonData.multipleChoice.map((mc, mcIndex) => {
                    const selectedIdx = selectedChoices[mcIndex];
                    const questionResult = gradingResults[`mc_${mcIndex}`];

                    return (
                      <div key={mcIndex} className="bg-slate-50 border border-slate-200/60 p-5 rounded-2xl space-y-4">
                        <div className="flex items-start gap-2.5">
                          <span className="bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded text-xs mt-0.5">Q{mcIndex + 1}</span>
                          <p className="font-bold text-slate-800 text-base">{mc.question}</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {mc.options.map((opt, optIndex) => {
                            const isSelected = selectedIdx === optIndex;
                            let btnStyle = "border-slate-200 hover:border-[#F97316] hover:bg-[#FFF7ED] text-slate-700 bg-white";
                            
                            if (isSelected) {
                              btnStyle = "border-[#F97316] bg-[#F97316] text-white";
                            }

                            // Show grading visual assists if submitted
                            if (quizSubmitted) {
                              const isCorrectOption = optIndex === mc.correctIndex;
                              if (isCorrectOption) {
                                btnStyle = "border-emerald-500 bg-emerald-500 text-white";
                              } else if (isSelected && !isCorrectOption) {
                                btnStyle = "border-red-500 bg-red-500 text-white";
                              } else {
                                btnStyle = "border-slate-200 bg-slate-50 text-slate-400 pointer-events-none opacity-50";
                              }
                            }

                            return (
                              <button
                                key={optIndex}
                                disabled={quizSubmitted}
                                onClick={() => handleSelectMCQ(mcIndex, optIndex)}
                                className={`text-left p-3.5 rounded-xl border-2 transition-all text-sm font-semibold flex justify-between items-center ${btnStyle}`}
                              >
                                <span>{opt}</span>
                                {quizSubmitted && optIndex === mc.correctIndex && (
                                  <span className="text-white text-xs bg-emerald-600 px-2 py-0.5 rounded font-black">CORRECT</span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {/* Speech Pronunciation assistant for question sentence */}
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => playSpanishVoice(mc.question, speechRate)}
                            className="text-xs text-slate-500 hover:text-[#EA580C] font-semibold flex items-center gap-1 mt-1"
                          >
                            <Volume2 className="w-3.5 h-3.5" /> Pronounce question
                          </button>

                          {quizSubmitted && questionResult && (
                            <p className="text-xs text-slate-500 font-medium italic">
                              💡 {questionResult.feedback}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Structured typing questions section */}
                <div className="space-y-6 pt-2">
                  <h4 className="font-extrabold text-slate-700 text-md uppercase tracking-wider flex items-center gap-2">
                    <span className="bg-orange-100 text-[#EA580C] w-6 h-6 rounded-full inline-flex items-center justify-center text-xs">B</span>
                    Structured Typing & Translation Challenges
                  </h4>

                  {lessonData.structuredQuestions.map((sq, sqIndex) => {
                    const enteredText = structuredInputs[sq.id] || "";
                    const result = gradingResults[sq.id];

                    return (
                      <div key={sqIndex} className="bg-slate-50 border border-slate-200/60 p-5 rounded-2xl space-y-4">
                        <div>
                          <span className="text-xs font-extrabold text-[#EA580C] uppercase tracking-wider block mb-0.5">
                            {sq.instruction}
                          </span>
                          <p className="font-bold text-slate-800 text-base">{sq.question}</p>
                        </div>

                        <div className="space-y-2">
                          <input
                            type="text"
                            disabled={quizSubmitted}
                            value={enteredText}
                            onChange={(e) => handleTypedInput(sq.id, e.target.value)}
                            placeholder="Escribe en español... (Type in Spanish)"
                            className={`w-full p-3.5 border-2 rounded-xl outline-none text-base font-semibold transition-all ${
                              quizSubmitted 
                                ? result?.passed 
                                  ? "border-emerald-500 bg-emerald-50/50 text-emerald-900" 
                                  : "border-red-300 bg-red-50/50 text-red-900"
                                : "border-slate-200 focus:border-[#F97316] bg-white text-slate-800"
                            }`}
                          />
                          <p className="text-[10px] text-slate-400">
                            Martin's AI automatic grader is case-insensitive and forgives mild accent typos, but demands proper Spanish.
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-4">
                          {/* Audio playback buttons for questions or reference answers */}
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => playSpanishVoice(sq.question, speechRate)}
                              className="text-xs bg-slate-200 hover:bg-[#FFEDD5] text-slate-600 hover:text-[#EA580C] px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 transition-colors"
                            >
                              <Volume2 className="w-3.5 h-3.5" /> Speak Challenge
                            </button>
                            {enteredText && (
                              <button
                                type="button"
                                onClick={() => playSpanishVoice(enteredText, speechRate)}
                                className="text-xs bg-slate-200 hover:bg-[#FFEDD5] text-slate-600 hover:text-[#EA580C] px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 transition-colors"
                              >
                                <Volume2 className="w-3.5 h-3.5" /> Hear Your Answer
                              </button>
                            )}
                          </div>

                          {quizSubmitted && (
                            <button
                              type="button"
                              onClick={() => playSpanishVoice(sq.referenceAnswer, speechRate)}
                              className="text-xs text-emerald-700 bg-emerald-100 border border-emerald-200 rounded-lg px-2 py-1 font-bold flex items-center gap-1 hover:bg-emerald-200 transition-colors"
                            >
                              <Volume2 className="w-3.5 h-3.5" /> Hear Ideal Spanish
                            </button>
                          )}
                        </div>

                        {/* AI response block */}
                        {quizSubmitted && result && (
                          <div className={`p-4 rounded-xl border-2 text-sm ${
                            result.passed ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-800"
                          }`}>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-mono text-xs px-2 py-0.5 rounded bg-white font-bold border">
                                Automatic Grade: {result.score} / 100
                              </span>
                              <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                                result.passed ? "bg-emerald-200 text-emerald-900" : "bg-red-200 text-red-900"
                              }`}>
                                {result.passed ? "Passed" : "Flagged for practice"}
                              </span>
                            </div>
                            <div className="flex items-start gap-2 mt-1.5">
                              <img 
                                src="https://api.dicebear.com/7.x/notionists/svg?seed=Martin&backgroundColor=ffdfbf" 
                                alt="Martin" 
                                className="w-8 h-8 rounded bg-orange-100 shrink-0"
                              />
                              <p className="font-semibold">{result.feedback}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Chapter Review Challenges: C (Listening) and D (Speaking) */}
                
                {/* Listening voice message section */}
                <div className="space-y-6 pt-4 border-t border-slate-100">
                  <h4 className="font-extrabold text-[#EA580C] text-md uppercase tracking-wider flex items-center gap-2">
                    <span className="bg-[#FFF7ED] text-[#EA580C] w-6.5 h-6.5 rounded-full inline-flex items-center justify-center text-xs font-black">C</span>
                    Voice Message Listening Challenge (Translate to Pass)
                  </h4>
                  <div className="bg-slate-50 border border-slate-200/60 p-5 rounded-2xl space-y-4">
                    <div className="bg-white p-4 rounded-xl border border-dashed border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-[#FFEDD5] rounded-full flex items-center justify-center text-[#EA580C]">
                          <Mic className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">Martin's Voice Message</p>
                          <p className="text-xs text-slate-400">Translate what Coach Martin is saying in Spanish to pass!</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => playSpanishVoice(lessonData.listeningChallenge.voiceMessageSpanish, speechRate)}
                          className="bg-[#EA580C] hover:bg-orange-600 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-sm transition-transform active:scale-95 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" /> Listen (Spanish)
                        </button>
                        <button
                          type="button"
                          onClick={() => playSpanishVoice(lessonData.listeningChallenge.voiceMessageSpanish, 0.65)}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-705 font-bold text-xs px-3 py-2 rounded-xl flex items-center gap-1 transition-transform active:scale-95 cursor-pointer"
                        >
                          🐢 Slow
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[#EA580C] uppercase tracking-wider block">
                        Translate to English:
                      </label>
                      <input
                        type="text"
                        disabled={quizSubmitted}
                        value={listeningInput}
                        onChange={(e) => setListeningInput(e.target.value)}
                        placeholder="Type the translated message in English..."
                        className={`w-full p-3.5 border-2 rounded-xl outline-none text-base font-semibold transition-all ${
                          quizSubmitted 
                            ? gradingResults["listeningChallenge"]?.passed 
                              ? "border-emerald-500 bg-emerald-50/50 text-emerald-950" 
                              : "border-red-300 bg-red-50/50 text-red-950"
                            : "border-slate-200 focus:border-[#F97316] bg-white text-slate-800"
                        }`}
                      />
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] text-slate-500 italic">
                          💡 Hint: {lessonData.listeningChallenge.hint}
                        </p>
                      </div>
                    </div>

                    {quizSubmitted && gradingResults["listeningChallenge"] && (
                      <div className={`p-4 rounded-xl border-2 text-sm ${
                        gradingResults["listeningChallenge"].passed ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-800"
                      }`}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-white font-bold border">
                            Listen Grade: {gradingResults["listeningChallenge"].score} / 100
                          </span>
                          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                            gradingResults["listeningChallenge"].passed ? "bg-emerald-200 text-emerald-900" : "bg-red-200 text-red-900"
                          }`}>
                            {gradingResults["listeningChallenge"].passed ? "Passed" : "Flagged for practice"}
                          </span>
                        </div>
                        <div className="mt-2 space-y-1">
                          <p className="text-sm">
                            <strong>Original Spoken:</strong> "{lessonData.listeningChallenge.voiceMessageSpanish}"
                          </p>
                          <p className="text-sm">
                            <strong>Ideal Translation:</strong> "{lessonData.listeningChallenge.englishTranslation}"
                          </p>
                        </div>
                        <div className="mt-3 flex gap-2.5 items-start bg-white/80 p-3 rounded-xl border border-red-100/60">
                          <img 
                            src="https://api.dicebear.com/7.x/notionists/svg?seed=Martin&backgroundColor=ffdfbf" 
                            alt="MartinCoach" 
                            className="w-7 h-7 rounded-full bg-orange-100 border shrink-0 object-cover"
                          />
                          <div>
                            <p className="text-[9px] text-[#C2410C] font-black uppercase tracking-wider">Martin's Correction Advice:</p>
                            <p className="text-xs font-semibold text-slate-700 leading-relaxed mt-0.5">{cleanFeedbackText(gradingResults["listeningChallenge"].feedback)}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Speaking Repetition section */}
                <div className="space-y-6 pt-4 border-t border-slate-100">
                  <h4 className="font-extrabold text-[#EA580C] text-md uppercase tracking-wider flex items-center gap-2">
                    <span className="bg-[#FFF7ED] text-[#EA580C] w-6.5 h-6.5 rounded-full inline-flex items-center justify-center text-xs font-black">D</span>
                    Active Speaking Challenge (Speak Loudly)
                  </h4>
                  <div className="bg-slate-50 border border-slate-200/60 p-5 rounded-2xl space-y-4">
                    <div className="bg-white p-4 rounded-xl border border-dashed border-slate-200 space-y-3">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                          <span className="text-xs font-bold text-slate-400">Target Spanish phrase:</span>
                          <h5 className="text-xl font-black text-emerald-800 font-display tracking-tight mt-0.5">
                            {lessonData.speakingChallenge.targetSpanish}
                          </h5>
                          <p className="text-xs text-slate-500 font-medium">Pronounced: "{lessonData.speakingChallenge.pronunciationPhonetic}"</p>
                          <p className="text-xs text-slate-400 mt-1 italic">Meaning: "{lessonData.speakingChallenge.englishMeaning}"</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => playSpanishVoice(lessonData.speakingChallenge.targetSpanish, speechRate)}
                          className="p-2.5 px-3.5 bg-[#FFEDD5] hover:bg-[#FDBA74] text-[#EA580C] hover:text-white rounded-xl transition-all font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" /> Listen to Martin
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-[#EA580C] uppercase tracking-wider">
                          Your Recorded Speech translation:
                        </span>
                        <button
                          type="button"
                          onClick={() => setSpeakingFallback(!speakingFallback)}
                          className="text-[11px] text-slate-550 underline hover:text-[#EA580C] font-semibold"
                        >
                          {speakingFallback ? "🎤 Toggle Speech Recognition" : "⌨️ Type text manually fallback"}
                        </button>
                      </div>

                      {!speakingFallback ? (
                        <div className="flex flex-col items-center justify-center p-6 bg-white rounded-2xl border-2 border-slate-200 gap-3">
                          <button
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() => {
                              if (isRecording) {
                                setIsRecording(false);
                              } else {
                                if (typeof window !== "undefined") {
                                  const Speech = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
                                  if (!Speech) {
                                    setSpeechSupported(false);
                                    setSpeakingFallback(true);
                                    return;
                                  }
                                  const recognition = new Speech();
                                  recognition.lang = "es-ES";
                                  recognition.interimResults = false;
                                  recognition.onstart = () => setIsRecording(true);
                                  recognition.onend = () => setIsRecording(false);
                                  recognition.onerror = () => {
                                    setIsRecording(false);
                                    setSpeakingFallback(true);
                                  };
                                  recognition.onresult = (event: any) => {
                                    const transcript = event.results[0][0].transcript;
                                    setSpeakingInput(transcript);
                                  };
                                  recognition.start();
                                }
                              }
                            }}
                            className={`w-16 h-16 rounded-full flex items-center justify-center shadow-md border-4 transition-all cursor-pointer ${
                              isRecording 
                                ? "bg-red-500 border-red-350 text-white animate-pulse" 
                                : "bg-[#EA580C] border-orange-200 text-white hover:bg-orange-600 hover:scale-105"
                            }`}
                          >
                            {isRecording ? <X className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                          </button>
                          
                          <p className="text-xs text-slate-550 font-extrabold text-center">
                            {isRecording ? "Listening closely... Go ahead, say it in Spanish!" : "Click microphone icon to speak aloud!"}
                          </p>

                          {speakingInput && (
                            <div className="w-full text-center bg-emerald-50 text-emerald-990 border border-emerald-100 p-2.5 px-3 rounded-xl mt-1">
                              <p className="text-[10px] uppercase font-mono font-black text-emerald-700">Martin's audio receiver heard:</p>
                              <p className="text-base font-black italic">"{speakingInput}"</p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <input
                            type="text"
                            disabled={quizSubmitted}
                            value={speakingInput}
                            onChange={(e) => setSpeakingInput(e.target.value)}
                            placeholder="Type exactly what you would speak aloud in Spanish..."
                            className={`w-full p-3.5 border-2 rounded-xl outline-none text-base font-semibold transition-all ${
                              quizSubmitted 
                                ? gradingResults["speakingChallenge"]?.passed 
                                  ? "border-emerald-500 bg-emerald-50/50 text-emerald-950" 
                                  : "border-red-300 bg-red-50/50 text-red-950"
                                : "border-slate-100 focus:border-[#F97316] bg-white text-slate-800"
                            }`}
                          />
                          <p className="text-[10px] text-slate-400">Manual Entry Option: Perfect if the environment microphone is physically busy or restricted.</p>
                        </div>
                      )}
                    </div>

                    {quizSubmitted && gradingResults["speakingChallenge"] && (
                      <div className={`p-4 rounded-xl border-2 text-sm ${
                        gradingResults["speakingChallenge"].passed ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-800"
                      }`}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-white font-bold border">
                            Speaking Grade: {gradingResults["speakingChallenge"].score} / 100
                          </span>
                          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                            gradingResults["speakingChallenge"].passed ? "bg-emerald-200 text-emerald-900" : "bg-red-200 text-red-900"
                          }`}>
                            {gradingResults["speakingChallenge"].passed ? "Passed" : "Flagged for practice"}
                          </span>
                        </div>
                        <div className="mt-2 text-sm">
                          <p>
                            <strong>Your Spoken Text:</strong> "{speakingInput || "(No recording parsed)"}"
                          </p>
                          <p>
                            <strong>Target Phrase:</strong> "{lessonData.speakingChallenge.targetSpanish}"
                          </p>
                        </div>
                        <div className="mt-3 flex gap-2.5 items-start bg-white/80 p-3 rounded-xl border border-red-100/60">
                          <img 
                            src="https://api.dicebear.com/7.x/notionists/svg?seed=Martin&backgroundColor=ffdfbf" 
                            alt="MartinCoach" 
                            className="w-7 h-7 rounded-full bg-orange-100 border shrink-0 object-cover"
                          />
                          <div>
                            <p className="text-[9px] text-[#C2410C] font-black uppercase tracking-wider">Martin's Pronunciation Advice:</p>
                            <p className="text-xs font-semibold text-slate-700 leading-relaxed mt-0.5">{cleanFeedbackText(gradingResults["speakingChallenge"].feedback)}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* customized interactive failure sheet corrections to show after someone fails */}
                {quizSubmitted && chapterFinishedData && !chapterFinishedData.passed && (
                  <div className="p-6 bg-red-50/90 rounded-3xl border-2 border-red-200 space-y-4 pt-5">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-red-150 text-red-600 rounded-full flex items-center justify-center shrink-0 border border-red-200">
                        <AlertCircle className="w-6 h-6 text-red-500" />
                      </div>
                      <div>
                        <h4 className="text-lg font-black text-red-900 tracking-tight">Martin's Custom Correction Desk</h4>
                        <p className="text-xs text-slate-600 font-medium">
                          You achieved a score of <strong>{chapterFinishedData.score}%</strong>. A minimum score of <strong>70%</strong> is required to pass to the next stage. Read these helpful customized explanations carefully to master your mistakes:
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4 pt-2">
                      {/* MCQ Corrections */}
                      {lessonData.multipleChoice.map((mc, idx) => {
                        const mcResult = gradingResults[`mc_${idx}`];
                        if (mcResult && !mcResult.passed) {
                          return (
                            <div key={`corr_mc_${idx}`} className="bg-white p-4.5 rounded-2xl text-xs space-y-2 border border-red-101 shadow-sm">
                              <span className="font-mono bg-red-50 text-red-700 px-2 py-0.5 rounded font-black uppercase text-[9px] tracking-wide inline-block">Multiple Choice Q{idx+1} Mistake</span>
                              <p className="font-bold text-slate-800 text-sm">Question: "{mc.question}"</p>
                              <p className="text-slate-600 text-sm">You selected: <span className="line-through text-red-550 font-bold">{mc.options[selectedChoices[idx]] || "(No answer chosen)"}</span></p>
                              <p className="text-emerald-850 text-sm font-bold">Ideal explanation answer: "{mc.options[mc.correctIndex]}"</p>
                              <p className="text-slate-500 italic pt-1 text-xs">{cleanFeedbackText(mcResult.feedback)}</p>
                            </div>
                          );
                        }
                        return null;
                      })}

                      {/* Structured Corrections */}
                      {lessonData.structuredQuestions.map((sq, idx) => {
                        const result = gradingResults[sq.id];
                        if (result && !result.passed) {
                          return (
                            <div key={`corr_sq_${idx}`} className="bg-white p-4.5 rounded-2xl text-xs space-y-2 border border-red-101 shadow-sm">
                              <span className="font-mono bg-red-50 text-red-700 px-2 py-0.5 rounded font-black uppercase text-[9px] tracking-wide inline-block">Structured Typing Mistake</span>
                              <p className="font-bold text-slate-800 text-sm font-display">Exercise: "{sq.question}"</p>
                              <p className="text-slate-605 text-sm">You typed: <span className="line-through text-red-550 font-bold">"{structuredInputs[sq.id] || "(Nothing written)"}"</span></p>
                              <p className="text-emerald-850 font-bold text-sm">Correct translation recommendation: "{sq.referenceAnswer}"</p>
                              <p className="text-[#9A3412] font-black pt-1 text-[10px] uppercase tracking-wide">Martin's Grammar Corrections & Conjugation rules:</p>
                              <p className="text-slate-600 text-xs whitespace-pre-line leading-relaxed italic bg-[#FFFDFB] p-2.5 rounded-xl border border-orange-100 font-semibold shadow-xs">
                                {cleanFeedbackText(result.feedback)}
                              </p>
                            </div>
                          );
                        }
                        return null;
                      })}

                      {/* Listening Translation Corrections */}
                      {(() => {
                        const listenResult = gradingResults["listeningChallenge"];
                        if (listenResult && !listenResult.passed) {
                          return (
                            <div className="bg-white p-4.5 rounded-2xl text-xs space-y-2 border border-red-101 shadow-sm">
                              <span className="font-mono bg-red-50 text-red-700 px-2 py-0.5 rounded font-black uppercase text-[9px] tracking-wide inline-block">Listening Challenge Mistake</span>
                              <p className="font-bold text-slate-800 text-sm">Spanish Voice: "{lessonData.listeningChallenge.voiceMessageSpanish}"</p>
                              <p className="text-slate-655 text-sm">You translated to English: <span className="line-through text-red-555 font-bold">"{listeningInput || "(Nothing written)"}"</span></p>
                              <p className="text-emerald-805 font-bold text-sm">Ideal English Translation: "{lessonData.listeningChallenge.englishTranslation}"</p>
                              <p className="text-[#9A3412] font-black pt-1 text-[10px] uppercase tracking-wide">Martin's Corrections & Audio breakdown:</p>
                              <p className="text-slate-600 text-xs leading-relaxed italic bg-[#FFFDFB] p-2.5 rounded-xl border border-orange-100 font-semibold shadow-xs">{cleanFeedbackText(listenResult.feedback)}</p>
                            </div>
                          );
                        }
                        return null;
                      })()}

                      {/* Speaking challenge Corrections */}
                      {(() => {
                        const speakResult = gradingResults["speakingChallenge"];
                        if (speakResult && !speakResult.passed) {
                          return (
                            <div className="bg-white p-4.5 rounded-2xl text-xs space-y-2 border border-red-101 shadow-sm">
                              <span className="font-mono bg-red-50 text-red-700 px-2 py-0.5 rounded font-black uppercase text-[9px] tracking-wide inline-block">Active Speaking Repetition Mistake</span>
                              <p className="font-bold text-slate-800 text-sm">Target Spanish: "{lessonData.speakingChallenge.targetSpanish}"</p>
                              <p className="text-slate-655 text-sm">Your speech transcript: <span className="line-through text-red-555 font-bold">"{speakingInput || "(No audio parsed)"}"</span></p>
                              <p className="text-emerald-805 font-bold text-sm">English Meaning context: "{lessonData.speakingChallenge.englishMeaning}"</p>
                              <p className="text-[#9A3412] font-black pt-1 text-[10px] uppercase tracking-wide">Phonetic pronunciation corrections:</p>
                              <p className="text-slate-600 text-xs leading-relaxed italic bg-[#FFFDFB] p-2.5 rounded-xl border border-orange-100 font-semibold shadow-xs">{cleanFeedbackText(speakResult.feedback)}</p>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </div>
                )}

                {/* Grade and submit section */}
                <div className="border-t pt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
                  <div>
                    {!quizSubmitted ? (
                      <p className="text-sm text-slate-400">Please answer all review questions. Submit to automatically grade.</p>
                    ) : (
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-white text-lg ${
                          chapterFinishedData?.passed ? "bg-emerald-500" : "bg-[#EA580C]"
                        }`}>
                          {chapterFinishedData?.score}%
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-800">
                            {chapterFinishedData?.passed ? "Passed the Chapter Verification!" : "Below required pass percentage"}
                          </h4>
                          <p className="text-xs text-slate-400">Awarded +{chapterFinishedData?.xpGained} XP</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    {quizSubmitted ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setQuizSubmitted(false);
                            setSelectedChoices({});
                            setStructuredInputs({});
                            setGradingResults({});
                            setChapterFinishedData(null);
                          }}
                          className="flex-1 sm:flex-none border-2 border-slate-200 text-slate-600 font-bold px-6 py-3 rounded-2xl hover:bg-slate-50 transition-colors pointer-events-auto"
                        >
                          Try Again
                        </button>
                        {chapterFinishedData?.passed && activeChapter < 100 && (
                          <button
                            type="button"
                            onClick={handleNextChapter}
                            className="flex-1 sm:flex-none bg-emerald-500 text-white font-black px-8 py-3 rounded-2xl hover:bg-emerald-600 transition-transform active:scale-95 shadow-md flex items-center justify-center gap-2"
                          >
                            Go Next Chapter <ChevronRight className="w-5 h-5" />
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={isGrading}
                        onClick={handleSubmitQuiz}
                        className="w-full sm:w-auto bg-[#EA580C] text-white font-extrabold px-10 py-4 rounded-2xl hover:bg-orange-600 transition-all active:scale-95 shadow-lg flex items-center justify-center gap-2"
                      >
                        {isGrading ? (
                          <>Evaluating with AI Automatic Grader...</>
                        ) : (
                          <>Submit & Grade with AI Coach</>
                        )}
                      </button>
                    )}
                  </div>
                </div>

              </div>

            </div>
          ) : (
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-12 text-center text-slate-400 shadow-sm">
              Failed to display lesson structure. Please choose another chapter from the Curriculum Guide.
            </div>
          )}
        </main>
      </div>

      {/* Floating Interactive "Ask Coach Martin" Chat Drawer Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setChatOpen(!chatOpen)}
          className={`flex items-center gap-2.5 p-4 rounded-full shadow-xl text-white font-bold transition-all transform hover:scale-105 active:scale-95 ${
            chatOpen ? "bg-red-500" : "bg-[#EA580C]"
          }`}
        >
          {chatOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
          <span className="hidden md:inline">Practice Chat with Martin</span>
        </button>

        {chatOpen && (
          <div className="absolute bottom-16 right-0 w-80 md:w-96 bg-white border-4 border-[#FDBA74] rounded-[32px] overflow-hidden shadow-2xl flex flex-col h-[500px]">
            {/* Header */}
            <div className="bg-[#FFF7ED] border-b-2 border-[#FED7AA] p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img 
                  src="https://api.dicebear.com/7.x/notionists/svg?seed=Martin&backgroundColor=ffdfbf" 
                  alt="Martin avatar" 
                  className="w-10 h-10 rounded-full border bg-[#FED7AA]"
                />
                <div>
                  <h4 className="font-extrabold text-sm text-[#9A3412]">Coach Martin Chat</h4>
                  <p className="text-[10px] text-slate-400">Instant accent & text feedback</p>
                </div>
              </div>
              <button 
                onClick={() => setChatOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Message window */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#F8FAFC] custom-scroll">
              {chatMessages.map((msg, index) => {
                const isUser = msg.sender === "student";
                return (
                  <div key={index} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <div className={`p-3 max-w-[85%] rounded-2xl text-sm ${
                      isUser 
                        ? 'bg-[#EA580C] text-white rounded-br-none' 
                        : 'bg-white text-slate-700 border border-slate-200 rounded-bl-none shadow-sm'
                    }`}>
                      <p className="whitespace-pre-line leading-relaxed font-semibold">{msg.text}</p>
                      
                      <div className="flex items-center justify-between gap-2 mt-1 px-0.5">
                        <span className={`text-[9px] ${isUser ? 'text-orange-200' : 'text-slate-400'}`}>
                          {msg.time}
                        </span>
                        {!isUser && (
                          <button
                            onClick={() => playSpanishVoice(msg.text, speechRate)}
                            className="bg-orange-50 hover:bg-orange-100 text-orange-600 p-1 rounded transition-colors"
                            title="Listen"
                          >
                            <Volume2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border rounded-2xl rounded-bl-none p-4 flex gap-1 items-center">
                    <span className="w-2 h-2 rounded-full bg-orange-400 animate-bounce"></span>
                    <span className="w-2 h-2 rounded-full bg-orange-400 animate-bounce delay-100"></span>
                    <span className="w-2 h-2 rounded-full bg-orange-400 animate-bounce delay-200"></span>
                  </div>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Input form */}
            <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-slate-100 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type here in Spanish..."
                className="flex-1 px-4 py-2 bg-slate-100 border border-slate-200 rounded-2xl outline-none text-sm font-semibold focus:border-orange-500"
              />
              <button
                type="submit"
                className="p-3.5 bg-[#EA580C] text-white hover:bg-orange-600 rounded-2xl transition-all shadow-sm flex items-center justify-center shrink-0"
              >
                <Play className="w-4 h-4 text-white" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Footer copyright */}
      <footer className="bg-white border-t-2 border-slate-200/50 mt-auto py-5 text-center text-xs text-slate-400 p-6 flex flex-col md:flex-row justify-between items-center gap-1">
        <p>© 2026 Learn Spanish with Martin. Built on modern React and Google Gemini 3.5 AI APIs.</p>
        <p>Aprende de manera interactiva con capítulos de números, dinero y conversación.</p>
      </footer>

    </div>
  );
}
