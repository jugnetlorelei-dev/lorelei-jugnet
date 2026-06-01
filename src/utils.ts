/**
 * Decodes a base64 encoded string containing audio data and plays it
 * using a standard browser HTML5 Audio element.
 */
export async function playBase64Audio(
  base64Data: string,
  onStart: () => void,
  onEnd: () => void
): Promise<HTMLAudioElement> {
  return new Promise((resolve, reject) => {
    try {
      const binary = atob(base64Data);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      
      // Gemini TTS candidates compress speech using MP3, so audio/mpeg is the standard MIME type
      const blob = new Blob([bytes], { type: "audio/mpeg" });
      const audioUrl = URL.createObjectURL(blob);
      const audio = new Audio();
      
      let started = false;

      audio.onplay = () => {
        started = true;
        onStart();
        resolve(audio);
      };

      audio.onended = () => {
        onEnd();
        URL.revokeObjectURL(audioUrl);
      };
      
      audio.onerror = (e) => {
        URL.revokeObjectURL(audioUrl);
        if (!started) {
          reject(new Error("Audio playback failed to load or decode source data format."));
        } else {
          onEnd();
        }
      };

      audio.src = audioUrl;
      audio.play().catch((err) => {
        URL.revokeObjectURL(audioUrl);
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Fallback Speak using native SpeechSynthesis in browser.
 * Safe to run inside iframe contexts as long as triggered by a user click.
 */
export function speakWithWebSpeech(
  text: string,
  lang: "en-US" | "fr-FR",
  onStart: () => void,
  onEnd: () => void
): SpeechSynthesisUtterance | null {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    console.warn("Speech synthesis is not supported in this browser environment.");
    return null;
  }

  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  const cleanedText = text.replace(/[*#_`~]/g, ""); // Clean markdown symbols

  const utterance = new SpeechSynthesisUtterance(cleanedText);
  utterance.lang = lang;
  
  // Try to find a premium/natural female voice for the selected language
  const voices = window.speechSynthesis.getVoices();
  let voice = null;
  
  if (lang === "en-US") {
    // English preferences (Samantha, Google US English, Microsoft Zira, etc.)
    voice = voices.find(v => v.lang.startsWith("en") && v.name.includes("Google")) ||
            voices.find(v => v.lang.startsWith("en") && v.name.toLowerCase().includes("female")) ||
            voices.find(v => v.lang.startsWith("en") && (v.name.includes("Samantha") || v.name.includes("Zira"))) ||
            voices.find(v => v.lang.startsWith("en"));
  } else {
    // French preferences (Celia, Google français, etc.)
    voice = voices.find(v => v.lang.startsWith("fr") && v.name.includes("Google")) ||
            voices.find(v => v.lang.startsWith("fr") && v.name.toLowerCase().includes("female")) ||
            voices.find(v => v.lang.startsWith("fr") && v.name.includes("Celia")) ||
            voices.find(v => v.lang.startsWith("fr"));
  }

  if (voice) {
    utterance.voice = voice;
  }

  // Sound warm, natural speed
  utterance.rate = 0.95; 
  utterance.pitch = 1.05;

  utterance.onstart = () => onStart();
  utterance.onend = () => onEnd();
  utterance.onerror = (e) => {
    console.error("Web Speech error:", e);
    onEnd();
  };

  window.speechSynthesis.speak(utterance);
  return utterance;
}
