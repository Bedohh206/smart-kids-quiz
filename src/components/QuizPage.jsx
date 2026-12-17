import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Confetti from "react-confetti";
import AIChat from "./AIChat";
import LearningCompanion from "./LearningCompanion";
import ResourcesPanel from "./ResourcesPanel";
import DragDropMatch from "./DragDropMatch";
import SimulationLab from "./SimulationLab";
import { educationalResources } from "../data/educationalResources";
import useSubjectSEO from "../hooks/useSubjectSEO";
import EducationalOverview from "./EducationalOverview";

// Styles
import "./QuizPage.css";

// Analytics
import { trackQuizStart, trackQuizCompletion, trackAILesson, trackLanguageChange } from "../utils/analytics";

// Question banks
import {
  africaQuestions,
  antarcticaQuestions,
  asiaQuestions,
  australiaQuestions,
  englishQuestions,
  europeQuestions,
  mathQuestions,
  northAmericaQuestions,
  scienceQuestions,
  southAmericaQuestions,
  biologyQuestions,
  chemistryQuestions,
  geographyQuestions,
  healthQuestions,
  historyQuestions,
  computerQuestions,
  algebraQuestions,
  geometryQuestions,
  musicQuestions,
  artQuestions,
  codingQuestions,
} from "../data/index.js";

// Mascot
import mascotImg from "../assets/mascot-hero.png";

// 🌍 Order used for adventure unlocking
const CONTINENT_ORDER = [
  "africa",
  "northamerica",
  "southamerica",
  "europe",
  "asia",
  "australia",
  "antarctica",
];

const TOPIC_TRY_CHECKS = {
  chemistry: {
    prompt: "Which one is a liquid?",
    options: [
      { label: "💧 Water", correct: true },
      { label: "🪨 Rock", correct: false },
    ],
  },
  biology: {
    prompt: "Which one is a living thing?",
    options: [
      { label: "🌱 Plant", correct: true },
      { label: "🪨 Stone", correct: false },
    ],
  },
  science: {
    prompt: "Which one needs sunlight to grow?",
    options: [
      { label: "🌻 Plant", correct: true },
      { label: "🚗 Toy car", correct: false },
    ],
  },
  math: {
    prompt: "Which number is even?",
    options: [
      { label: "🔢 8", correct: true },
      { label: "🔢 5", correct: false },
    ],
  },
  english: {
    prompt: "Which word is a verb?",
    options: [
      { label: "🏃 Run", correct: true },
      { label: "🪑 Chair", correct: false },
    ],
  },
  geography: {
    prompt: "Which one is the biggest ocean?",
    options: [
      { label: "🌊 Pacific Ocean", correct: true },
      { label: "🏞️ Lake", correct: false },
    ],
  },
  health: {
    prompt: "Which choice helps keep you healthy?",
    options: [
      { label: "🍎 Fruit", correct: true },
      { label: "🍬 Too much candy", correct: false },
    ],
  },
  history: {
    prompt: "Which object belongs to the past?",
    options: [
      { label: "📜 Ancient scroll", correct: true },
      { label: "📱 Modern phone", correct: false },
    ],
  },
  computer: {
    prompt: "Which device can show a picture?",
    options: [
      { label: "🖥️ Computer", correct: true },
      { label: "🎲 Dice", correct: false },
    ],
  },
  coding: {
    prompt: "Which instruction makes a robot move?",
    options: [
      { label: "➡️ Move forward", correct: true },
      { label: "🪨 Be a rock", correct: false },
    ],
  },
};

const getTopicTryCheck = (topic) => TOPIC_TRY_CHECKS[topic] || {
  prompt: "Which choice is an example from this lesson?",
  options: [
    { label: "⭐ Correct example", correct: true },
    { label: "❌ Unrelated choice", correct: false },
  ],
};

