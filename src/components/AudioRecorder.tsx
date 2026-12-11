import React, { useState, useRef, useEffect } from "react";
import {
  Mic,
  Square,
  Play,
  Pause,
  RotateCcw,
  Upload,
  Volume2,
  AlertCircle,
  Loader2,
  Shuffle,
  CheckCircle2,
  Activity,
} from "lucide-react";
import { playTtsAudio, stopAudio } from "../utils/audioPlayer";
import { getApiHeaders } from "../utils/apiKey";
import { CartoonPhonetics } from "./Illustrations";
import { PracticePrompt } from "../types";

interface AudioRecorderProps {
  onAudioReady: (audioBase64: string, mimeType: string, durationSec: number) => void;
  onClearAudio: () => void;
  hasAudio: boolean;
  disabled?: boolean;
  onAnalyze?: () => void;
  isAnalyzing?: boolean;
  promptToRead?: string;
  selectedPrompt?: PracticePrompt | null;
  onShufflePrompt?: () => void;
}

// 3 curated sample voice scenarios for instant testing
const SAMPLE_VOICE_CASES = [
  {
    id: "th-slip",
    title: "Common /θ/ & /ð/ Sound Slip",
    subtitle: "Pronounces 'thirty' with /s/ and 'Thursday' with /t/",
    prompt: "Thirty-three thousand people thought that Thursday was their thirty-first birthday.",
    voice: "Zephyr",
  },
  {
    id: "ed-ending",
    title: "Past Tense -ED Syllable Slip",
    subtitle: "Pronounces 'walked' as /wɔːkɪd/ adding extra syllable",
    prompt: "Yesterday, she walked to the office, called her colleagues, and decided on the final plan.",
    voice: "Puck",
  },
  {
    id: "fluent-model",
    title: "Fluent Native Baseline",
    subtitle: "Clear pronunciation with natural syllable stress",
    prompt: "In my previous position, I successfully managed cross-functional projects and delivered strategic solutions.",
    voice: "Kore",
  },
];

