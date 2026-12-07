import type { Locale, Question } from "./types";

/** Read a question aloud. Returns false if the device has no voice for the language. */
export function speak(question: Question, lang: Locale): boolean {
  if (!("speechSynthesis" in window)) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  // Voices load asynchronously; an empty list means "not known yet", so just try.
  const voices = synth.getVoices();
  const voice = voices.find((v) => v.lang.toLowerCase().startsWith(lang));
  if (voices.length > 0 && !voice) return false;
  const utterance = new SpeechSynthesisUtterance(`${question.question}. ${question.options.join(". ")}`);
  utterance.lang = voice?.lang ?? lang;
  if (voice) utterance.voice = voice;
  synth.speak(utterance);
  return true;
}

export function stopSpeaking(): void {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}
