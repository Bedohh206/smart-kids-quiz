import React, { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import "./LegalPage.css";

export default function LegalPage({ type }) {
  const location = useLocation();
  const isPrivacy = type === "privacy";

  useEffect(() => {
    document.title = `${isPrivacy ? "Privacy Policy" : "Terms of Service"} | Smart Kids Quiz`;
    window.scrollTo(0, 0);
    return () => {
      document.title = "Smart Kids Quiz";
    };
  }, [isPrivacy, location.pathname]);

  return (
    <main className="legal-page">
      <article className="legal-card">
        <Link className="legal-back" to="/" aria-label="Back to Smart Kids Quiz">
          ← Back to Quiz
        </Link>

        <h1>{isPrivacy ? "Privacy Policy" : "Terms of Service"}</h1>
        <p className="legal-updated">Effective date: December 5, 2026</p>

        {isPrivacy ? (
          <>
            <section>
              <h2>Our Commitment to Children’s Privacy</h2>
              <p>
                Smart Kids Quiz is designed as an educational app for children.
                We encourage children to use the app under the guidance of a parent,
                guardian, or teacher.
              </p>
            </section>

            <section>
              <h2>Information the App Uses</h2>
              <p>
                Quiz progress, unlocked continents, and similar game settings may be
                stored locally on the device using browser or app storage. This information
                generally remains on the device and is not used to create a public profile.
              </p>
            </section>

            <section>
              <h2>AI Tutor Features</h2>
              <p>
                When an AI-powered feature is used, the information needed to answer or
                explain a lesson may be sent to the configured AI service provider. Children
                should avoid entering names, addresses, phone numbers, passwords, or other
                personal or sensitive information.
              </p>
            </section>

            <section>
              <h2>Third-Party Services</h2>
              <p>
                Hosting, audio, and AI providers may process technical information required
                to operate their services. These providers may have their own privacy policies.
              </p>
            </section>

            <section>
              <h2>Parental Choices</h2>
              <p>
                Parents or guardians may clear locally stored app data through the device or
                browser settings. If a concern involves an account or personal information,
                please use the app’s existing feedback or contact channel.
              </p>
            </section>

            <section>
              <h2>Policy Updates</h2>
              <p>
                This policy may be updated when app features or data practices change.
                The effective date above will indicate the latest update.
              </p>
            </section>
          </>
        ) : (
          <>
            <section>
              <h2>Acceptance of These Terms</h2>
              <p>
                By using Smart Kids Quiz, you agree to these Terms of Service. If you do not
                agree, please stop using the app. Use by children should be supervised by a
                parent, guardian, or teacher.
              </p>
            </section>

            <section>
              <h2>Educational Use</h2>
              <p>
                The app provides quizzes and educational activities for learning support.
                It does not replace a professional educator, academic assessment, or
                individualized instruction.
              </p>
            </section>

            <section>
              <h2>Acceptable Use</h2>
              <p>
                You agree not to misuse the app, interfere with its operation, attempt to
                access restricted systems, or use it in a way that violates applicable laws.
                Do not submit personal or sensitive information, especially for a child.
              </p>
            </section>

            <section>
              <h2>AI-Generated Content</h2>
              <p>
                AI-powered explanations and questions may contain mistakes. Answers and
                educational material should be reviewed for accuracy by a responsible adult
                before relying on them.
              </p>
            </section>

            <section>
              <h2>Availability and Changes</h2>
              <p>
                Features may be added, changed, or removed at any time. We may also suspend
                access to address security, technical, or misuse concerns.
              </p>
            </section>

            <section>
              <h2>Limitation of Liability</h2>
              <p>
                The app is provided on an “as is” and “as available” basis. To the extent
                permitted by law, the app is not liable for losses resulting from use of the
                app or reliance on its content.
              </p>
            </section>

            <section>
              <h2>Changes to These Terms</h2>
              <p>
                We may update these terms when app functionality or requirements change.
                Continued use after an update means you accept the revised terms.
              </p>
            </section>
          </>
        )}
      </article>
    </main>
  );
}