export default function QuizPage() {
  const { continent } = useParams();
  const navigate = useNavigate();

  /* ---------------------------------------------------------
     NORMALIZE CATEGORY NAME
  --------------------------------------------------------- */
  const normalize = (str) => {
    if (!str) return "";
    return str
      .toLowerCase()
      .replace(/[^a-z]/g, "") // remove spaces, hyphens, symbols
      .replace(/s$/, ""); // maths → math, sciences → science
  };

  const key = normalize(continent);

  // Aliases (handles variants like "mathematics", "mathquestions", etc.)
  const aliasMap = {
    mathematic: "math",
    mathematics: "math",
    maths: "math",
    mathquestion: "math",
    mathquestions: "math",
  };

  const finalKey = aliasMap[key] || key;
  useSubjectSEO(finalKey);

  /* ---------------------------------------------------------
     MAP SUBJECT/CONTINENT → QUESTION SET
  --------------------------------------------------------- */
  const questionSets = {
    africa: africaQuestions,
    antarctica: antarcticaQuestions,
    asia: asiaQuestions,
    australia: australiaQuestions,
    english: englishQuestions,
    europe: europeQuestions,
    math: mathQuestions,
    northamerica: northAmericaQuestions,
    southamerica: southAmericaQuestions,
    science: scienceQuestions,
    biology: biologyQuestions,
    chemistry: chemistryQuestions,
    geography: geographyQuestions,
    health: healthQuestions,
    history: historyQuestions,
    computer: computerQuestions,
    algebra: algebraQuestions,
    geometry: geometryQuestions,
    music: musicQuestions,
    art: artQuestions,
    coding: codingQuestions,
  };

  const selectedSet = questionSets[finalKey] || null;

  // Subjects that support dual-mode (kids/advanced)
  const dualModeSubjects = ["algebra", "math", "geometry", "science", "english", "computer", "music", "art", "coding"];

  /* ---------------------------------------------------------
     STATE
  --------------------------------------------------------- */
  const [ageGroup, setAgeGroup] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("");
  const [subjectMode, setSubjectMode] = useState(""); // "kids" or "advanced" for subjects that support it

  const [questions, setQuestions] = useState([]);
  const [current, setCurrent] = useState(0);

  const [selected, setSelected] = useState("");
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);

  const [lessonMode, setLessonMode] = useState(false);
  const [playgroundMode, setPlaygroundMode] = useState(false);
  const [lessonSteps, setLessonSteps] = useState([]);
  const [lessonIndex, setLessonIndex] = useState(0);
  const [tryCompleted, setTryCompleted] = useState(false);
  const [tryChoice, setTryChoice] = useState("");
  const [tryFeedback, setTryFeedback] = useState("");
  // Conversational AI Tutor
