import React from "react";
import { Link } from "react-router-dom";
import SeoMeta from "./SeoMeta";

export default function PrivacyPage() {
  return (
    <main style={{ maxWidth: 900, margin: "30px auto", padding: "0 20px", lineHeight: 1.7 }}>
      <SeoMeta
        title="Privacy Policy | Smart Kids Quiz"
        description="Learn how Smart Kids Quiz handles children's privacy, educational data, and child-directed advertising."
        canonicalPath="/privacy"
      />
      <h1>Privacy Policy</h1>
      <p>
        Smart Kids Quiz is an educational service for children and families, including children
        ages 4–10. This policy explains the information used by the app and its service providers.
      </p>

      <section style={{ marginTop: 18 }}>
        <h2>Information the App Uses</h2>
        <ul>
          <li>Quiz progress and preferences may be stored locally on your device.</li>
          <li>Hosting and service providers may process technical data needed to operate their services.</li>
        </ul>
        <p>
          Children do not need an account to use the core quiz and learning features. The app does
          not ask children to provide their name, address, phone number, or other contact details.
        </p>
      </section>

      <section style={{ marginTop: 18 }}>
        <h2>Children’s Privacy and COPPA</h2>
        <p>
          Because Smart Kids Quiz is directed to children, we design the service to avoid requesting
          personal information from children. If a child uses the AI Tutor, the text they submit is
          sent to the configured AI provider to generate a response. Children should not enter
          personal or sensitive information. Parents or guardians can contact us with questions or
          requests about a child’s information.
        </p>
      </section>

      <section style={{ marginTop: 18 }}>
        <h2>Learning Companion and Voice Features</h2>
        <p>
          When you request a companion lesson, the selected subject, age range, and language
          are sent to the configured AI provider to create lesson steps and practice activities.
          Practice choices are checked on your device. When you request a quiz hint, the current
          question and its choices and answer are sent to that provider. AI responses can
          contain mistakes. Do not share personal information in questions or answers.
        </p>
        <p>
          The companion stores only lesson-completion counts by subject on this device. Use
          its clear progress button to remove those counts. The companion does not store voice
          recordings or transcripts as progress. Optional browser speech recognition may send
          audio to the browser's speech service, which has its own privacy practices. Ask a
          parent or guardian before using the microphone; voice input is not required.
        </p>
      </section>

      <section style={{ marginTop: 18 }}>
        <h2>Advertising and Non-Personalized Ads</h2>
        <p>
          Ads may appear on the home page and selected non-game pages. When we place an AdSense ad
          unit directly, we mark the request for child-directed age treatment. Google says this
          treatment disables personalized ads and remarketing for that request; contextual,
          non-personalized ads may still appear. Site-wide Auto Ads treatment is managed separately
          through Google Search Console and publisher settings.
        </p>
      </section>

      <section style={{ marginTop: 18 }}>
        <h2>Third-Party Services</h2>
        <p>
          The app relies on hosting, AI, analytics, and advertising providers. Each provider may
          process information under its own privacy terms. For Google’s practices, see the{" "}
          <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.
        </p>
      </section>

      <section style={{ marginTop: 18 }}>
        <h2>Parent and Guardian Choices</h2>
        <ul>
          <li>Clear locally stored app data through browser or device settings.</li>
          <li>Contact us with privacy questions or requests at smartkidsquiz@mail.com.</li>
          <li>Review our <Link to="/terms">Terms of Service</Link>.</li>
        </ul>
      </section>

      <section style={{ marginTop: 18 }}>
        <p>
          Questions about this policy can be sent to{" "}
          <a href="mailto:smartkidsquiz@mail.com">smartkidsquiz@mail.com</a>.
        </p>
      </section>
      <p><Link to="/">Back to Home</Link></p>
    </main>
  );
}
