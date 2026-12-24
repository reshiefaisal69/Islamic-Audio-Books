import type { Narrator } from "./types";

// Male narrators only, as requested. Microsoft voices are shared by the
// free Edge service and Azure AI Speech; Google has its own catalogue.

export const MICROSOFT_NARRATORS: Narrator[] = [
  { id: "asad", name: "Asad", language: "ur", gender: "male", accent: "Pakistani Urdu", voice: "ur-PK-AsadNeural", locale: "ur-PK" },
  { id: "salman", name: "Salman", language: "ur", gender: "male", accent: "Indian Urdu", voice: "ur-IN-SalmanNeural", locale: "ur-IN" },
  { id: "andrew", name: "Andrew", language: "en", gender: "male", accent: "American, warm", voice: "en-US-AndrewNeural", locale: "en-US" },
  { id: "christopher", name: "Christopher", language: "en", gender: "male", accent: "American, deep", voice: "en-US-ChristopherNeural", locale: "en-US" },
  { id: "ryan", name: "Ryan", language: "en", gender: "male", accent: "British", voice: "en-GB-RyanNeural", locale: "en-GB" },
  { id: "prabhat", name: "Prabhat", language: "en", gender: "male", accent: "Indian English", voice: "en-IN-PrabhatNeural", locale: "en-IN" },
];

export const GOOGLE_NARRATORS: Narrator[] = [
  { id: "ur-wavenet-b", name: "Wavenet B", language: "ur", gender: "male", accent: "Indian Urdu", voice: "ur-IN-Wavenet-B", locale: "ur-IN" },
  { id: "ur-standard-b", name: "Standard B", language: "ur", gender: "male", accent: "Indian Urdu, lighter", voice: "ur-IN-Standard-B", locale: "ur-IN" },
  { id: "en-neural2-d", name: "Neural2 D", language: "en", gender: "male", accent: "American", voice: "en-US-Neural2-D", locale: "en-US" },
  { id: "en-neural2-j", name: "Neural2 J", language: "en", gender: "male", accent: "American, bright", voice: "en-US-Neural2-J", locale: "en-US" },
  { id: "en-gb-neural2-b", name: "Neural2 B", language: "en", gender: "male", accent: "British", voice: "en-GB-Neural2-B", locale: "en-GB" },
  { id: "en-in-neural2-b", name: "Neural2 B (India)", language: "en", gender: "male", accent: "Indian English", voice: "en-IN-Neural2-B", locale: "en-IN" },
];