const [chatMode, setChatMode] = useState(false);
const [chatInput, setChatInput] = useState("");
const [chatMessages, setChatMessages] = useState([]);
const [chatLoading, setChatLoading] = useState(false);
const [chatError, setChatError] = useState("");

  const [mascotMessage, setMascotMessage] = useState(
    "Hi! I'm RoboTutor — ready to help!"
  );

  const [showConfetti, setShowConfetti] = useState(false);

  // Gamification
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [stars, setStars] = useState(0);
  const [feedbackAnimation, setFeedbackAnimation] = useState("");
  const [newBadges, setNewBadges] = useState([]);

  // Translation
  const [language, setLanguage] = useState("en");
  const [translatedQuestion, setTranslatedQuestion] = useState(null);
  const [isTranslating, setIsTranslating] = useState(false);

  // Sound effects
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Avoid repeats across sessions
  const loadAvoidRepeats = () => {
    try {
      const v = localStorage.getItem('avoidRepeats');
      return v ? JSON.parse(v) : false;
    } catch { return false; }
  };
  const [avoidRepeats, setAvoidRepeats] = useState(loadAvoidRepeats());

  const seenStorageKey = (subject, level, age) => `seenQuestions:${subject}:${level}:${age}`;
  const loadSeenSet = (subject, level, age) => {
    try {
      const raw = localStorage.getItem(seenStorageKey(subject, level, age));
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(arr);
    } catch { return new Set(); }
  };
  const saveSeenSet = (subject, level, age, set) => {
    try {
      localStorage.setItem(seenStorageKey(subject, level, age), JSON.stringify(Array.from(set)));
    } catch {}
  };

  // Load stats from localStorage
  const loadStats = () => {
    try {
      const saved = localStorage.getItem('quizStats');
      return saved ? JSON.parse(saved) : {
        totalCorrect: 0,
        quizzesCompleted: 0,
        maxStreak: 0,
        perfectQuizzes: 0,
      };
    } catch { return { totalCorrect: 0, quizzesCompleted: 0, maxStreak: 0, perfectQuizzes: 0 }; }
  };

  const [stats, setStats] = useState(loadStats());

  // New feature states
  const [showResources, setShowResources] = useState(false);
  const [showDragDrop, setShowDragDrop] = useState(false);
  const [showSimulation, setShowSimulation] = useState(false);

  // Save stats
  const saveStats = (newStats) => {
    try {
      localStorage.setItem('quizStats', JSON.stringify(newStats));
      setStats(newStats);
    } catch { /* ignore */ }
  };

  const playSound = (type) => {
    if (!soundEnabled) return;
    try {
      const sounds = {
        correct: '/sounds/click.wav',
        wrong: '/sounds/click.wav',
        complete: '/sounds/backgroundMusic.wav'
      };
      const audio = new Audio(sounds[type] || sounds.correct);
      audio.volume = type === 'complete' ? 0.3 : 0.5;
      audio.play().catch(() => {});
    } catch { /* ignore */ }
  };

  /* ---------------------------------------------------------
     VOICE RECOGNITION
  --------------------------------------------------------- */
  let mic = null;
  if (typeof window !== "undefined") {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      mic = new SR();
      mic.lang = "en-US";
      mic.continuous = false;
    }
  }

  /* ---------------------------------------------------------
     TEXT-TO-SPEECH
  --------------------------------------------------------- */
  const voices = {
    en: "en-US",
    fr: "fr-FR",
    es: "es-ES",
    ar: "ar-SA",
    zh: "zh-CN",
    pt: "pt-PT",
    sw: "sw-KE",
    kr: "en-SL",
    hi: "hi-IN",
    de: "de-DE",
    it: "it-IT",
    ja: "ja-JP",
    ko: "ko-KR",
  };

  const speak = (text) => {
    if (!text) return;
    
    try {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();
      
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voices[language] || "en-US";
      u.rate = 0.9; // Slightly slower for better clarity
      u.pitch = 1.0;
      u.volume = 1.0;
      
      u.onstart = () => {
        console.log("Speech started");
      };
      
      u.onerror = (event) => {
        console.error("Speech error:", event);
        alert("Voice feature not available. Please check your browser settings.");
      };
      
      window.speechSynthesis.speak(u);
    } catch (error) {
      console.error("Speech synthesis error:", error);
      alert("Text-to-speech is not supported in this browser.");
    }
  };

  /* ---------------------------------------------------------
     TRANSLATE CURRENT QUESTION
  --------------------------------------------------------- */
  useEffect(() => {
    if (!questions.length) return;

    if (language === "en") {
      setTranslatedQuestion(null);
      return;
    }

    const translate = async () => {
      setIsTranslating(true);
      try {
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: JSON.stringify(questions[current]),
            targetLang: language,
          }),
        });

        const data = await response.json();
        if (data.translated) {
          setTranslatedQuestion(JSON.parse(data.translated));
        }
      } catch (err) {
        console.log("Translation failed");
      }
      setIsTranslating(false);
    };

    translate();
  }, [language, current, questions]);

  /* ---------------------------------------------------------
     LOAD QUESTIONS BASED ON LEVEL & AGE
  --------------------------------------------------------- */
  useEffect(() => {
    if (!selectedSet || !selectedLevel || !ageGroup) return;

    // For dual-mode subjects, prefix the level with the mode (kids_level1 or advanced_level1)
    let levelKey = selectedLevel;
    if (dualModeSubjects.includes(finalKey) && subjectMode) {
      levelKey = `${subjectMode}_${selectedLevel}`;
    }

    const base = selectedSet[levelKey];

    if (!Array.isArray(base)) {
      setQuestions([]);
      return;
    }

    const filtered = base.filter((q) => !q.age || q.age === ageGroup);

    const cleanPrefix = (s) =>
      String(s)
        .replace(/^[A-Za-z\s-]*(?:Easy|Medium|Hard)?\s*#\d+:\s*/i, "")
        .trim()
        .toLowerCase();
    const shuffleArr = (arr) => [...arr].sort(() => Math.random() - 0.5);

    const transform = (arr) => {
      const seen = new Set();
      const unique = [];
      const sessionSeen = avoidRepeats ? loadSeenSet(finalKey, selectedLevel, ageGroup) : new Set();
      for (const item of arr) {
        const key = cleanPrefix(item.q);
        if (!seen.has(key) && (!avoidRepeats || !sessionSeen.has(key))) {
          seen.add(key);
          const opts = Array.isArray(item.options) ? [...item.options] : [];
          if (!opts.includes(item.a)) opts.unshift(item.a);
          const uniqOpts = Array.from(new Set(opts));
          const shuffledOpts = shuffleArr(uniqOpts);
          unique.push({ ...item, options: shuffledOpts });
        }
      }
      // If filtering removed too many, allow fallback by ignoring repeats to ensure we have content
      if (unique.length < 10 && avoidRepeats) {
        for (const item of arr) {
          const key = cleanPrefix(item.q);
          if (!seen.has(key)) {
            seen.add(key);
            const opts = Array.isArray(item.options) ? [...item.options] : [];
            if (!opts.includes(item.a)) opts.unshift(item.a);
            const uniqOpts = Array.from(new Set(opts));
            const shuffledOpts = shuffleArr(uniqOpts);
            unique.push({ ...item, options: shuffledOpts });
          }
          if (unique.length >= 10) break;
        }
      }
      return shuffleArr(unique);
    };

    setQuestions(transform(filtered));
    setCurrent(0);
    setSelected("");
    setShowResult(false);
    setShowConfetti(false);
    setScore(0);
    
    // Track quiz start
    if (filtered.length > 0) {
      trackQuizStart(finalKey, selectedLevel);
    }
  }, [selectedLevel, ageGroup, selectedSet, subjectMode, finalKey]);

  /* ---------------------------------------------------------
     ADVENTURE PROGRESS (XP, LEVELS, BADGES, UNLOCKS)
  --------------------------------------------------------- */
  const updateAdventureProgress = () => {
    if (!questions.length) return;

    const storageKey = "smartKidsProgress";
    const raw = localStorage.getItem(storageKey);
    const data = raw
      ? JSON.parse(raw)
      : { xp: 0, level: 1, continents: {}, subjects: {} };

    const id = finalKey;
    const isContinent = CONTINENT_ORDER.includes(id);

    // XP: e.g. 5 XP per question answered
    const earnedXP = questions.length * 5;
    data.xp += earnedXP;

    // Simple level system: every 100 XP = +1 level
    data.level = 1 + Math.floor(data.xp / 100);

    if (isContinent) {
      if (!data.continents[id]) {
        data.continents[id] = { answered: 0, badgeUnlocked: false };
      }
      data.continents[id].answered += questions.length;

      // 🎖 Badge when they answer at least 20 questions for that continent
      if (data.continents[id].answered >= 20) {
        data.continents[id].badgeUnlocked = true;
      }

      // 🔓 Unlock next continent in sequence
      const unlockedRaw = localStorage.getItem("unlockedContinents");
      const unlockedList = unlockedRaw
        ? JSON.parse(unlockedRaw)
        : ["africa"];

      // Ensure current is unlocked
      if (!unlockedList.includes(id)) {
        unlockedList.push(id);
      }

      const currentIndex = CONTINENT_ORDER.indexOf(id);
      const nextId =
        currentIndex >= 0 ? CONTINENT_ORDER[currentIndex + 1] : null;

      if (nextId && !unlockedList.includes(nextId)) {
        unlockedList.push(nextId);
      }

      localStorage.setItem(
        "unlockedContinents",
        JSON.stringify(unlockedList)
      );
    } else {
      // Subject progress
      if (!data.subjects[id]) {
        data.subjects[id] = { answered: 0, badgeUnlocked: false };
      }
      data.subjects[id].answered += questions.length;

      // 🎖 Badge when they answer at least 30 questions for that subject
      if (data.subjects[id].answered >= 30) {
        data.subjects[id].badgeUnlocked = true;
      }
    }

    localStorage.setItem(storageKey, JSON.stringify(data));
  };

  // Run once when results screen is shown
  useEffect(() => {
    if (showResult) {
      updateAdventureProgress();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showResult]);

  /* ---------------------------------------------------------
     HANDLE ANSWER CLICK
  --------------------------------------------------------- */
  const handleAnswer = (option) => {
    const q = translatedQuestion || questions[current];
    if (!q) return;

    setSelected(option);
    const isCorrect = option === q.a;

    // Mark question as seen for no-repeats mode
    try {
      const keyNorm = String(q.q).replace(/^[A-Za-z\s-]*(?:Easy|Medium|Hard)?\s*#\d+:\s*/i, "").trim().toLowerCase();
      const setSeen = loadSeenSet(finalKey, selectedLevel, ageGroup);
      setSeen.add(keyNorm);
      saveSeenSet(finalKey, selectedLevel, ageGroup, setSeen);
    } catch {}

    if (isCorrect) {
      setScore((s) => s + 1);
      const newStreak = streak + 1;
      setStreak(newStreak);
      if (newStreak > maxStreak) setMaxStreak(newStreak);
      
      playSound('correct');
      setFeedbackAnimation('correct-pulse');
      
      const messages = [
        "Correct! You are amazing! 🎉",
        "Brilliant! Keep it up! ⭐",
        "Perfect! You're on fire! 🔥",
        "Awesome work! 💪",
        "Excellent! You're a star! 🌟"
      ];
      setMascotMessage(messages[Math.floor(Math.random() * messages.length)]);
      
      // Update stats
      const newStats = { ...stats, totalCorrect: stats.totalCorrect + 1 };
      if (newStreak > stats.maxStreak) newStats.maxStreak = newStreak;
      saveStats(newStats);
    } else {
      setStreak(0);
      playSound('wrong');
      setFeedbackAnimation('wrong-shake');
      setMascotMessage("Oops, try again! 😊");
    }

    setTimeout(() => {
      setFeedbackAnimation("");
      if (current + 1 < questions.length) {
        setCurrent((c) => c + 1);
        setSelected("");
      } else {
        const finalScore = isCorrect ? score + 1 : score;
        const percentage = (finalScore / questions.length) * 100;
        const earnedStars = percentage >= 90 ? 3 : percentage >= 70 ? 2 : percentage >= 50 ? 1 : 0;
        setStars(earnedStars);
        
        const isPerfect = finalScore === questions.length;
        const updatedStats = {
          ...stats,
          totalCorrect: stats.totalCorrect + (isCorrect ? 1 : 0),
          quizzesCompleted: stats.quizzesCompleted + 1,
          perfectQuizzes: stats.perfectQuizzes + (isPerfect ? 1 : 0),
          maxStreak: Math.max(stats.maxStreak, maxStreak)
        };
        saveStats(updatedStats);
        
        // Track quiz completion
        trackQuizCompletion(finalKey, selectedLevel, finalScore, questions.length);
        
        playSound('complete');
        setShowConfetti(true);
        setShowResult(true);
      }
    }, 700);
  };

  /* ---------------------------------------------------------
     VOICE ANSWER
  --------------------------------------------------------- */
  const handleVoiceAnswer = () => {
    if (!mic) return alert("Voice recognition not supported in this browser.");

    const correct = questions[current]?.a?.toLowerCase();
    if (!correct) return;

    mic.start();
    setMascotMessage("Listening… 🎤");

    mic.onresult = (e) => {
      const spoken = e.results[0][0].transcript.toLowerCase();
      if (spoken.includes(correct)) {
        handleAnswer(questions[current].a);
      } else {
        setMascotMessage(`You said "${spoken}". Try again!`);
      }
    };
  };

  /* ---------------------------------------------------------
     AI – EXPLAIN ANSWER
  --------------------------------------------------------- */
  const handleExplain = async () => {
    const q = questions[current];
    if (!q) return;

    try {
      setMascotMessage("Thinking... 🤔");
      
      const response = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q.q,
          answer: q.a,
          language,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await response.json();
      const explanation = data.explanation || "I can't explain right now 😅";
      setMascotMessage(explanation);
      
      // Automatically read the explanation aloud
      speak(explanation);
    } catch (error) {
      console.error("Explain error:", error);
      const fallback = `The correct answer is "${q.a}". This is an important fact to remember.`;
      setMascotMessage(fallback);
      speak(fallback);
    }
  };

  /* ---------------------------------------------------------
     AI – GENERATE QUESTIONS
  --------------------------------------------------------- */
  const fetchAIQuestions = async () => {
    const response = await fetch(
      "/api/generate-question",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: finalKey,
          level: selectedLevel,
          age: ageGroup,
        }),
      }
    );

    const data = await response.json();
    if (data.questions) {
      const shuffleArr = (arr) => [...arr].sort(() => Math.random() - 0.5);
      const transform = (arr) => {
        const seen = new Set();
        const unique = [];
        const clean = (s) => String(s).trim().toLowerCase();
        const sessionSeen = avoidRepeats ? loadSeenSet(finalKey, selectedLevel, ageGroup) : new Set();
        for (const item of arr) {
          const key = clean(item.q);
          if (!seen.has(key) && (!avoidRepeats || !sessionSeen.has(key))) {
            seen.add(key);
            const opts = Array.isArray(item.options) ? [...item.options] : [];
            if (!opts.includes(item.a)) opts.unshift(item.a);
            const uniqOpts = Array.from(new Set(opts));
            const shuffledOpts = shuffleArr(uniqOpts);
            unique.push({ ...item, options: shuffledOpts });
          }
        }
        if (unique.length < 10 && avoidRepeats) {
          for (const item of arr) {
            const key = clean(item.q);
            if (!seen.has(key)) {
              seen.add(key);
              const opts = Array.isArray(item.options) ? [...item.options] : [];
              if (!opts.includes(item.a)) opts.unshift(item.a);
              const uniqOpts = Array.from(new Set(opts));
              const shuffledOpts = shuffleArr(uniqOpts);
              unique.push({ ...item, options: shuffledOpts });
            }
            if (unique.length >= 10) break;
          }
        }
        return shuffleArr(unique);
      };
      setQuestions(transform(data.questions));
      setCurrent(0);
      setSelected("");
      setShowResult(false);
      setShowConfetti(false);
      setScore(0);
    }
  };

  /* ---------------------------------------------------------
     AI – LESSON MODE
  --------------------------------------------------------- */
  const startLessonMode = async () => {
    setLessonMode(true);
    setTryCompleted(false);
    setTryChoice("");
    setTryFeedback("");

    const topicName = (continent || finalKey || "learning").replace(/[-_]/g, " ");

    try {
      const res = await fetch("/api/lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topicName,
          age: ageGroup,
          language,
        }),
      });

      if (!res.ok) throw new Error("Lesson request failed");

      const data = await res.json();
      const returnedSteps = Array.isArray(data.steps)
        ? data.steps.filter((step) => typeof step === "string" && step.trim())
        : [];

      if (returnedSteps.length >= 3) {
        const tryCheck = getTopicTryCheck(finalKey);
        setLessonSteps([
          returnedSteps[0],
          returnedSteps[1],
          tryCheck.prompt,
        ]);
      } else {
        setLessonSteps(returnedSteps.slice(0, 3));
      }
    } catch {
      setLessonSteps([
        `Meet ${topicName}: a new idea that you can explore in 3 small steps.`,
        `Look for an example of ${topicName} in a picture, story, or object near you.`,
        tryCheck.prompt,
      ]);
    }

    setLessonIndex(0);
  };

  /* ---------------------------------------------------------
     HELPERS
  --------------------------------------------------------- */
  const goHome = () => navigate("/");

  const languageOptions = [
    { code: "en", label: "English" },
    { code: "fr", label: "French" },
    { code: "es", label: "Spanish" },
    { code: "ar", label: "Arabic" },
    { code: "zh", label: "Chinese" },
    { code: "pt", label: "Portuguese" },
    { code: "sw", label: "Swahili" },
    { code: "kr", label: "Krio" },
    { code: "hi", label: "Hindi" },
    { code: "de", label: "German" },
    { code: "it", label: "Italian" },
    { code: "ja", label: "Japanese" },
    { code: "ko", label: "Korean" },
  ];

  const renderAIChat = (quizQuestion = null) => (
    <>
      <LearningCompanion
        key={`${finalKey}-${ageGroup}-${language}`}
        initialTopic={finalKey}
        age={ageGroup}
        language={languageOptions.find((option) => option.code === language)?.label || language}
        quizQuestion={quizQuestion}
      />
      <AIChat
        language={languageOptions.find((option) => option.code === language)?.label || language}
      />
    </>
  );

  const renderInteractiveFeatureModals = () => (
    <>
      {showResources && (
        <ResourcesPanel
          subject={(continent || "").toUpperCase()}
          resources={educationalResources[finalKey] || []}
          onClose={() => setShowResources(false)}
        />
      )}

      {showDragDrop && (
        <DragDropMatch
          subject={finalKey}
          onClose={() => setShowDragDrop(false)}
        />
      )}

      {showSimulation && (
        <SimulationLab
          subject={finalKey}
          onClose={() => setShowSimulation(false)}
        />
      )}
    </>
  );

  /* ---------------------------------------------------------
     SCREEN 1.5 — PLAYGROUND MODE
  --------------------------------------------------------- */
  if (playgroundMode) {
    return (
      <WordScramble 
        onBack={() => setPlaygroundMode(false)}
        onAchievement={(title, description) => {
          setNewBadges([...newBadges, { title, description }]);
          setTimeout(() => setNewBadges([]), 4000);
        }}
        language={language}
      />
    );
  }

  /* ---------------------------------------------------------
     SCREEN 1 — DIFFICULTY LEVEL
  --------------------------------------------------------- */
  if (!ageGroup) {
    return (
      <div className="quiz-page">
        <div style={{
          background: 'linear-gradient(135deg, #e8f4fd 0%, #f0f9ff 100%)',
          border: '1px solid #b3d9f7',
          borderRadius: '10px',
          padding: '16px 20px',
          maxWidth: '520px',
          margin: '0 auto 22px',
          textAlign: 'left',
        }}>
          <h3 style={{ margin: '0 0 8px', color: '#1565c0', fontSize: '1.1em' }}>
            📚 What You'll Learn in This Quiz
          </h3>
          <p style={{ margin: 0, color: '#444', lineHeight: 1.65, fontSize: '0.97em' }}>
            This quiz helps kids practice important early-learning skills through fun, simple
            questions. Children will improve their memory, attention, and problem-solving
            abilities while exploring new topics.
          </p>
        </div>
        <h2>Select Difficulty Level</h2>
        <div className="levels age-levels">
          <button onClick={() => setAgeGroup("4-6")}>
            <strong>Level 1</strong>
            <span>Ages 4–6</span>
          </button>
          <button onClick={() => setAgeGroup("7-9")}>
            <strong>Level 2</strong>
            <span>Ages 7–9</span>
          </button>
          <button onClick={() => setAgeGroup("10-12")}>
            <strong>Level 3</strong>
            <span>Ages 10–12</span>
          </button>
        </div>

        <EducationalOverview topic={finalKey} />

        <button className="back-btn" onClick={goHome}>
          Back
        </button>

        <div className="mascot">
          <img src={mascotImg} alt="RoboTutor mascot" />
          <p>{mascotMessage}</p>
        </div>
        {renderAIChat()}
      </div>
    );
  }

  /* ---------------------------------------------------------
     SCREEN 1.5 — MODE SELECT (FOR DUAL-MODE SUBJECTS)
  --------------------------------------------------------- */
  if (dualModeSubjects.includes(finalKey) && !subjectMode && !lessonMode) {
    const subjectNames = {
      algebra: "ALGEBRA",
      math: "MATHEMATICS",
      geometry: "GEOMETRY",
      science: "SCIENCE",
      english: "ENGLISH",
      computer: "COMPUTER SCIENCE",
      music: "MUSIC",
      art: "ART & ART HISTORY",
      coding: "CODING & PROGRAMMING"
    };
    
    return (
      <div className="quiz-page">
        <h2>{subjectNames[finalKey] || finalKey.toUpperCase()}</h2>
        <p>Select Your Mode:</p>
        
        <div className="levels">
          <button 
            onClick={() => setSubjectMode("kids")}
            style={{ padding: "20px 40px", margin: "10px", fontSize: "18px" }}
          >
            👶 KIDS MODE
            <div style={{ fontSize: "14px", marginTop: "8px" }}>
              Beginner Level<br/>
              Easy to Medium
            </div>
          </button>
          
          <button 
            onClick={() => setSubjectMode("advanced")}
            style={{ padding: "20px 40px", margin: "10px", fontSize: "18px" }}
          >
            🎓 ADVANCED MODE
            <div style={{ fontSize: "14px", marginTop: "8px" }}>
              Advanced Level<br/>
              Medium to Hard
            </div>
          </button>
        </div>
        
        <button onClick={() => navigate(-1)} style={{ marginTop: "20px" }}>
          ← Back
        </button>
        {renderAIChat()}
      </div>
    );
  }

  /* ---------------------------------------------------------
     SCREEN 2 — LEVEL SELECT
  --------------------------------------------------------- */
  if (!selectedLevel && !lessonMode) {
    return (
      <div className="quiz-page">
        <select
          className="lang-select"
          value={language}
          onChange={(e) => {
            const newLang = e.target.value;
            setLanguage(newLang);
            trackLanguageChange(newLang);
          }}
        >
          {languageOptions.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>

        <h2>
          {(continent || "").toUpperCase()}
          {dualModeSubjects.includes(finalKey) && subjectMode && (
            <span style={{ fontSize: "16px", marginLeft: "10px" }}>
              ({subjectMode === "kids" ? "👶 Kids Mode" : "🎓 Advanced Mode"})
            </span>
          )}
        </h2>
        <p>Select Level:</p>

        {/* New Interactive Features Menu */}
        <div className="interactive-features">
          <button className="feature-btn resources-btn" onClick={() => setShowResources(true)}>
            📚 Resources
          </button>
          <button className="feature-btn dragdrop-btn" onClick={() => setShowDragDrop(true)}>
            🎯 Drag & Drop
          </button>
          <button className="feature-btn simulation-btn" onClick={() => setShowSimulation(true)}>
            🔬 Simulations
          </button>
        </div>

        <div className="levels">
          {selectedSet &&
            Object.keys(selectedSet)
              .filter((lvl) => {
                // For dual-mode subjects, only show levels matching the selected mode
                if (dualModeSubjects.includes(finalKey) && subjectMode) {
                  return lvl.startsWith(`${subjectMode}_`);
                }
                return true;
              })
              .map((lvl) => {
                // Display name: remove mode prefix for dual-mode subjects
                let displayName = lvl;
                if (dualModeSubjects.includes(finalKey) && subjectMode) {
                  displayName = lvl.replace(`${subjectMode}_`, "");
                }
                return (
                  <button key={lvl} onClick={() => setSelectedLevel(displayName)}>
                    {displayName.toUpperCase()}
                  </button>
                );
              })}
        </div>

        <button className="ai-btn" onClick={startLessonMode}>
          📘 AI Lesson Mode
        </button>

        <button
          className="ai-btn"
          onClick={() => setPlaygroundMode(true)}
          style={{ marginTop: 12, background: "#ab47bc" }}
        >
          🎲 Word Scramble Playground
        </button>

        {dualModeSubjects.includes(finalKey) && subjectMode && (
          <button 
            onClick={() => {
              setSubjectMode("");
              setSelectedLevel("");
            }}
            style={{ marginTop: 12, background: "#ff9800" }}
          >
            ← Change Mode
          </button>
        )}

        <button className="back-btn" onClick={goHome}>
          Back
        </button>

        <div className="mascot">
          <img src={mascotImg} alt="RoboTutor mascot" />
          <p>{mascotMessage}</p>
        </div>
        {renderAIChat()}
        {renderInteractiveFeatureModals()}
      </div>
    );
  }

  /* ---------------------------------------------------------
     SCREEN 3 — LESSON MODE
  --------------------------------------------------------- */
  if (lessonMode) {
    const step = lessonSteps[lessonIndex] || "Loading lesson...";
    const cardDefinitions = [
      { number: "1", eyebrow: "Learn", icon: "💡", title: "Meet the idea" },
      { number: "2", eyebrow: "Example", icon: "🔍", title: "See it in action" },
      { number: "3", eyebrow: "Try It", icon: "✋", title: "Your turn" },
    ];
    const card = cardDefinitions[lessonIndex];
    const tryCheck = getTopicTryCheck(finalKey);

    return (
      <div className="quiz-page lesson-micro-page">
        <h2>🤖 RoboTutor Micro-Lesson</h2>
        <p className="lesson-level-tag">{ageGroup} years • Ages Level {ageGroup === "4-6" ? "1" : ageGroup === "7-9" ? "2" : "3"}</p>

        <div className="micro-lesson-card" key={lessonIndex}>
          <div className="micro-card-header">
            <span className="micro-card-number">{card.number}</span>
            <div>
              <span className="micro-card-eyebrow">{card.eyebrow}</span>
              <h3>{card.icon} {card.title}</h3>
            </div>
          </div>

          <p className="lesson-step">{step}</p>

          {lessonIndex === 2 && (
            <div className="try-it-panel">
              <p className="try-it-question">{tryCheck.prompt}</p>
              <div className="try-choice-grid">
                {tryCheck.options.map((option) => (
                  <button
                    key={option.label}
                    className={`try-choice ${tryChoice === option.label ? (option.correct ? "correct" : "wrong") : ""}`}
                    onClick={() => {
                      setTryChoice(option.label);
                      if (option.correct) {
                        setTryCompleted(true);
                        setTryFeedback("RoboTutor says: Brilliant! That's correct!");
                        setMascotMessage("Brilliant! That's correct!");
                        speak("Brilliant! That's correct!");
                      } else {
                        setTryCompleted(false);
                        setTryFeedback("Almost! Tap the other choice.");
                        setMascotMessage("Almost! Give the other choice a try.");
                      }
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {tryFeedback && (
                <p className={tryCompleted ? "try-success" : "try-again"}>{tryFeedback}</p>
              )}
            </div>
          )}

          <button className="voice-btn" onClick={() => speak(`${card.title}. ${step}`)}>
            🔊 Read Aloud
          </button>
        </div>

        <div className="lesson-progress" aria-label="Lesson progress">
          {cardDefinitions.map((item, index) => (
            <span
              key={item.number}
              className={index === lessonIndex ? "active" : index < lessonIndex ? "done" : ""}
            />
          ))}
        </div>

        {lessonIndex < 2 ? (
          <button
            className="ai-btn"
            onClick={() => {
              setTryCompleted(false);
              setTryChoice("");
              setTryFeedback("");
              setLessonIndex((i) => i + 1);
            }}
          >
            Next Card →
          </button>
        ) : (
          <button
            className="ai-btn"
            onClick={() => setLessonMode(false)}
            disabled={!tryCompleted}
            title={!tryCompleted ? "Complete the Try It activity first" : "Start the quiz"}
          >
            Start Quiz →
          </button>
        )}

        <button className="back-btn" onClick={() => setLessonMode(false)}>
          Exit Lesson
        </button>

        <div className="mascot">
          <img src={mascotImg} alt="RoboTutor mascot" />
          <p>{mascotMessage}</p>
        </div>
        {renderAIChat()}
      </div>
    );
  }

  /* ---------------------------------------------------------
     SCREEN 4 — NO QUESTIONS
  --------------------------------------------------------- */
  if (!questions.length) {
    return (
      <div className="quiz-page">
        <h2>No Questions Found 😅</h2>
        <button onClick={goHome}>Back Home</button>
        {renderAIChat()}
      </div>
    );
  }

  /* ---------------------------------------------------------
     SCREEN 5 — RESULTS
  --------------------------------------------------------- */
  if (showResult) {
    const percentage = (score / questions.length) * 100;
    const starDisplay = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    
    return (
      <div className="quiz-page">
        {showConfetti && <Confetti />}

        <h2>🎉 Quiz Complete!</h2>
        <div className="stars-display">{starDisplay}</div>
        <p className="score-display">
          Score: <strong>{score}</strong> / {questions.length}
          <span className="percentage"> ({percentage.toFixed(0)}%)</span>
        </p>
        
        {maxStreak >= 3 && (
          <p className="streak-badge">
            🔥 Best Streak: {maxStreak}
          </p>
        )}
        
        <Achievements stats={stats} newBadges={newBadges} />

        <button className="ai-btn" onClick={fetchAIQuestions}>
          ✨ Try AI Questions
        </button>

        <button className="back-btn" onClick={goHome}>
          Back
        </button>

        <div className="mascot">
          <img src={mascotImg} alt="RoboTutor mascot" />
          <p>{mascotMessage}</p>
        </div>
        {renderAIChat()}
      </div>
    );
  }

  /* ---------------------------------------------------------
     MAIN QUIZ SCREEN
  --------------------------------------------------------- */
  const q = translatedQuestion || questions[current];

  return (
    <div className={`quiz-page ${language === "ar" ? "rtl" : ""} ${feedbackAnimation}`}>
      <select
        className="lang-select"
        value={language}
        onChange={(e) => {
          const newLang = e.target.value;
          setLanguage(newLang);
          trackLanguageChange(newLang);
        }}
      >
        {languageOptions.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>
      
      <button 
        className="sound-toggle"
        onClick={() => setSoundEnabled(!soundEnabled)}
        title={soundEnabled ? "Sound On" : "Sound Off"}
      >
        {soundEnabled ? "🔊" : "🔇"}
      </button>

      <h2>
        {(continent || "").toUpperCase()} — Level{" "}
        {selectedLevel.toUpperCase()}
      </h2>
      <p>
        Question {current + 1} / {questions.length}
        {isTranslating && " • Translating…"}
      </p>
      
      {streak >= 2 && (
        <div className="streak-indicator">
          🔥 Streak: {streak}
        </div>
      )}

      <div className="quiz-page-inner">
        <h3>{q.q}</h3>

        <button className="voice-btn" onClick={() => speak(q.q)}>
          🔊 Read Question
        </button>

        <button className="mic-btn" onClick={handleVoiceAnswer}>
          🎤 Voice Answer
        </button>

        <button className="ask-btn" onClick={handleExplain}>
          🤖 Explain
        </button>

        <div className="options">
          {q.options.map((opt, i) => (
            <button
              key={i}
              onClick={() => handleAnswer(opt)}
              disabled={!!selected}
              className={
                selected
                  ? opt === q.a
                    ? "correct"
                    : opt === selected
                    ? "wrong"
                    : ""
                  : ""
              }
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div className="mascot">
        <img src={mascotImg} alt="RoboTutor mascot" />
        <p>{mascotMessage}</p>
      </div>

      {renderAIChat(q)}

      {renderInteractiveFeatureModals()}

      {/* Footer with contact */}
      <footer style={{
        textAlign: 'center',
        padding: '15px',
        marginTop: '30px',
        borderTop: '1px solid rgba(255,255,255,0.1)',
        color: 'rgba(255,255,255,0.8)',
        fontSize: '12px'
      }}>
        <p style={{ margin: '3px 0' }}>Contact: <a href="mailto:smartkidsquiz@mail.com" style={{ color: '#FFD700', textDecoration: 'none' }}>smartkidsquiz@mail.com</a></p>
        <p style={{ margin: '3px 0' }}>
          <a href="/privacy" style={{ color: '#FFD700', textDecoration: 'none', marginRight: '12px' }}>Privacy Policy</a>
          <a href="/terms" style={{ color: '#FFD700', textDecoration: 'none' }}>Terms of Service</a>
        </p>
      </footer>
    </div>
  );
}
