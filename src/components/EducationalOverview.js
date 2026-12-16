import React from "react";
import { educationalOverviews, overviewClosing } from "../data/educationalOverviews.js";

const h = React.createElement;

export default function EducationalOverview({ topic }) {
  const content = Object.prototype.hasOwnProperty.call(educationalOverviews, topic)
    ? educationalOverviews[topic]
    : null;
  if (!content) return null;

  return h("section", { className: "educational-overview", "aria-label": content.title },
    h("h2", null, content.title),
    h("p", null, content.intro),
    h("h3", null, "Key ideas to practice"),
    h("ul", null, content.concepts.map(([term, explanation]) =>
      h("li", { key: term }, h("strong", null, `${term}: `), explanation)
    )),
    h("h3", null, "Tips for parents and teachers"),
    h("p", null, content.tips),
    h("p", null, overviewClosing)
  );
}