export const AudioRecorder: React.FC<AudioRecorderProps> = ({
  onAudioReady,
  onClearAudio,
  hasAudio,
  disabled = false,
  onAnalyze,
  isAnalyzing = false,
  promptToRead,
  selectedPrompt,
  onShufflePrompt,
}) => {
  // Mode & Tabs
  const [activeTab, setActiveTab] = useState<"mic" | "upload">("mic");
  const [teleprompterMode, setTeleprompterMode] = useState<"plain" | "syllables" | "ipa">("plain");
  const [visualizerMode, setVisualizerMode] = useState<"waveform" | "spectrum">("spectrum");

  // Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0); // 0 to 100 for live mic feedback
  const [micError, setMicError] = useState<string | null>(null);

  // Playback & Model Audio
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [previewCurrentTime, setPreviewCurrentTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [isPlayingPromptAudio, setIsPlayingPromptAudio] = useState(false);
  const [promptSpeechRate, setPromptSpeechRate] = useState<"normal" | "slow">("normal");
  const [promptVoice, setPromptVoice] = useState<"Kore" | "Zephyr">("Kore");
  const [clickedWord, setClickedWord] = useState<string | null>(null);

  // Sample Audio Library & Soundcheck
  const [showSampleMenu, setShowSampleMenu] = useState(false);
  const [isGeneratingDemo, setIsGeneratingDemo] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);
  const [isTestingMic, setIsTestingMic] = useState(false);
  const [testMicLevel, setTestMicLevel] = useState(0);

  // Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const micTestTimeoutRef = useRef<any>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      cleanupMediaStream();
      if (timerRef.current) clearInterval(timerRef.current);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (micTestTimeoutRef.current) clearTimeout(micTestTimeoutRef.current);
      stopAudio();
    };
  }, []);

  // Keyboard shortcut: Spacebar to toggle recording (when not focused on input/textarea)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        const target = e.target as HTMLElement;
        const isInputField =
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable;
        if (isInputField) return;

        // Prevent page scroll on Space
        e.preventDefault();

        if (isRecording) {
          stopRecording();
        } else if (!hasAudio && !disabled && activeTab === "mic") {
          startRecording();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isRecording, hasAudio, disabled, activeTab]);

  const cleanupMediaStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    setAudioLevel(0);
  };

  // Live Canvas Waveform & Spectrum Visualizer
  const drawVisualizer = () => {
    const canvas = canvasRef.current;
    if (!canvas || !analyserRef.current) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      animationFrameRef.current = requestAnimationFrame(render);

      // Instantaneous RMS volume level for feedback meter
      analyser.getByteTimeDomainData(dataArray);
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        const val = (dataArray[i] - 128) / 128;
        sum += val * val;
      }
      const rms = Math.sqrt(sum / bufferLength);
      const level = Math.min(100, Math.round(rms * 280));
      setAudioLevel(level);

      // Studio canvas background
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Center baseline rule
      ctx.strokeStyle = "#E2E8F0";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, canvas.height / 2);
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();

      if (visualizerMode === "waveform") {
        // Continuous Oscilloscope Time-Domain Wave
        ctx.beginPath();
        const sliceWidth = (canvas.width * 1.0) / bufferLength;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const v = dataArray[i] / 128.0;
          const y = (v * canvas.height) / 2;
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
          x += sliceWidth;
        }
        ctx.lineTo(canvas.width, canvas.height / 2);
        ctx.fillStyle = "rgba(46, 168, 255, 0.14)";
        ctx.fill();

        ctx.lineWidth = 2;
        ctx.strokeStyle = "#4942D4";
        ctx.beginPath();
        x = 0;
        for (let i = 0; i < bufferLength; i++) {
          const v = dataArray[i] / 128.0;
          const y = (v * canvas.height) / 2;
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
          x += sliceWidth;
        }
        ctx.stroke();
      } else {
        // Multi-Band Studio Frequency Bars (Spectrum)
        const freqData = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(freqData);

        const barCount = 36;
        const barWidth = canvas.width / barCount - 3;
        const step = Math.floor(freqData.length / barCount);

        const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        grad.addColorStop(0, "#2EA8FF");
        grad.addColorStop(0.55, "#4942D4");
        grad.addColorStop(1, "#F41D48");

        for (let i = 0; i < barCount; i++) {
          const value = freqData[i * step] || 0;
          const percent = value / 255;
          const barHeight = Math.max(4, percent * (canvas.height - 18));
          const x = i * (barWidth + 3) + 6;
          const y = (canvas.height - barHeight) / 2;

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, 3);
          ctx.fill();
        }
      }
    };

    render();
  };

  // Soundcheck: Test Mic Levels without recording
  const handleTestMic = async () => {
    if (isTestingMic) {
      if (micTestTimeoutRef.current) clearTimeout(micTestTimeoutRef.current);
      cleanupMediaStream();
      setIsTestingMic(false);
      setTestMicLevel(0);
      return;
    }

    setMicError(null);
    setIsTestingMic(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const pollLevel = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteTimeDomainData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const val = (dataArray[i] - 128) / 128;
          sum += val * val;
        }
        const rms = Math.sqrt(sum / dataArray.length);
        setTestMicLevel(Math.min(100, Math.round(rms * 320)));
        animationFrameRef.current = requestAnimationFrame(pollLevel);
      };
      pollLevel();

      // Automatically end test after 5 seconds
      micTestTimeoutRef.current = setTimeout(() => {
        cleanupMediaStream();
        setIsTestingMic(false);
        setTestMicLevel(0);
      }, 5000);
    } catch (err: any) {
      console.error("Mic test error:", err);
      setMicError("Microphone check failed. Please grant permission in your browser.");
      setIsTestingMic(false);
    }
  };

  const startRecording = async () => {
    setMicError(null);
    audioChunksRef.current = [];
    cleanupMediaStream();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const possibleTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
        "audio/mp4",
      ];
      let selectedType = "audio/webm";
      for (const t of possibleTypes) {
        if (MediaRecorder.isTypeSupported(t)) {
          selectedType = t;
          break;
        }
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType: selectedType });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        cleanupMediaStream();
        const audioBlob = new Blob(audioChunksRef.current, { type: selectedType });
        if (audioBlob.size === 0) {
          setMicError("No audio was recorded. Please check your microphone.");
          return;
        }

        if (audioUrl) URL.revokeObjectURL(audioUrl);
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);

        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64Data = (reader.result as string).split(",")[1];
          onAudioReady(base64Data, selectedType, duration);
        };
      };

      mediaRecorder.start(100);
      setIsRecording(true);
      setIsPaused(false);
      setDuration(0);

      timerRef.current = setInterval(() => {
        setDuration((prev) => {
          if (prev >= 60) {
            stopRecording();
            return 60;
          }
          return prev + 1;
        });
      }, 1000);

      setTimeout(() => {
        drawVisualizer();
      }, 50);
    } catch (err: any) {
      console.error("Microphone access error:", err);
      let msg = "Could not access microphone.";
      const errStr = (err?.message || err?.name || String(err)).toLowerCase();
      if (
        err.name === "NotAllowedError" ||
        err.name === "PermissionDeniedError" ||
        errStr.includes("permission denied") ||
        errStr.includes("not allowed")
      ) {
        msg =
          "Microphone access was blocked or denied by your browser. Please allow microphone permissions in your browser URL bar, or click 'Use sample voice clip' below to test immediately.";
      } else if (
        err.name === "NotFoundError" ||
        err.name === "DevicesNotFoundError" ||
        errStr.includes("not found")
      ) {
        msg =
          "No microphone hardware was detected. Please connect a microphone or use the Upload File tab.";
      } else {
        msg = `Microphone error (${err?.message || "unknown"}). Try uploading an audio file or loading sample speech.`;
      }
      setMicError(msg);
      setIsRecording(false);
      setIsPaused(false);
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.pause();
      if (timerRef.current) clearInterval(timerRef.current);
      setIsPaused(true);
    }
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "paused") {
      mediaRecorderRef.current.resume();
      timerRef.current = setInterval(() => {
        setDuration((prev) => (prev >= 60 ? 60 : prev + 1));
      }, 1000);
      setIsPaused(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsRecording(false);
    setIsPaused(false);
  };

  const handleReset = () => {
    stopRecording();
    cleanupMediaStream();
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setIsPlayingPreview(false);
    setPreviewCurrentTime(0);
    setDuration(0);
    setMicError(null);
    onClearAudio();
  };

  // Preview Playback & Scrubbing
  const togglePreviewPlayback = () => {
    if (!previewAudioRef.current) return;
    if (isPlayingPreview) {
      previewAudioRef.current.pause();
      setIsPlayingPreview(false);
    } else {
      previewAudioRef.current.playbackRate = playbackSpeed;
      previewAudioRef.current.play().catch(() => {});
      setIsPlayingPreview(true);
    }
  };

  const handleTimelineScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!previewAudioRef.current || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, clickX / rect.width));
    const targetTime = percentage * (previewAudioRef.current.duration || duration);
    previewAudioRef.current.currentTime = targetTime;
    setPreviewCurrentTime(targetTime);
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    if (previewAudioRef.current) {
      previewAudioRef.current.playbackRate = speed;
    }
  };

  // Hear Native Model for the Practice Phrase
  const handlePlayPromptModel = async () => {
    if (!promptToRead) return;
    if (isPlayingPromptAudio) {
      stopAudio();
      setIsPlayingPromptAudio(false);
      return;
    }

    setIsPlayingPromptAudio(true);
    await playTtsAudio({
      text: promptToRead,
      slow: promptSpeechRate === "slow",
      voice: promptVoice,
      onStart: () => setIsPlayingPromptAudio(true),
      onEnd: () => setIsPlayingPromptAudio(false),
      onError: () => setIsPlayingPromptAudio(false),
    });
  };

  // Click single word to hear native pronunciation
  const handleWordClick = async (word: string) => {
    const cleanWord = word.replace(/[^a-zA-Z'-]/g, "");
    if (!cleanWord) return;

    setClickedWord(cleanWord);
    await playTtsAudio({
      text: cleanWord,
      slow: true,
      voice: promptVoice,
      onEnd: () => setClickedWord(null),
      onError: () => setClickedWord(null),
    });
  };

  const handleShuffleClick = () => {
    if (isShuffling || !onShufflePrompt) return;
    setIsShuffling(true);
    onShufflePrompt();
    setTimeout(() => setIsShuffling(false), 500);
  };

  // File Upload Handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setMicError(null);
    if (!file.type.startsWith("audio/")) {
      setMicError("Please select an audio file (.mp3, .wav, .m4a, .webm, .ogg).");
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      setMicError("Audio file exceeds 25MB limit. Please upload a shorter clip.");
      return;
    }

    if (audioUrl) URL.revokeObjectURL(audioUrl);
    const url = URL.createObjectURL(file);
    setAudioUrl(url);

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = () => {
      const base64Data = (reader.result as string).split(",")[1];
      const tempAudio = new Audio(url);
      tempAudio.onloadedmetadata = () => {
        const dur = Math.round(tempAudio.duration) || 5;
        setDuration(dur);
        onAudioReady(base64Data, file.type || "audio/mp3", dur);
      };
      tempAudio.onerror = () => {
        setDuration(5);
        onAudioReady(base64Data, file.type || "audio/mp3", 5);
      };
    };
  };

  // Load a Pre-recorded Sample Voice
  const handleLoadSampleScenario = async (sampleCase: typeof SAMPLE_VOICE_CASES[0]) => {
    setIsGeneratingDemo(true);
    setShowSampleMenu(false);
    setMicError(null);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 7000);

      const res = await fetch("/api/tts", {
        method: "POST",
        headers: getApiHeaders(),
        body: JSON.stringify({
          text: sampleCase.prompt,
          voice: sampleCase.voice,
        }),
        signal: controller.signal,
      }).catch(() => null);

      clearTimeout(timeoutId);

      if (res && res.ok) {
        const data = await res.json();
        if (data.audioBase64) {
          const mime = data.mimeType || "audio/wav";
          const byteCharacters = atob(data.audioBase64);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: mime });

          if (audioUrl) URL.revokeObjectURL(audioUrl);
          const url = URL.createObjectURL(blob);
          setAudioUrl(url);
          setDuration(6);
          onAudioReady(data.audioBase64, mime, 6);
          return;
        }
      }

      // Harmonic synthesized fallback
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx({ sampleRate: 16000 });
      const durationSeconds = 4.5;
      const numSamples = Math.floor(ctx.sampleRate * durationSeconds);
      const audioBuffer = ctx.createBuffer(1, numSamples, ctx.sampleRate);
      const channelData = audioBuffer.getChannelData(0);

      for (let i = 0; i < numSamples; i++) {
        const t = i / ctx.sampleRate;
        const f0 = 135 + 18 * Math.sin(2 * Math.PI * 1.4 * t);
        const envelope = Math.sin((Math.PI * t) / durationSeconds);
        const s =
          0.5 * Math.sin(2 * Math.PI * f0 * t) +
          0.3 * Math.sin(2 * Math.PI * f0 * 2 * t) +
          0.2 * Math.sin(2 * Math.PI * f0 * 3 * t);
        channelData[i] = s * envelope * 0.4;
      }

      const wavBytes = createWavFromAudioBuffer(channelData, ctx.sampleRate);
      let binary = "";
      for (let i = 0; i < wavBytes.byteLength; i++) {
        binary += String.fromCharCode(wavBytes[i]);
      }
      const base64Wav = btoa(binary);

      const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: "audio/wav" });
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
      setDuration(5);
      onAudioReady(base64Wav, "audio/wav", 5);
    } catch (err: any) {
      console.warn("Could not load demo audio:", err);
      setMicError("Sample audio could not be synthesized. Please use the Upload File tab.");
    } finally {
      setIsGeneratingDemo(false);
    }
  };

  const createWavFromAudioBuffer = (samples: Float32Array, sampleRate: number): Uint8Array => {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    view.setUint32(0, 0x52494646, false); // "RIFF"
    view.setUint32(4, 36 + samples.length * 2, true);
    view.setUint32(8, 0x57415645, false); // "WAVE"
    view.setUint32(12, 0x666d7420, false); // "fmt "
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    view.setUint32(36, 0x64617461, false); // "data"
    view.setUint32(40, samples.length * 2, true);

    let offset = 44;
    for (let i = 0; i < samples.length; i++, offset += 2) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Uint8Array(buffer);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  // 24 equalizer bar heights for the idle studio aesthetic
  const idleEqualizerBars = [
    12, 20, 36, 16, 48, 28, 54, 38, 62, 45, 58, 32, 50, 22, 40, 18, 30, 14, 26, 44, 32, 20, 15, 10
  ];

  return (
    <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 p-3.5 sm:p-6 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between h-full lg:min-h-[590px]">
      <div>
        {/* 1. Clean Studio Top Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-b border-slate-100 pb-2.5 sm:pb-4 mb-3 sm:mb-5">
          {/* Record vs Upload Segmented Control */}
          <div className="flex items-center bg-slate-100/90 p-0.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab("mic")}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "mic"
                  ? "bg-white text-slate-950 shadow-2xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Mic className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Record</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("upload")}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "upload"
                  ? "bg-white text-slate-950 shadow-2xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Upload className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Upload</span>
            </button>
          </div>

          {/* Right Quiet Utility Actions */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 text-[11px] sm:text-xs">
            {activeTab === "mic" && !isRecording && !hasAudio && (
              <button
                type="button"
                onClick={handleTestMic}
                className={`flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  isTestingMic
                    ? "text-[#4942D4] font-medium"
                    : "text-slate-500 hover:text-slate-900"
                }`}
                title="Test microphone input levels"
              >
                <Activity className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span>{isTestingMic ? `Mic ${testMicLevel}%` : "Test mic"}</span>
              </button>
            )}

            {!hasAudio && !isRecording && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowSampleMenu(!showSampleMenu)}
                  disabled={isGeneratingDemo || disabled}
                  className="text-slate-500 hover:text-[#4942D4] font-medium transition-colors cursor-pointer whitespace-nowrap"
                  title="Load a sample ESL voice recording"
                >
                  {isGeneratingDemo ? "Loading..." : "Sample voice"}
                </button>

                {showSampleMenu && (
                  <div className="absolute right-0 top-full mt-2 w-[min(18rem,calc(100vw-2rem))] sm:w-80 bg-white rounded-xl sm:rounded-2xl border border-slate-200/90 shadow-[0_12px_36px_rgba(30,27,94,0.12)] p-1.5 sm:p-2 z-30">
                    <div className="px-2.5 py-1.5 text-[11px] sm:text-xs font-medium text-slate-500 border-b border-slate-100">
                      Sample recordings
                    </div>
                    <div className="divide-y divide-slate-100 mt-1">
                      {SAMPLE_VOICE_CASES.map((sc) => (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => handleLoadSampleScenario(sc)}
                          className="w-full text-left px-2.5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl hover:bg-[#EEF0FF]/60 transition-colors cursor-pointer"
                        >
                          <div className="text-[11px] sm:text-xs font-medium text-slate-900">
                            {sc.title}
                          </div>
                          <div className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                            {sc.subtitle}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 2. Hardware / Mic Error Alert */}
        {micError && (
          <div className="mb-3.5 sm:mb-5 p-3 sm:p-4 bg-[#FFF1F3] border border-[#F41D48]/25 rounded-xl text-[11px] sm:text-xs text-rose-950 space-y-2.5 sm:space-y-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-[#F41D48] mt-0.5" />
              <div className="leading-relaxed">{micError}</div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-2 border-t border-[#F41D48]/15">
              <button
                type="button"
                onClick={() => handleLoadSampleScenario(SAMPLE_VOICE_CASES[0])}
                disabled={isGeneratingDemo || disabled}
                className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-[#4942D4] hover:bg-[#3B34B8] text-white text-[11px] sm:text-xs font-medium transition-colors cursor-pointer"
              >
                Try sample voice
              </button>
              <button
                type="button"
                onClick={() => {
                  setMicError(null);
                  setActiveTab("upload");
                }}
                className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] sm:text-xs font-medium transition-colors cursor-pointer"
              >
                Upload file
              </button>
              <button
                type="button"
                onClick={startRecording}
                className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] sm:text-xs font-medium transition-colors cursor-pointer"
              >
                Retry mic
              </button>
            </div>
          </div>
        )}

        {/* 3. Interactive Practice Phrase Teleprompter */}
        {promptToRead && (
          <div className="mb-3.5 sm:mb-6 pb-3.5 sm:pb-5 border-b border-slate-100 space-y-2.5 sm:space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
              <div className="flex items-center gap-1.5 sm:gap-2 text-slate-500">
                <span className="font-medium text-slate-700">Read aloud</span>
                {selectedPrompt?.targetPhonemes && selectedPrompt.targetPhonemes.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-medium text-[#0284C7]">
                      {selectedPrompt.targetPhonemes.join(" ")}
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                <div className="flex items-center bg-slate-100/90 p-0.5 rounded-lg text-[10px] sm:text-[11px]">
                  <button
                    type="button"
                    onClick={() => setTeleprompterMode("plain")}
                    className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md transition-colors cursor-pointer ${
                      teleprompterMode === "plain"
                        ? "bg-white text-slate-950 font-medium shadow-2xs"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    Text
                  </button>
                  <button
                    type="button"
                    onClick={() => setTeleprompterMode("syllables")}
                    className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md transition-colors cursor-pointer ${
                      teleprompterMode === "syllables"
                        ? "bg-white text-slate-950 font-medium shadow-2xs"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    Stress
                  </button>
                  {selectedPrompt?.phoneticTranscription && (
                    <button
                      type="button"
                      onClick={() => setTeleprompterMode("ipa")}
                      className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md transition-colors cursor-pointer ${
                        teleprompterMode === "ipa"
                          ? "bg-white text-slate-950 font-medium shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      IPA
                    </button>
                  )}
                </div>

                {onShufflePrompt && (
                  <button
                    type="button"
                    onClick={handleShuffleClick}
                    disabled={isRecording || isAnalyzing}
                    className="p-1 sm:p-1.5 rounded-lg text-slate-500 hover:text-[#4942D4] hover:bg-slate-100 transition-colors cursor-pointer"
                    title="Next phrase"
                  >
                    <Shuffle
                      className={`w-3.5 h-3.5 transition-transform duration-300 ${
                        isShuffling ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setPromptVoice((prev) => (prev === "Kore" ? "Zephyr" : "Kore"))
                  }
                  disabled={isPlayingPromptAudio}
                  className="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] text-slate-500 hover:text-slate-950 hover:bg-slate-100 transition-colors cursor-pointer"
                  title="Switch model coach voice"
                >
                  {promptVoice}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPromptSpeechRate((prev) => (prev === "normal" ? "slow" : "normal"))
                  }
                  disabled={isPlayingPromptAudio}
                  className="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-mono tabular-nums text-slate-600 hover:text-slate-950 hover:bg-slate-100 transition-colors cursor-pointer"
                  title="Toggle normal (1.0x) vs slow (0.75x) speed"
                >
                  {promptSpeechRate === "slow" ? "0.75x" : "1.0x"}
                </button>

                <button
                  type="button"
                  onClick={handlePlayPromptModel}
                  className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-[11px] sm:text-xs font-medium transition-colors cursor-pointer ${
                    isPlayingPromptAudio
                      ? "bg-[#4942D4] text-white"
                      : "text-[#4942D4] hover:bg-[#EEF0FF]"
                  }`}
                >
                  <Volume2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  <span>{isPlayingPromptAudio ? "Stop" : "Listen"}</span>
                </button>
              </div>
            </div>

            {/* Teleprompter Text */}
            <div className="py-1.5 sm:py-3 text-center select-text">
              {teleprompterMode === "plain" && (
                <div className="text-[17px] sm:text-[1.6rem] font-serif text-slate-900 leading-[1.45] sm:leading-[1.5] max-w-2xl mx-auto">
                  “
                  {promptToRead.split(" ").map((word, idx) => {
                    const clean = word.replace(/[^a-zA-Z'-]/g, "");
                    const isWordActive = clickedWord && clickedWord === clean;
                    return (
                      <span
                        key={idx}
                        onClick={() => handleWordClick(word)}
                        className={`inline-block px-0.5 sm:px-1 mx-0.5 rounded-md cursor-pointer transition-colors ${
                          isWordActive
                            ? "bg-[#EEF0FF] text-[#2E279D]"
                            : "hover:bg-[#EBF6FF] hover:text-[#4942D4]"
                        }`}
                        title={`Click to hear "${word}"`}
                      >
                        {word}
                      </span>
                    );
                  })}
                  ”
                </div>
              )}

              {teleprompterMode === "syllables" && (
                <div className="text-sm sm:text-lg font-mono text-slate-800 leading-relaxed max-w-2xl mx-auto py-1 sm:py-2">
                  {selectedPrompt?.syllableBreakdown || promptToRead}
                </div>
              )}

              {teleprompterMode === "ipa" && selectedPrompt?.phoneticTranscription && (
                <div className="text-sm sm:text-lg font-mono text-[#4942D4] leading-relaxed max-w-2xl mx-auto py-1 sm:py-2">
                  {selectedPrompt.phoneticTranscription}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-slate-400">
              <span>
                {clickedWord
                  ? `Playing "${clickedWord}"...`
                  : "Tap any word to hear pronunciation"}
              </span>
              {selectedPrompt?.focusHint && (
                <span className="text-slate-500">{selectedPrompt.focusHint}</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 4. Visualizer & Controls */}
      {activeTab === "mic" && (
        <div className="flex flex-col items-center justify-center space-y-3 sm:space-y-5">
          {/* Refined Studio Visualizer Stage */}
          <div className="w-full h-24 sm:h-36 bg-gradient-to-b from-[#F8FAFC] to-white rounded-xl sm:rounded-2xl overflow-hidden relative border border-slate-200/80 flex items-center justify-center">
            {/* Visualizer Mode Toggle */}
            <div className="absolute top-2 right-2.5 sm:top-3 sm:right-3.5 z-20 flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px]">
              <button
                type="button"
                onClick={() => setVisualizerMode("spectrum")}
                className={`transition-colors cursor-pointer ${
                  visualizerMode === "spectrum"
                    ? "text-[#4942D4] font-semibold"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                Spectrum
              </button>
              <span className="text-slate-300">/</span>
              <button
                type="button"
                onClick={() => setVisualizerMode("waveform")}
                className={`transition-colors cursor-pointer ${
                  visualizerMode === "waveform"
                    ? "text-[#4942D4] font-semibold"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                Wave
              </button>
            </div>

            <canvas
              ref={canvasRef}
              width={560}
              height={144}
              className={`w-full h-full object-cover transition-opacity duration-200 ${
                isRecording ? "opacity-100" : "opacity-0 absolute pointer-events-none"
              }`}
            />

            {/* Live Recording HUD */}
            {isRecording && (
              <>
                <div className="absolute top-2 left-2.5 sm:top-3 sm:left-3.5 z-20 flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs text-slate-600">
                  <div className="w-10 sm:w-14 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-75 rounded-full ${
                        audioLevel > 80
                          ? "bg-[#F41D48]"
                          : audioLevel > 15
                          ? "bg-[#2EA8FF]"
                          : "bg-slate-400"
                      }`}
                      style={{ width: `${audioLevel}%` }}
                    />
                  </div>
                  <span className="hidden sm:inline font-mono text-[11px] tabular-nums text-slate-500">
                    {audioLevel > 20 ? "Clear" : "Quiet"}
                  </span>
                </div>

                <div className="absolute top-2 sm:top-3 inset-x-0 mx-auto w-max z-20 flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-mono tabular-nums font-medium">
                  <span
                    className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${
                      isPaused ? "bg-[#E5A800]" : "bg-[#F41D48] animate-pulse"
                    }`}
                  />
                  <span className={isPaused ? "text-amber-700" : "text-[#F41D48]"}>
                    {isPaused ? "Paused" : "Rec"} {formatTime(duration)} / 1:00
                  </span>
                </div>
              </>
            )}

            {/* Idle Stage */}
            {!isRecording && !hasAudio && (
              <div className="relative z-10 flex flex-col items-center justify-center px-3 sm:px-4 text-center">
                <div className="flex items-center gap-3 sm:gap-3.5 mb-1.5 sm:mb-2.5">
                  <CartoonPhonetics className="w-10 h-10 hidden sm:block" />
                  <div className="flex items-center gap-1 h-5 sm:h-7">
                    {idleEqualizerBars.map((h, i) => (
                      <div
                        key={i}
                        className={`w-0.5 sm:w-1 rounded-full ${
                          i % 4 === 0
                            ? "bg-[#2EA8FF]/45"
                            : i % 4 === 1
                            ? "bg-[#4942D4]/40"
                            : i % 4 === 2
                            ? "bg-[#F41D48]/30"
                            : "bg-[#FCD31D]/65"
                        }`}
                        style={{
                          height: `${Math.max(4, h * 0.35)}px`,
                          animation: "soundBarDance 2.2s ease-in-out infinite",
                          animationDelay: `${(i * 85) % 1200}ms`,
                        }}
                      />
                    ))}
                  </div>
                </div>
                <span className="text-[11px] sm:text-xs text-slate-500">
                  {isTestingMic
                    ? `Microphone active (${testMicLevel}%)`
                    : "Tap Start Speaking to record"}
                </span>
              </div>
            )}

            {/* Captured Audio Preview */}
            {hasAudio && !isRecording && (
              <div className="relative z-10 flex flex-col items-center justify-center px-4 sm:px-6 w-full max-w-md">
                <div className="flex items-center justify-between w-full mb-1.5 sm:mb-2 text-[11px] sm:text-xs">
                  <span className="font-medium text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#4942D4]" />
                    <span>Recording ready</span>
                  </span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {formatTime(previewCurrentTime)} / {formatTime(duration)}
                  </span>
                </div>

                <div
                  onClick={handleTimelineScrub}
                  className="w-full flex items-center gap-0.5 sm:gap-1 h-6 sm:h-8 cursor-pointer py-0.5 sm:py-1"
                  title="Click to jump to position"
                >
                  {idleEqualizerBars.map((h, i) => {
                    const barPercent = i / idleEqualizerBars.length;
                    const isPlayed =
                      duration > 0 && previewCurrentTime / duration >= barPercent;

                    return (
                      <div
                        key={i}
                        className={`flex-1 rounded-full transition-colors duration-100 ${
                          isPlayed
                            ? "bg-[#4942D4]"
                            : isPlayingPreview
                            ? "bg-[#2EA8FF]/55"
                            : "bg-slate-200 hover:bg-slate-300"
                        }`}
                        style={{
                          height: `${Math.max(5, (h / 62) * 20)}px`,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 5. Control Deck */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 w-full">
            {!isRecording && !hasAudio && (
              <>
                <button
                  type="button"
                  onClick={startRecording}
                  disabled={disabled}
                  className="flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl bg-[#4942D4] hover:bg-[#3B34B8] text-white font-medium text-xs sm:text-sm shadow-[0_3px_12px_rgba(73,66,212,0.28)] transition-all duration-150 disabled:opacity-50 cursor-pointer whitespace-nowrap active:scale-[0.99]"
                >
                  <Mic className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Start Speaking</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleLoadSampleScenario(SAMPLE_VOICE_CASES[0])}
                  disabled={isGeneratingDemo || disabled}
                  className="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium text-xs sm:text-sm transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {isGeneratingDemo ? "Loading..." : "Try Sample"}
                </button>
              </>
            )}

            {isRecording && (
              <>
                <button
                  type="button"
                  onClick={isPaused ? resumeRecording : pauseRecording}
                  className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                >
                  {isPaused ? (
                    <>
                      <Play className="w-3.5 h-3.5 fill-slate-700" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={stopRecording}
                  className="flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl bg-[#F41D48] hover:bg-[#DC163E] text-white font-medium text-xs sm:text-sm shadow-[0_3px_12px_rgba(244,29,72,0.28)] transition-colors cursor-pointer tabular-nums"
                >
                  <Square className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-white" />
                  <span>Stop ({formatTime(duration)})</span>
                </button>
              </>
            )}

            {hasAudio && !isRecording && (
              <>
                <button
                  type="button"
                  onClick={togglePreviewPlayback}
                  className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-medium text-xs sm:text-sm border border-slate-200 transition-colors cursor-pointer"
                >
                  {isPlayingPreview ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-slate-800" />
                      <span>Listen</span>
                    </>
                  )}
                </button>

                <div className="flex items-center bg-slate-100/90 rounded-lg sm:rounded-xl p-0.5 text-[11px] sm:text-xs font-mono tabular-nums">
                  {[0.8, 1.0, 1.2].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleSpeedChange(s)}
                      className={`px-2 sm:px-2.5 py-1 rounded-md sm:rounded-lg transition-colors cursor-pointer ${
                        playbackSpeed === s
                          ? "bg-white text-slate-950 font-medium shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retake</span>
                </button>

                {onAnalyze && (
                  <button
                    type="button"
                    onClick={onAnalyze}
                    disabled={isAnalyzing}
                    className="flex items-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-[#4942D4] hover:bg-[#3B34B8] text-white font-medium text-xs sm:text-sm shadow-[0_3px_12px_rgba(73,66,212,0.28)] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Analyzing...</span>
                      </>
                    ) : (
                      <span>Analyze Speech →</span>
                    )}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* 6. Upload File Tab */}
      {activeTab === "upload" && (
        <div className="py-6 sm:py-10 flex flex-col items-center justify-center border border-dashed border-slate-300 bg-slate-50/70 rounded-xl sm:rounded-2xl p-4 sm:p-6 text-center">
          <Upload className="w-4 h-4 sm:w-5 sm:h-5 text-[#2EA8FF] mb-2 sm:mb-2.5" />
          <h4 className="text-xs sm:text-sm font-serif font-semibold text-slate-900 mb-1">
            Upload an audio recording
          </h4>
          <p className="text-[11px] sm:text-xs text-slate-500 mb-3.5 sm:mb-4 max-w-xs">
            MP3, WAV, M4A, WEBM, or OGG up to 25 MB
          </p>
          <label className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-[#4942D4] hover:bg-[#3B34B8] text-white text-xs font-medium shadow-[0_2px_10px_rgba(73,66,212,0.24)] cursor-pointer transition-colors">
            <span>Choose File</span>
            <input
              type="file"
              accept="audio/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          {hasAudio && (
            <div className="mt-4 sm:mt-5 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 p-2.5 sm:p-3 bg-white rounded-xl border border-slate-200 w-full max-w-md">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePreviewPlayback}
                  className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 text-[11px] sm:text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  {isPlayingPreview ? (
                    <>
                      <Pause className="w-3 h-3" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 fill-slate-800" />
                      <span>Play</span>
                    </>
                  )}
                </button>
                <span className="text-[11px] sm:text-xs text-slate-500 font-mono tabular-nums">
                  {formatTime(duration)}
                </span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                {onAnalyze && (
                  <button
                    type="button"
                    onClick={onAnalyze}
                    disabled={isAnalyzing}
                    className="px-3 sm:px-4 py-1 sm:py-1.5 rounded-lg bg-[#4942D4] hover:bg-[#3B34B8] text-white text-[11px] sm:text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isAnalyzing ? "Analyzing..." : "Analyze →"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-[11px] sm:text-xs text-slate-400 hover:text-slate-700 px-1.5 sm:px-2 py-1 cursor-pointer"
                  title="Remove audio"
                >
                  Remove
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Hidden audio element for preview playback */}
      {audioUrl && (
        <audio
          ref={previewAudioRef}
          src={audioUrl}
          onTimeUpdate={() => {
            if (previewAudioRef.current) {
              setPreviewCurrentTime(previewAudioRef.current.currentTime);
            }
          }}
          onEnded={() => {
            setIsPlayingPreview(false);
            setPreviewCurrentTime(0);
          }}
          className="hidden"
        />
      )}
    </div>
  );
};
