import React from "react";
import { educationalOverviews } from "../data/educationalOverviews.js";

const h = React.createElement;
const quizTopics = Object.entries(educationalOverviews)
  .filter(([topic]) => topic !== "learn" && topic !== "mini-games");

export default function SubjectDirectory() {
  return h("section", { className: "educational-overview subject-directory", "aria-label": "Explore all subjects" },
    h("h2", null, "Explore All Subjects"),
    h("p", null, "Choose a subject or continent to explore its quiz."),
    h("ul", { className: "subject-directory-list" },
      quizTopics.map(([topic, content]) =>
        h("li", { key: topic },
          h("a", { href: `/quiz/${topic}` }, content.title.replace(/^(Explore|Discover) /, ""))
        )
      )
    ),
    h("p", { className: "subject-directory-more" },
      h("a", { href: "/learn" }, "Learning Guides"),
      " · ",
      h("a", { href: "/play/mini-games" }, "Mini-Games")
    )
  );
}
