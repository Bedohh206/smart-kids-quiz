import React from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import WorldMap from "./components/WorldMap";
import QuizPage from "./components/QuizPage";
import LegalPage from "./components/LegalPage";
import LearnHubPage from "./components/LearnHubPage";
import LearnPage from "./components/LearnPage";
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<WorldMap />} />
        <Route path="/quiz/:continent" element={<QuizPage />} />
        <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
        <Route path="/terms-of-service" element={<LegalPage type="terms" />} />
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
        <Link to="/privacy-policy">Privacy Policy</Link>
        <span className="app-footer-separator" aria-hidden="true">•</span>
        <Link to="/terms-of-service">Terms of Service</Link>
      </footer>
    </BrowserRouter>
  );
}

export default App;
