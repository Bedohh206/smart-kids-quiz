import { useEffect } from "react";
import { applySeoMeta, restoreInitialSeoMeta } from "../components/SeoMeta";

const quizCategories = {
  africa: { label: "Africa", type: "continent" },
  antarctica: { label: "Antarctica", type: "continent" },
  asia: { label: "Asia", type: "continent" },
  australia: { label: "Australia", type: "continent" },
  europe: { label: "Europe", type: "continent" },
  northamerica: { label: "North America", type: "continent" },
  southamerica: { label: "South America", type: "continent" },
  english: { label: "English", type: "subject" },
  math: { label: "Math", type: "subject" },
  science: { label: "Science", type: "subject" },
  biology: { label: "Biology", type: "subject" },
  chemistry: { label: "Chemistry", type: "subject" },
  geography: { label: "Geography", type: "subject" },
  health: { label: "Health Education", type: "subject" },
  history: { label: "History", type: "subject" },
  computer: { label: "Computer Science", type: "subject" },
  algebra: { label: "Algebra", type: "subject" },
  geometry: { label: "Geometry", type: "subject" },
  music: { label: "Music", type: "subject" },
  art: { label: "Art and Art History", type: "subject" },
  coding: { label: "Coding and Programming", type: "subject" },
};

export default function useSubjectSEO(slug) {
  const category = Object.prototype.hasOwnProperty.call(quizCategories, slug)
    ? quizCategories[slug]
    : null;

  useEffect(() => {
    if (!category) return;

    const description =
      category.type === "continent"
        ? `Explore ${category.label} with kid-friendly quizzes about geography, nature, culture, and history.`
        : `Practice ${category.label} with fun, age-appropriate quiz questions and interactive learning activities for kids.`;

    applySeoMeta({
      title: `${category.label} Quiz for Kids | Smart Kids Quiz`,
      description,
      canonicalPath: `/quiz/${slug}`,
    });
    return restoreInitialSeoMeta;
  }, [category, slug]);
}
