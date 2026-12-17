import React, { useEffect, useRef, useState } from "react";
import { educationalOverviews } from "../data/educationalOverviews.js";
import { isInteractiveLesson } from "../data/interactiveLesson.js";
import {
  companionProgressKey, companionTopics, parseProgress, requestCompanionJson, voiceChoice,
} from "./learningCompanionUtils.js";
import "./LearningCompanion.css";

const languageCodes = {
  English: "en", French: "fr", Spanish: "es", Arabic: "ar", Chinese: "zh",
  Portuguese: "pt", Swahili: "sw", Hindi: "hi", German: "de", Italian: "it",
  Japanese: "ja", Korean: "ko", Krio: "kri",
};

export default function LearningCompanion({ initialTopic = "math", chooseTopic = false, age = "", language = "English", quizQuestion = null }) {
  const [topic, setTopic] = useState(initialTopic);
  const [chosenAge, setChosenAge] = useState("");
  const [progress, setProgress] = useState({});
  const [storageError, setStorageError] = useState("");
  const [steps, setSteps] = useState([]);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [visibleHints, setVisibleHints] = useState([]);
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
  const prefetchRequest = useRef(null);
  const stepRef = useRef(0);
  const stepsRef = useRef([]);
  const hintRequest = useRef(null);
  const recognition = useRef(null);
  const completeRef = useRef(false);
  const storageBlocked = useRef(false);
  const quizText = quizQuestion?.q || "";
  const quizAnswer = quizQuestion?.a || "";
  const quizOptions = Array.isArray(quizQuestion?.options) ? quizQuestion.options.join(", ") : "";
  const selectedAge = age || chosenAge;

  useEffect(() => {
    try {
      setProgress(parseProgress(window.localStorage.getItem(companionProgressKey)));
    } catch {
      storageBlocked.current = true;
      setStorageError("Progress could not be loaded from this device. You can clear it or continue without saving.");
    }
    return () => {
      lessonRequest.current?.abort();
      prefetchRequest.current?.abort();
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

  useEffect(() => {
    stepRef.current = step;
    stepsRef.current = steps;
  }, [step, steps]);

  const shuffled = (list) => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Quietly fetch extra batches and mix them randomly into the steps not yet reached.
  async function prefetchMore(rounds, lessonTopic, lessonAge) {
    const controller = new AbortController();
    prefetchRequest.current = controller;
    for (let round = 0; round < rounds; round += 1) {
      try {
        const data = await requestCompanionJson(
          "/api/lesson",
          { topic: lessonTopic, age: lessonAge, language, mode: "interactive", avoid: stepsRef.current.map((item) => item.question).slice(-24) },
          controller
        );
        if (!isInteractiveLesson(data.steps)) return;
        setSteps((previous) => {
          const seen = Math.min(previous.length, stepRef.current + 1);
          const merged = [...previous.slice(0, seen), ...shuffled([...previous.slice(seen), ...data.steps])];
          stepsRef.current = merged;
          return merged;
        });
      } catch {
        return;
      }
    }
  }

  function resetLesson(nextTopic = topic) {
    lessonRequest.current?.abort();
    prefetchRequest.current?.abort();
    if (recognition.current) recognition.current.abort();
    setTopic(nextTopic);
    setSteps([]);
    setStep(0);
    setAnswers([]);
    setVisibleHints([]);
    setComplete(false);
    completeRef.current = false;
    setError("");
    setVoiceError("");
    setLoading(false);
  }

  async function startLesson() {
    prefetchRequest.current?.abort();
    const controller = new AbortController();
    lessonRequest.current = controller;
    setLoading(true);
    setError("");
    setSteps([]);
    setAnswers([]);
    setVisibleHints([]);
    setComplete(false);
    completeRef.current = false;
    try {
      const data = await requestCompanionJson(
        "/api/lesson", { topic, age: selectedAge, language, mode: "interactive" }, controller
      );
      if (!isInteractiveLesson(data.steps)) throw new Error("Invalid lesson");
      const first = shuffled(data.steps);
      stepsRef.current = first;
      setSteps(first);
      setStep(0);
      prefetchMore(5, topic, selectedAge);
    } catch (err) {
      if (err.name === "TimeoutError") {
        setError("The AI lesson took too long to respond. Please try again.");
      } else if (err.name !== "AbortError") {
        setError("The AI lesson is unavailable right now. Please try again.");
      }
    } finally {
      if (lessonRequest.current === controller) {
        lessonRequest.current = null;
        setLoading(false);
      }
    }
  }

  async function moreQuestions() {
    prefetchRequest.current?.abort();
    const controller = new AbortController();
    lessonRequest.current = controller;
    setLoading(true);
    setError("");
    try {
      const data = await requestCompanionJson(
        "/api/lesson",
        { topic, age: selectedAge, language, mode: "interactive", avoid: steps.map((item) => item.question).slice(-24) },
        controller
      );
      if (!isInteractiveLesson(data.steps)) throw new Error("Invalid lesson");
      const nextStep = steps.length;
      setSteps([...steps, ...shuffled(data.steps)]);
      setStep(nextStep);
      setComplete(false);
      completeRef.current = false;
    } catch (err) {
      if (err.name === "TimeoutError") {
        setError("More questions took too long. Please try again.");
      } else if (err.name !== "AbortError") {
        setError("More questions are unavailable right now. Please try again.");
      }
    } finally {
      if (lessonRequest.current === controller) {
        lessonRequest.current = null;
        setLoading(false);
      }
    }
  }

  function answerPractice(choice) {
    if (!steps[step] || answers[step] === "correct") return;
    setAnswers((previous) => {
      const next = [...previous];
      next[step] = choice === steps[step].answer ? "correct" : "incorrect";
      return next;
    });
  }

  function finishLesson() {
    if (completeRef.current) return;
    completeRef.current = true;
    setComplete(true);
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
      const data = await requestCompanionJson(
        "/api/chat",
        {
          message: `Give a short, encouraging ${topic} hint appropriate for ages ${selectedAge} for this quiz question without revealing the answer or eliminating choices. Question: ${quizText} Options: ${quizOptions} Correct answer (do not reveal): ${quizAnswer}`,
          language,
        },
        controller
      );
      if (typeof data.reply !== "string" || !data.reply.trim()) throw new Error("Invalid hint");
      setHint(data.reply);
    } catch (err) {
      if (err.name === "TimeoutError") {
        setHintError("The hint took too long to respond. Please try again.");
      } else if (err.name !== "AbortError") {
        setHintError("The hint is unavailable right now. Please try again.");
      }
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
    session.lang = languageCodes[language] || language;
    session.interimResults = false;
    session.maxAlternatives = 1;
    session.onresult = (event) => {
      const choice = voiceChoice(event.results[0][0].transcript, steps[step].options);
      if (choice) answerPractice(choice);
      else setVoiceError("I didn't recognize a choice. Say the choice as shown or use the answer buttons.");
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
  const currentStep = steps[step];
  return (
    <section className="learning-companion" aria-label="Interactive AI Learning Companion">
      <h2>Interactive AI Learning Companion</h2>
      <p>Explore one idea at a time. Each step has an optional activity about what you just learned. AI can make mistakes; check important facts with a trusted adult.</p>
      <p className="companion-privacy">Lesson topics, age ranges, and quiz questions are sent to the AI provider when requested. Please do not share personal information.</p>
      {chooseTopic ? (
        <label>Choose a subject{" "}
          <select value={topic} onChange={(event) => resetLesson(event.target.value)} disabled={listening}>
            {companionTopics.map((item) => <option value={item} key={item}>{educationalOverviews[item].title}</option>)}
          </select>
        </label>
      ) : <p><strong>{label}</strong></p>}
      {age ? <p>Age group: {age} years (selected for this quiz)</p> : (
        <label>Choose an age group{" "}
          <select value={chosenAge} disabled={listening} onChange={(event) => {
            resetLesson();
            setChosenAge(event.target.value);
          }}>
            <option value="">Select an age group</option>
            <option value="4-6">Ages 4–6</option>
            <option value="7-9">Ages 7–9</option>
            <option value="10-12">Ages 10–12</option>
          </select>
        </label>
      )}
      <p>Lessons completed on this device: {progress[topic] || 0}</p>
      <button type="button" onClick={clearProgress}>Clear companion progress</button>
      {storageError && <p role="alert">{storageError}</p>}
      <div className="companion-actions">
        <button type="button" onClick={startLesson} disabled={!selectedAge || loading || listening}>{loading ? "Preparing lesson..." : "Start a guided AI lesson"}</button>
        {loading && <button type="button" onClick={() => {
          lessonRequest.current?.abort();
          setError("Lesson request canceled. You can try again.");
        }}>Cancel lesson request</button>}
      </div>
      {!selectedAge && <p>Choose an age group to start a lesson.</p>}
      {error && <p role="alert">{error}</p>}
      {currentStep && (
        <div className="companion-card">
          <p>Lesson step {step + 1} of {steps.length}</p>
          <p>{currentStep.text}</p>
          <button type="button" onClick={() => readAloud(currentStep.text, language)}>Read this step aloud</button>
          <h3>Try it (optional)</h3>
          <p>{currentStep.question}</p>
          <button type="button" onClick={() => readAloud(`${currentStep.question} ${currentStep.options.map((option, index) => `${index + 1}. ${option}`).join(". ")}`, language)}>Read question and choices aloud</button>
          <div className="companion-options">
            {currentStep.options.map((option, index) => (
              <button type="button" key={option} disabled={answers[step] === "correct" || listening} onClick={() => answerPractice(option)}>{index + 1}. {option}</button>
            ))}
          </div>
          <p role="status">{answers[step] === "correct" ? "Great thinking! You got it." : answers[step] === "incorrect" ? "Not quite. Look at this step again and try another choice!" : ""}</p>
          <button type="button" onClick={() => setVisibleHints((previous) => {
            const next = [...previous];
            next[step] = !next[step];
            return next;
          })}>{visibleHints[step] ? "Hide activity hint" : "Show activity hint"}</button>
          {visibleHints[step] && <p>{currentStep.hint}</p>}
          {answers[step] !== "correct" && (
            <div>
              <p className="companion-privacy">Ask a parent or guardian before using the microphone. Your browser's speech service may send audio to an external provider. Say only a choice as shown, not personal information.</p>
              <label><input type="checkbox" checked={voicePermission} disabled={listening} onChange={(event) => setVoicePermission(event.target.checked)} /> A parent or guardian has allowed voice input.</label>
              {listening
                ? <button type="button" onClick={() => recognition.current?.abort()}>Stop microphone</button>
                : <button type="button" disabled={!voicePermission} onClick={listenForAnswer}>Use microphone for an answer</button>}
            </div>
          )}
          <div className="companion-actions">
            {step > 0 && <button type="button" disabled={listening} onClick={() => setStep(step - 1)}>Previous step</button>}
            {step < steps.length - 1
              ? <button type="button" disabled={listening} onClick={() => setStep(step + 1)}>Next step</button>
              : <button type="button" disabled={listening || complete} onClick={finishLesson}>Finish lesson</button>}
          </div>
          {complete && <p role="status">Well done! You completed this lesson.</p>}
          {complete && steps.length < 40 && <button type="button" disabled={loading} onClick={moreQuestions}>{loading ? "Preparing more questions..." : "More questions on this subject"}</button>}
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
