import React, { useState } from "react";
import {
  AlertCircle,
  Shuffle,
  Volume2,
} from "lucide-react";
import { AudioRecorder } from "./AudioRecorder";
import { SpeechResults } from "./SpeechResults";
import { PRACTICE_PROMPTS } from "../data/practicePrompts";
import { PracticePrompt, SpeechAnalysisResult } from "../types";
import { playTtsAudio, stopAudio } from "../utils/audioPlayer";
import { getApiHeaders } from "../utils/apiKey";
import {
  SketchedLearnerCollage,
  CartoonGrammar,
  CartoonLaptop,
} from "./Illustrations";

interface SpeechModeProps {
  onSaveSession: (result: SpeechAnalysisResult) => void;
  savedSessions: string[];
  onSwitchToSoundLab?: () => void;
}

export const SpeechMode: React.FC<SpeechModeProps> = ({
  onSaveSession,
  savedSessions,
  onSwitchToSoundLab,
}) => {
  const [practiceType, setPracticeType] = useState<"challenge" | "custom" | "free">("challenge");
  const [selectedPrompt, setSelectedPrompt] = useState<PracticePrompt>(PRACTICE_PROMPTS[0]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [playingPromptId, setPlayingPromptId] = useState<string | null>(null);
  const [customPromptText, setCustomPromptText] = useState(PRACTICE_PROMPTS[0].text);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [audioMimeType, setAudioMimeType] = useState<string>("audio/webm");
  const [, setAudioDuration] = useState<number>(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<SpeechAnalysisResult | null>(null);

  // Mobile segmented view tab (Drills vs Studio)
  const [mobileActiveView, setMobileActiveView] = useState<"drills" | "studio">("studio");

  const handleAudioReady = (base64: string, mimeType: string, durationSec: number) => {
    setAudioBase64(base64);
    setAudioMimeType(mimeType);
    setAudioDuration(durationSec);
    setAnalysisError(null);
  };

  const handleClearAudio = () => {
    setAudioBase64(null);
    setAudioDuration(0);
  };

  const handleSelectPrompt = (prompt: PracticePrompt) => {
    setSelectedPrompt(prompt);
    setCustomPromptText(prompt.text);
    setPracticeType("challenge");
    setMobileActiveView("studio");
  };

  const handleRandomPrompt = () => {
    const random = PRACTICE_PROMPTS[Math.floor(Math.random() * PRACTICE_PROMPTS.length)];
    setSelectedPrompt(random);
    setCustomPromptText(random.text);
  };

  const handlePlayDrillAudio = async (e: React.MouseEvent, prompt: PracticePrompt) => {
    e.stopPropagation();
    if (playingPromptId === prompt.id) {
      stopAudio();
      setPlayingPromptId(null);
      return;
    }

    setPlayingPromptId(prompt.id);
    await playTtsAudio({
      text: prompt.text,
      slow: false,
      voice: "Kore",
      onStart: () => setPlayingPromptId(prompt.id),
      onEnd: () => setPlayingPromptId(null),
      onError: () => setPlayingPromptId(null),
    });
  };

  const handleRetryPrompt = (text: string) => {
    setAnalysisResult(null);
    setAudioBase64(null);
    setPracticeType("custom");
    setCustomPromptText(text);
  };

  const handleAnalyze = async () => {
    if (!audioBase64) {
      setAnalysisError("Please record your voice or upload an audio file first.");
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError(null);

    const refText =
      practiceType === "free" ? undefined : customPromptText.trim() || undefined;

    try {
      const res = await fetch("/api/analyze-speech", {
        method: "POST",
        headers: getApiHeaders(),
        body: JSON.stringify({
          audioBase64,
          mimeType: audioMimeType,
          referencePrompt: refText,
        }),
      });

      const contentType = res.headers.get("content-type") || "";
      let responsePayload: any = null;

      if (contentType.includes("application/json")) {
        responsePayload = await res.json().catch(() => null);
      } else {
        const textPayload = await res.text().catch(() => "");
        throw new Error(
          `Server returned unexpected format (${res.status}). ${
            textPayload.includes("<!doctype")
              ? "The server is starting up. Please try again in a moment."
              : textPayload.slice(0, 100)
          }`
        );
      }

      if (!res.ok) {
        throw new Error(
          responsePayload?.error ||
            `Server responded with status ${res.status}. Please check your recording and try again.`
        );
      }

      if (!responsePayload || !responsePayload.pronunciationErrors) {
        throw new Error("Received an incomplete analysis from the speech coach. Please try again.");
      }

      const data: SpeechAnalysisResult = responsePayload;
      data.createdAt = new Date().toISOString();
      if (refText) {
        data.referencePrompt = refText;
      }

      setAnalysisResult(data);
    } catch (err: any) {
      console.error("Speech analysis error:", err);
      setAnalysisError(
        err.message || "Failed to analyze speech. Please verify your connection and audio clarity."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setAnalysisResult(null);
    setAudioBase64(null);
    setAnalysisError(null);
  };

  const filteredPrompts = PRACTICE_PROMPTS.filter(
    (p) => selectedCategory === "all" || p.category === selectedCategory
  );

  return (
    <div className="max-w-6xl mx-auto space-y-3 sm:space-y-5">
      {analysisResult ? (
        <div className="max-w-5xl mx-auto">
          <SpeechResults
            results={analysisResult}
            onReset={handleReset}
            onSaveSession={() => onSaveSession(analysisResult)}
            isSaved={savedSessions.includes(analysisResult.createdAt)}
            onRetryPrompt={handleRetryPrompt}
          />
        </div>
      ) : (
        <div className="space-y-2.5 sm:space-y-4">
          {/* Hand-Drawn Cartoon Learner Strip (aligned flush with studio grid) */}
          <SketchedLearnerCollage
            activeCategory={selectedCategory}
            onSelectCategory={(cat) => {
              if (cat === "Grammar" || selectedCategory === cat) {
                setSelectedCategory("all");
              } else {
                setSelectedCategory(cat);
              }
              setPracticeType("challenge");
            }}
          />

          {/* Mobile View Toggle */}
          <div className="flex lg:hidden items-center justify-center">
            <div className="inline-flex items-center bg-white/95 backdrop-blur-md p-0.5 sm:p-1 rounded-lg sm:rounded-xl border border-slate-200/80 shadow-2xs text-[11px] sm:text-xs font-medium">
              <button
                type="button"
                onClick={() => setMobileActiveView("drills")}
                className={`px-3.5 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-colors cursor-pointer ${
                  mobileActiveView === "drills"
                    ? "bg-[#4942D4] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Drills
              </button>
              <button
                type="button"
                onClick={() => setMobileActiveView("studio")}
                className={`px-3.5 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-colors cursor-pointer ${
                  mobileActiveView === "studio"
                    ? "bg-[#4942D4] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Recorder
              </button>
            </div>
          </div>

          {/* 2-Column Split Studio Workbench */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5 items-stretch">
            {/* LEFT COLUMN: Practice Mode & Drills (5 cols) */}
            <div
              className={`lg:col-span-5 ${
                mobileActiveView === "drills" ? "block" : "hidden lg:block"
              }`}
            >
              <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] p-3.5 sm:p-6 flex flex-col max-h-[70vh] sm:max-h-none sm:h-[560px] lg:h-[590px]">
                {/* Mode Segmented Switcher */}
                <div className="flex items-center justify-between gap-2 pb-2.5 sm:pb-4 border-b border-slate-100">
                  <div className="flex items-center bg-slate-100/90 p-0.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => {
                        setPracticeType("challenge");
                        setCustomPromptText(selectedPrompt.text);
                      }}
                      className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                        practiceType === "challenge"
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      Drills
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPracticeType("custom");
                        setCustomPromptText("");
                      }}
                      className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                        practiceType === "custom"
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      Custom
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPracticeType("free");
                        setCustomPromptText("");
                      }}
                      className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                        practiceType === "free"
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      Free Speech
                    </button>
                  </div>

                  {practiceType === "challenge" && (
                    <button
                      type="button"
                      onClick={handleRandomPrompt}
                      className="p-1.5 sm:p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-[#4942D4] transition-colors shrink-0 cursor-pointer"
                      title="Random drill"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Practice Drills Mode */}
                {practiceType === "challenge" && (
                  <>
                    {/* Quiet Category Filter Strip */}
                    <div className="flex items-center gap-3 sm:gap-3.5 overflow-x-auto no-scrollbar py-2 sm:py-3 border-b border-slate-100 text-[11px] sm:text-xs">
                      {[
                        { id: "all", label: "All" },
                        { id: "Pronunciation Drills", label: "Phonemes" },
                        { id: "Past Tense -ed", label: "-ED" },
                        { id: "Workplace & Career", label: "Work" },
                        { id: "Everyday English", label: "Daily" },
                        { id: "Idioms & Fluency", label: "Idioms" },
                      ].map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCategory(cat.id)}
                          className={`whitespace-nowrap transition-colors cursor-pointer pb-0.5 border-b-2 ${
                            selectedCategory === cat.id
                              ? "text-[#4942D4] font-semibold border-[#4942D4]"
                              : "text-slate-400 hover:text-slate-800 border-transparent"
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    {/* Clean Hairline-Divided Drill List */}
                    <div className="flex-1 overflow-y-auto divide-y divide-slate-100/80 -mx-1.5 sm:-mx-2 px-1.5 sm:px-2 py-1">
                      {filteredPrompts.map((prompt) => {
                        const isSelected = selectedPrompt.id === prompt.id;
                        const isPlayingThis = playingPromptId === prompt.id;

                        return (
                          <div
                            key={prompt.id}
                            onClick={() => handleSelectPrompt(prompt)}
                            className={`py-2 sm:py-3 px-2.5 sm:px-3 my-0.5 sm:my-1 rounded-lg sm:rounded-xl text-left transition-all duration-150 cursor-pointer ${
                              isSelected
                                ? "bg-[#EEF0FF]/75 ring-1 ring-[#4942D4]/25"
                                : "hover:bg-slate-50/90"
                            }`}
                          >
                            <div className="flex items-baseline justify-between gap-2 mb-0.5 sm:mb-1">
                              <span
                                className={`text-xs sm:text-sm font-serif font-semibold truncate ${
                                  isSelected ? "text-[#1E1B5E]" : "text-slate-900"
                                }`}
                              >
                                {prompt.title}
                              </span>
                              <span className="text-[10px] sm:text-[11px] font-mono text-[#0284C7] font-medium shrink-0">
                                {prompt.targetPhonemes.join(" ")}
                              </span>
                            </div>

                            <p className="text-[11px] sm:text-xs text-slate-600 line-clamp-2 leading-relaxed">
                              “{prompt.text}”
                            </p>

                            <div className="mt-1.5 sm:mt-2 flex items-center justify-between text-[10px] sm:text-[11px] text-slate-400">
                              <span>{prompt.level}</span>
                              <button
                                type="button"
                                onClick={(e) => handlePlayDrillAudio(e, prompt)}
                                className={`inline-flex items-center gap-1 font-medium transition-colors cursor-pointer ${
                                  isPlayingThis
                                    ? "text-[#4942D4]"
                                    : "text-slate-500 hover:text-[#4942D4]"
                                }`}
                                title="Listen to native model audio"
                              >
                                <Volume2 className="w-3 h-3" />
                                <span>{isPlayingThis ? "Playing" : "Listen"}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Quiet Footer Tip */}
                    <div className="pt-2.5 sm:pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3 text-[11px] sm:text-xs text-slate-500">
                      <span className="truncate">{selectedPrompt.focusHint}</span>
                      {onSwitchToSoundLab && (
                        <button
                          type="button"
                          onClick={onSwitchToSoundLab}
                          className="text-[#4942D4] font-medium hover:underline underline-offset-4 shrink-0 cursor-pointer"
                        >
                          Sound Lab →
                        </button>
                      )}
                    </div>
                  </>
                )}

                {/* Custom Phrase Mode */}
                {practiceType === "custom" && (
                  <div className="flex-1 flex flex-col justify-between pt-3 sm:pt-4 space-y-3 sm:space-y-4">
                    <div className="space-y-3 sm:space-y-4">
                      <div className="flex items-center gap-2.5 sm:gap-3">
                        <CartoonGrammar className="w-8 h-8 sm:w-10 sm:h-10 shrink-0" />
                        <div>
                          <h3 className="text-xs sm:text-sm font-serif font-semibold text-slate-900">
                            Custom Phrase
                          </h3>
                          <p className="text-[11px] sm:text-xs text-slate-500">
                            Enter any sentence to practice aloud.
                          </p>
                        </div>
                      </div>

                      <textarea
                        value={customPromptText}
                        onChange={(e) => setCustomPromptText(e.target.value)}
                        placeholder="e.g. I'd like to schedule our quarterly review for Thursday afternoon."
                        rows={3}
                        className="w-full p-2.5 sm:p-3.5 rounded-lg sm:rounded-xl border border-slate-200 bg-slate-50/70 text-slate-900 text-xs sm:text-sm focus:outline-none focus:bg-white focus:border-[#4942D4] resize-none leading-relaxed transition-colors"
                      />

                      <div className="space-y-1">
                        <span className="text-[11px] sm:text-xs text-slate-400 block">
                          Sample phrases
                        </span>
                        <div className="divide-y divide-slate-100">
                          {[
                            "I look forward to discussing the quarterly metrics with our executive team.",
                            "Could you please clarify whether the shipment was dispatched yesterday?",
                            "The research participants particularly appreciated the thorough methodology.",
                          ].map((sample, sIdx) => (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={() => setCustomPromptText(sample)}
                              className="w-full text-left text-[11px] sm:text-xs py-2 sm:py-2.5 text-slate-600 hover:text-[#4942D4] transition-colors cursor-pointer line-clamp-1"
                            >
                              “{sample}”
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] sm:text-xs text-slate-500 pt-2.5 sm:pt-3.5 border-t border-slate-100">
                      Type a sentence above, then switch to Recorder to speak it.
                    </p>
                  </div>
                )}

                {/* Free Speech Mode */}
                {practiceType === "free" && (
                  <div className="flex-1 flex flex-col justify-between pt-3 sm:pt-4 space-y-3 sm:space-y-4">
                    <div className="space-y-3 sm:space-y-4">
                      <div className="flex items-center gap-2.5 sm:gap-3">
                        <CartoonLaptop className="w-8 h-8 sm:w-10 sm:h-10 shrink-0" />
                        <div>
                          <h3 className="text-xs sm:text-sm font-serif font-semibold text-slate-900">
                            Free Speech
                          </h3>
                          <p className="text-[11px] sm:text-xs text-slate-500">
                            Speak naturally without a script.
                          </p>
                        </div>
                      </div>

                      <div className="divide-y divide-slate-100">
                        {[
                          {
                            title: "Introduce yourself",
                            desc: "Share your background, work, and goals for English.",
                          },
                          {
                            title: "Recent accomplishment",
                            desc: "Practice past tense by describing a problem you solved.",
                          },
                          {
                            title: "Explain a hobby",
                            desc: "Focus on natural pacing, rhythm, and linking words.",
                          },
                        ].map((topic, tIdx) => (
                          <div key={tIdx} className="py-2.5 sm:py-3.5 space-y-0.5">
                            <div className="text-xs sm:text-sm font-serif font-semibold text-slate-900">
                              {topic.title}
                            </div>
                            <div className="text-[11px] sm:text-xs text-slate-500 leading-relaxed">
                              {topic.desc}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <p className="text-[11px] sm:text-xs text-slate-500 pt-2.5 sm:pt-3.5 border-t border-slate-100">
                      Press Start Speaking whenever you are ready.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Recording Studio Console (7 cols) */}
            <div
              className={`lg:col-span-7 ${
                mobileActiveView === "studio" ? "block" : "hidden lg:block"
              }`}
            >
              <AudioRecorder
                onAudioReady={handleAudioReady}
                onClearAudio={handleClearAudio}
                hasAudio={!!audioBase64}
                disabled={isAnalyzing}
                onAnalyze={handleAnalyze}
                isAnalyzing={isAnalyzing}
                promptToRead={practiceType !== "free" ? customPromptText : undefined}
                selectedPrompt={practiceType === "challenge" ? selectedPrompt : null}
                onShufflePrompt={practiceType === "challenge" ? handleRandomPrompt : undefined}
              />

              {analysisError && (
                <div className="mt-3 sm:mt-4 p-3 sm:p-4 bg-[#FFF1F3] border border-[#F41D48]/25 rounded-xl flex items-start gap-2 text-[11px] sm:text-xs text-rose-900">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#F41D48]" />
                  <div>{analysisError}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
