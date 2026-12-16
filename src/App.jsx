import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Link, Navigate } from "react-router-dom";
import WorldMap from "./components/WorldMap";
import QuizPage from "./components/QuizPage";
import LearnHubPage from "./components/LearnHubPage";
import LearnPage from "./components/LearnPage";
import AboutPage from "./components/AboutPage";
import ContactPage from "./components/ContactPage";
import PrivacyPage from "./components/PrivacyPage";
import TermsPage from "./components/TermsPage";
import AdsenseGate from "./components/AdsenseGate";
import "./components/EducationalOverview.css";

function App() {
  useEffect(() => {
    document.getElementById("static-educational-overview")?.remove();
    document.getElementById("static-home-directory")?.remove();
  }, []);

  return (
    <BrowserRouter>
      <AdsenseGate />
      <Routes>
        <Route path="/" element={<WorldMap />} />
        <Route path="/play/mini-games" element={<WorldMap />} />
        <Route path="/quiz/:continent" element={<QuizPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
        <Route path="/terms-of-service" element={<Navigate to="/terms" replace />} />
        <Route path="/learn" element={<LearnHubPage />} />
        <Route path="/learn/:slug" element={<LearnPage />} />
        <Route
          path="*"
          element={
            <div style={{ textAlign: "center", padding: "2rem" }}>
              <h2>404 - Page Not Found</h2>
              <p>Try returning to the main map.</p>
            </div>
          }
        />
      </Routes>

      <footer className="app-footer" aria-label="Legal links">
        <span>© 2026 Smart Kids Quiz</span>
        <span className="app-footer-separator" aria-hidden="true">•</span>
        <Link to="/about">About</Link>
        <span className="app-footer-separator" aria-hidden="true">•</span>
        <Link to="/contact">Contact</Link>
        <span className="app-footer-separator" aria-hidden="true">•</span>
        <Link to="/privacy">Privacy Policy</Link>
        <span className="app-footer-separator" aria-hidden="true">•</span>
        <Link to="/terms">Terms of Service</Link>
      </footer>
    </BrowserRouter>
  );
}

export default App;
