import { getApiHeaders } from "./apiKey";

// Audio player utility that uses Gemini TTS with seamless Web Speech API fallback

const audioCache = new Map<string, string>();
let currentAudioElement: HTMLAudioElement | null = null;

export interface PlayAudioOptions {
  text: string;
  slow?: boolean;
  voice?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err: any) => void;
}

export async function playTtsAudio({
  text,
  slow = false,
  voice = "Kore",
  onStart,
  onEnd,
  onError,
}: PlayAudioOptions): Promise<void> {
  const cleanText = text.trim();
  if (!cleanText) return;

  // Stop any ongoing speech synthesis or audio playback
  stopAudio();

  const cacheKey = `${voice}:${cleanText}`;

  try {
    let dataUrl: string | null = audioCache.get(cacheKey) || null;

    if (!dataUrl) {
      // Call server-side Gemini TTS
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: getApiHeaders(),
        body: JSON.stringify({
          text: cleanText,
          voice,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.audioBase64) {
          dataUrl = `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`;
          audioCache.set(cacheKey, dataUrl);
        }
      }
    }

    if (dataUrl) {
      const audio = new Audio(dataUrl);
      currentAudioElement = audio;
      audio.playbackRate = slow ? 0.75 : 1.0;

      audio.onplay = () => onStart?.();
      audio.onended = () => {
        currentAudioElement = null;
        onEnd?.();
      };
      audio.onerror = () => {
        fallbackToWebSpeech(cleanText, slow, onStart, onEnd, onError);
      };

      await audio.play();
      return;
    }

    // Fallback if server returned no audio
    fallbackToWebSpeech(cleanText, slow, onStart, onEnd, onError);
  } catch (err) {
    console.warn("TTS endpoint failed, using browser speech synthesis fallback:", err);
    fallbackToWebSpeech(cleanText, slow, onStart, onEnd, onError);
  }
}

function fallbackToWebSpeech(
  text: string,
  slow: boolean,
  onStart?: () => void,
  onEnd?: () => void,
  onError?: (err: any) => void
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onError?.(new Error("Audio playback is not supported in this browser."));
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = slow ? 0.75 : 0.95;
  utterance.pitch = 1.0;

  // Attempt to select a natural English voice
  const voices = window.speechSynthesis.getVoices();
  const englishVoice =
    voices.find((v) => v.lang.startsWith("en") && (v.name.includes("Natural") || v.name.includes("Google") || v.name.includes("Samantha") || v.name.includes("Daniel"))) ||
    voices.find((v) => v.lang.startsWith("en"));
  if (englishVoice) {
    utterance.voice = englishVoice;
  }

  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = (e) => {
    // Check if cancelled
    if (e.error === "canceled") return;
    onError?.(e);
  };

  window.speechSynthesis.speak(utterance);
}

export function stopAudio() {
  if (currentAudioElement) {
    currentAudioElement.pause();
    currentAudioElement.currentTime = 0;
    currentAudioElement = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}
