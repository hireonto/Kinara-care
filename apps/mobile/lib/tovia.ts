// Tovia voice layer (scaffold).
// Production: LiveKit room + STT/TTS/LLM agent (same stack as HireOnto Tovia).
// This stub speaks reminders locally and returns canned answers so the
// parent UX can be tested before telephony/agent wiring.
import * as Speech from "expo-speech";

export type Reminder = { id: string; label: string; time: string };

export const demoReminders: Reminder[] = [
  { id: "med-am", label: "Subah ki dawai — Amlodipine", time: "8:00 AM" },
  { id: "call-am", label: "Kinara check-in call", time: "9:00 AM" },
  { id: "med-pm", label: "Raat ki dawai — Metformin, khane ke baad", time: "9:00 PM" },
];

export function speakReminder(reminder: Reminder) {
  Speech.speak(
    `Namaste. Main Tovia hoon, Kinara Care se. ${reminder.label} ka time ho gaya hai. Dawai le kar bata dijiye.`,
    { language: "hi-IN", rate: 0.85 },
  );
}

export async function askTovia(question: string): Promise<string> {
  // TODO: replace with LiveKit voice session + agent API.
  const q = question.toLowerCase();
  if (q.includes("doctor")) return "Kal subah 11 baje doctor ke paas jana hai. Main subah yaad dila dungi.";
  if (q.includes("dawai")) return "Aaj subah ki dawai ho gayi hai. Raat 9 baje Metformin leni hai, khane ke baad.";
  return "Samajh gayi. Main aapki baat family tak pahuncha dungi, aur roz ki report mein likh dungi.";
}
