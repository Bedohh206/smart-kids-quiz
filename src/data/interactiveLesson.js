export function isInteractiveLesson(steps) {
  const validText = (value) => typeof value === "string" && value.trim().length > 0 && value.length <= 1500;
  return Array.isArray(steps) && steps.length === 4 && steps.every((step) =>
    step && typeof step === "object" &&
    validText(step.text) && validText(step.question) && validText(step.hint) &&
    Array.isArray(step.options) && step.options.length === 4 &&
    step.options.every(validText) &&
    new Set(step.options.map((option) => option.trim().toLocaleLowerCase())).size === 4 &&
    validText(step.answer) && step.options.includes(step.answer)
  );
}
