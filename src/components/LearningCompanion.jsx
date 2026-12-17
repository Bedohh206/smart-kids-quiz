import React, { useEffect, useRef, useState } from "react";
import { educationalOverviews } from "../data/educationalOverviews.js";
import {
  companionProgressKey, companionTopics, makePracticeQuestion, parseProgress, voiceChoice,
} from "./learningCompanionUtils.js";
import "./LearningCompanion.css";

export default function LearningCompanion({ initialTopic = "math", chooseTopic = false, age = "", language = "English", quizQuestion = null }) {
  const [topic, setTopic] = useState(initialTopic);
  const [progress, setProgress] = useState({});
  const [storageError, setStorageError] = useState("");
  const [steps, setSteps] = useState([]);
  const [step, setStep] = useState(0);
  const [practice, setPractice] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [complete, setComplete] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");
  const [hintLoading, setHintLoading] = useState(false);
  const [hintError, setHintError] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [voicePermission, setVoicePermission] = useState(false);
  const lessonRequest = useRef(null);
  const hintRequest = useRef(null);
  const recognition = useRef(null);
  const completeRef = useRef(false);
  const storageBlocked = useRef(false);
  const quizText = quizQuestion?.q || "";
  const quizAnswer = quizQuestion?.a || "";
  const quizOptions = Array.isArray(quizQuestion?.options) ? quizQuestion.options.join(", ") : "";

  useEffect(() => {
    try {
      setProgress(parseProgress(window.localStorage.getItem(companionProgressKey)));
    } catch {
      storageBlocked.current = true;
      setStorageError("Progress could not be loaded from this device. You can clear it or continue without saving.");
    }
    return () => {
      lessonRequest.current?.abort();
      hintRequest.current?.abort();
      lessonRequest.current = null;
      hintRequest.current = null;
      if (recognition.current) {
        recognition.current.onend = null;
        recognition.current.onresult = null;
        recognition.current.onerror = null;
        recognition.current.abort();
      }
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    hintRequest.current?.abort();
    setHint("");
    setHintError("");
    setHintLoading(false);
  }, [quizText, quizAnswer, quizOptions]);

  function resetLesson(nextTopic) {
    lessonRequest.current?.abort();
    if (recognition.current) recognition.current.abort();
    setTopic(nextTopic);
    setSteps([]);
    setPractice(null);
    setStep(0);
    setFeedback("");
    setComplete(false);
    completeRef.current = false;
    setError("");
    setLoading(false);
  }

  async function startLesson() {
    const controller = new AbortController();
    lessonRequest.current = controller;
    setLoading(true);
    setError("");
    setSteps([]);
    setPractice(null);
    setFeedback("");
    setComplete(false);
    completeRef.current = false;
    try {
      const response = await fetch("/api/lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, age: age || "7-9", language, mode: "ai" }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Lesson request failed");
      const data = await response.json();
      if (!Array.isArray(data.steps) || data.steps.length !== 4 ||
          !data.steps.every((item) => typeof item === "string" && item.trim())) {
        throw new Error("Invalid lesson");
      }
      setSteps(data.steps);
      setPractice(makePracticeQuestion(topic, progress[topic] || 0));
      setStep(0);
    } catch (err) {
      if (err.name !== "AbortError") setError("The AI lesson is unavailable right now. Please try again.");
    } finally {
      if (lessonRequest.current === controller) {
        lessonRequest.current = null;
        setLoading(false);
      }
    }
  }

  function answerPractice(choice) {
    if (!practice || completeRef.current) return;
    if (choice !== practice.answer) {
      setFeedback("Not quite. Read the description again and try another choice!");
      return;
    }
    completeRef.current = true;
    setComplete(true);
    setFeedback("Great thinking! You completed this lesson.");
    const next = { ...progress, [topic]: (progress[topic] || 0) + 1 };
    setProgress(next);
    if (storageBlocked.current) return;
    try {
      window.localStorage.setItem(companionProgressKey, JSON.stringify(next));
      setStorageError("");
    } catch {
      setStorageError("Progress could not be saved on this device.");
    }
  }

  function clearProgress() {
    try {
      window.localStorage.removeItem(companionProgressKey);
      setProgress({});
      storageBlocked.current = false;
      setStorageError("");
    } catch {
      setStorageError("Progress could not be cleared on this device.");
    }
  }

  async function getHint() {
    const controller = new AbortController();
    hintRequest.current = controller;
    setHintLoading(true);
    setHintError("");
    setHint("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `Give a short, encouraging hint for this quiz question without revealing the answer or eliminating choices. Question: ${quizText} Options: ${quizOptions} Correct answer (do not reveal): ${quizAnswer}`,
          language,
        }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Hint request failed");
      const data = await response.json();
      if (typeof data.reply !== "string" || !data.reply.trim()) throw new Error("Invalid hint");
      setHint(data.reply);
    } catch (err) {
      if (err.name !== "AbortError") setHintError("The hint is unavailable right now. Please try again.");
    } finally {
      if (hintRequest.current === controller) {
        hintRequest.current = null;
        setHintLoading(false);
      }
    }
  }

  function readAloud(text, speechLanguage) {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setVoiceError("Read-aloud is not supported in this browser.");
      return;
    }
    setVoiceError("");
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    const languageCodes = {
      English: "en", French: "fr", Spanish: "es", Arabic: "ar", Chinese: "zh",
      Portuguese: "pt", Swahili: "sw", Hindi: "hi", German: "de", Italian: "it",
      Japanese: "ja", Korean: "ko", Krio: "kri",
    };
    utterance.lang = languageCodes[speechLanguage] || speechLanguage;
    utterance.onerror = () => setVoiceError("Read-aloud could not play. Please try again.");
    window.speechSynthesis.speak(utterance);
  }

  function listenForAnswer() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError("Voice input is not supported in this browser. You can choose an answer with the buttons.");
      return;
    }
    setVoiceError("");
    const session = new SpeechRecognition();
    recognition.current = session;
    session.lang = "en-US";
    session.interimResults = false;
    session.maxAlternatives = 1;
    session.onresult = (event) => {
      const choice = voiceChoice(event.results[0][0].transcript, practice.options);
      if (choice) answerPractice(choice);
      else setVoiceError("I didn't recognize a choice. Say its number or use the answer buttons.");
    };
    session.onerror = (event) => {
      if (event.error !== "aborted") {
        setVoiceError(event.error === "not-allowed" || event.error === "service-not-allowed"
          ? "Microphone access was denied. Check browser permissions or use the answer buttons."
          : "Voice input stopped or could not recognize speech. Please try again or use the answer buttons.");
      }
    };
    session.onend = () => {
      if (recognition.current === session) recognition.current = null;
      setListening(false);
    };
    try {
      session.start();
      setListening(true);
    } catch {
      recognition.current = null;
      setVoiceError("The microphone could not start. Please try again or use the answer buttons.");
    }
  }

  const label = educationalOverviews[topic]?.title || topic;
  const lessonText = steps[step];
  return (
    <section className="learning-companion" aria-label="Interactive AI Learning Companion">
      <h2>Interactive AI Learning Companion</h2>
      <p>Learn a little at a time, then try a practice question. AI can make mistakes; check important facts with a trusted adult.</p>
      <p className="companion-privacy">Lesson topics and quiz questions are sent to the AI provider when requested. Please do not share personal information. Practice questions are in English.</p>
      {chooseTopic ? (
        <label>Choose a subject{" "}
          <select value={topic} onChange={(event) => resetLesson(event.target.value)} disabled={listening}>
            {companionTopics.map((item) => <option value={item} key={item}>{educationalOverviews[item].title}</option>)}
          </select>
        </label>
      ) : <p><strong>{label}</strong></p>}
      <p>Lessons completed on this device: {progress[topic] || 0}</p>
      <button type="button" onClick={clearProgress}>Clear companion progress</button>
      {storageError && <p role="alert">{storageError}</p>}
      <div className="companion-actions">
        <button type="button" onClick={startLesson} disabled={loading || listening}>{loading ? "Preparing lesson..." : "Start a guided AI lesson"}</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {lessonText && (
        <div className="companion-card">
          <p>Lesson step {step + 1} of {steps.length}</p>
          <p>{lessonText}</p>
          <button type="button" onClick={() => readAloud(lessonText, language)}>Read this step aloud</button>
          {step > 0 && <button type="button" onClick={() => setStep(step - 1)}>Previous step</button>}
          {step < steps.length - 1 && <button type="button" onClick={() => setStep(step + 1)}>Next step</button>}
        </div>
      )}
      {practice && step === steps.length - 1 && (
        <div className="companion-card">
          <h3>Try it</h3>
          <p>{practice.prompt}</p>
          <button type="button" onClick={() => readAloud(`${practice.prompt} ${practice.options.map((option, index) => `${index + 1}. ${option}`).join(". ")}`, "en-US")}>Read question and choices aloud</button>
          <div className="companion-options">
            {practice.options.map((option, index) => (
              <button type="button" key={option} disabled={complete || listening} onClick={() => answerPractice(option)}>{index + 1}. {option}</button>
            ))}
          </div>
          <p role="status">{feedback}</p>
          {!complete && (
            <div>
              <p className="companion-privacy">Ask a parent or guardian before using the microphone. Your browser's speech service may send audio to an external provider. Say only the choice number or term, not personal information.</p>
              <label><input type="checkbox" checked={voicePermission} disabled={listening} onChange={(event) => setVoicePermission(event.target.checked)} /> A parent or guardian has allowed voice input.</label>
              {listening
                ? <button type="button" onClick={() => recognition.current?.abort()}>Stop microphone</button>
                : <button type="button" disabled={!voicePermission} onClick={listenForAnswer}>Use microphone for an answer</button>}
            </div>
          )}
        </div>
      )}
      {quizText && quizAnswer && quizOptions && (
        <div className="companion-card">
          <h3>Need a quiz hint?</h3>
          <p>Take your time. You can use what you already know!</p>
          <button type="button" disabled={hintLoading} onClick={getHint}>{hintLoading ? "Thinking..." : "Ask for a hint"}</button>
          {hint && <div><p>{hint}</p><button type="button" onClick={() => readAloud(hint, language)}>Read hint aloud</button></div>}
          {hintError && <p role="alert">{hintError}</p>}
        </div>
      )}
      {voiceError && <p role="alert">{voiceError}</p>}
    </section>
  );
}
