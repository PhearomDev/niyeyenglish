import React, { useState } from "react";
import {
  Volume2,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  Copy,
  Check,
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { SpeechAnalysisResult, PronunciationError } from "../types";
import { playTtsAudio, stopAudio } from "../utils/audioPlayer";
import { CartoonCat, CartoonMouthGuide } from "./Illustrations";

interface SpeechResultsProps {
  results: SpeechAnalysisResult;
  onReset: () => void;
  onSaveSession: () => void;
  isSaved?: boolean;
  onRetryPrompt?: (phrase: string) => void;
}

export const SpeechResults: React.FC<SpeechResultsProps> = ({
  results,
  onReset,
  onSaveSession,
  isSaved = false,
  onRetryPrompt,
}) => {
  const [selectedWordIndex, setSelectedWordIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"pronunciation" | "grammar" | "native">("pronunciation");
  const [playingWord, setPlayingWord] = useState<string | null>(null);
  const [isPlayingFull, setIsPlayingFull] = useState(false);
  const [isPlayingAllWords, setIsPlayingAllWords] = useState(false);
  const [copiedFull, setCopiedFull] = useState(false);

  const errors = results.pronunciationErrors || [];
  const selectedError: PronunciationError | undefined = errors[selectedWordIndex] || errors[0];

  const handlePlayWordAudio = async (word: string, slow = false) => {
    const playKey = `${word}:${slow ? "slow" : "normal"}`;
    if (playingWord === playKey) {
      stopAudio();
      setPlayingWord(null);
      return;
    }

    setPlayingWord(playKey);
    await playTtsAudio({
      text: word,
      slow,
      voice: "Kore",
      onStart: () => setPlayingWord(playKey),
      onEnd: () => setPlayingWord(null),
      onError: () => setPlayingWord(null),
    });
  };

  const handlePlayFullAudio = async () => {
    if (isPlayingFull) {
      stopAudio();
      setIsPlayingFull(false);
      return;
    }

    setIsPlayingFull(true);
    await playTtsAudio({
      text: results.correctedFullText,
      slow: false,
      voice: "Kore",
      onStart: () => setIsPlayingFull(true),
      onEnd: () => setIsPlayingFull(false),
      onError: () => setIsPlayingFull(false),
    });
  };

  const handlePlayAllWords = async () => {
    if (isPlayingAllWords) {
      stopAudio();
      setIsPlayingAllWords(false);
      return;
    }

    setIsPlayingAllWords(true);
    for (let i = 0; i < errors.length; i++) {
      const err = errors[i];
      setSelectedWordIndex(i);
      setPlayingWord(`${err.word}:normal`);
      await playTtsAudio({
        text: err.word,
        slow: false,
        voice: "Kore",
      });
      await new Promise((r) => setTimeout(r, 450));
    }
    setPlayingWord(null);
    setIsPlayingAllWords(false);
  };

  const handleCopyFull = () => {
    navigator.clipboard.writeText(results.correctedFullText);
    setCopiedFull(true);
    setTimeout(() => setCopiedFull(false), 2000);
  };

  const handlePrevWord = () => {
    if (errors.length === 0) return;
    setSelectedWordIndex((prev) => (prev > 0 ? prev - 1 : errors.length - 1));
  };

  const handleNextWord = () => {
    if (errors.length === 0) return;
    setSelectedWordIndex((prev) => (prev < errors.length - 1 ? prev + 1 : 0));
  };

  return (
    <div className="space-y-3 sm:space-y-5">
      {/* 1. Clean Summary Header & Tabular Score Meters */}
      <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 p-3.5 sm:p-6 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div className="space-y-2.5 sm:space-y-3">
            <h2 className="text-lg sm:text-2xl font-serif font-semibold text-slate-900">
              Speech Review
            </h2>
            <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-3 sm:gap-6 text-[11px] sm:text-xs text-slate-500 tabular-nums">
              {[
                { label: "Clarity", value: results.clarityScore, barClass: "bg-[#2EA8FF]", textClass: "text-[#0284C7]" },
                { label: "Pronunciation", value: results.pronunciationScore, barClass: "bg-[#4942D4]", textClass: "text-[#4942D4]" },
                { label: "Grammar", value: results.grammarScore, barClass: "bg-slate-800", textClass: "text-slate-900" },
              ].map((metric) => (
                <div key={metric.label} className="sm:min-w-[104px] space-y-1">
                  <div className="flex items-baseline justify-between gap-1.5 sm:gap-3">
                    <span className="truncate">{metric.label}</span>
                    <strong className={`font-mono font-semibold ${metric.textClass}`}>
                      {metric.value}%
                    </strong>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${metric.barClass}`}
                      style={{ width: `${Math.min(100, Math.max(0, metric.value))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            {onRetryPrompt && (
              <button
                type="button"
                onClick={() => onRetryPrompt(results.referencePrompt || results.correctedFullText)}
                className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span>Retry</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSaveSession}
              disabled={isSaved}
              className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-medium border transition-colors cursor-pointer ${
                isSaved
                  ? "bg-[#EEF0FF] text-[#4942D4] border-[#4942D4]/30"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {isSaved ? <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <BookmarkPlus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
              <span>{isSaved ? "Saved" : "Save"}</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-medium bg-[#4942D4] hover:bg-[#3B34B8] text-white shadow-[0_2px_10px_rgba(73,66,212,0.26)] transition-colors cursor-pointer"
            >
              New Recording
            </button>
          </div>
        </div>

        {/* Clean Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 pt-3 sm:pt-4 mt-3.5 sm:mt-5 border-t border-slate-100">
          <div className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab("pronunciation")}
              className={`pb-1.5 font-medium transition-colors cursor-pointer border-b-2 whitespace-nowrap ${
                activeTab === "pronunciation"
                  ? "border-[#4942D4] text-slate-950 font-semibold"
                  : "border-transparent text-slate-500 hover:text-slate-900"
              }`}
            >
              Pronunciation <span className="font-mono text-[11px] sm:text-xs text-slate-400 ml-1 tabular-nums">{errors.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("grammar")}
              className={`pb-1.5 font-medium transition-colors cursor-pointer border-b-2 whitespace-nowrap ${
                activeTab === "grammar"
                  ? "border-[#4942D4] text-slate-950 font-semibold"
                  : "border-transparent text-slate-500 hover:text-slate-900"
              }`}
            >
              Grammar <span className="font-mono text-[11px] sm:text-xs text-slate-400 ml-1 tabular-nums">{results.grammarMistakes?.length || 0}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("native")}
              className={`pb-1.5 font-medium transition-colors cursor-pointer border-b-2 whitespace-nowrap ${
                activeTab === "native"
                  ? "border-[#4942D4] text-slate-950 font-semibold"
                  : "border-transparent text-slate-500 hover:text-slate-900"
              }`}
            >
              Polished Phrasing
            </button>
          </div>

          {activeTab === "pronunciation" && errors.length > 1 && (
            <button
              type="button"
              onClick={handlePlayAllWords}
              className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-[#4942D4] hover:text-[#2E279D] transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{isPlayingAllWords ? "Playing..." : "Play all words"}</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. PRONUNCIATION TAB */}
      {activeTab === "pronunciation" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5 items-start">
          {/* LEFT: Assessment, Transcript, Word List */}
          <div className="lg:col-span-5 bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 p-3.5 sm:p-6 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] space-y-3.5 sm:space-y-5">
            {/* Coach Note */}
            <div className="flex items-start gap-3">
              <CartoonCat className="w-10 h-10 shrink-0 hidden sm:block" />
              <div className="space-y-1">
                <span className="text-[11px] sm:text-xs font-medium text-slate-400 block">
                  Coach note
                </span>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                  {results.overallAssessment}
                </p>
              </div>
            </div>

            {/* Spoken Transcript */}
            <div className="pt-3 sm:pt-4 border-t border-slate-100 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-400">
                <span>Transcript</span>
                <button
                  type="button"
                  onClick={handlePlayFullAudio}
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-[#4942D4] font-medium cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{isPlayingFull ? "Stop" : "Hear model"}</span>
                </button>
              </div>
              <p className="text-xs sm:text-sm font-serif text-slate-800 leading-relaxed">
                “{results.transcript}”
              </p>
            </div>

            {/* Sound Corrections List */}
            <div className="pt-3 sm:pt-4 border-t border-slate-100 space-y-2">
              <span className="text-[11px] sm:text-xs font-medium text-slate-400 block">
                Words to focus on
              </span>

              {errors.length === 0 ? (
                <div className="py-5 sm:py-6 text-center text-slate-600 space-y-1">
                  <CheckCircle2 className="w-5 h-5 text-[#4942D4] mx-auto" />
                  <p className="text-xs">Clean pronunciation across all words.</p>
                </div>
              ) : (
                <div className="max-h-[240px] sm:max-h-[300px] overflow-y-auto divide-y divide-slate-100 -mx-1.5 sm:-mx-2 px-1.5 sm:px-2">
                  {errors.map((error, idx) => {
                    const isSelected = selectedWordIndex === idx;
                    const isWordPlaying = playingWord === `${error.word}:normal`;

                    return (
                      <div
                        key={idx}
                        onClick={() => setSelectedWordIndex(idx)}
                        className={`py-2 sm:py-2.5 px-2.5 sm:px-3 my-0.5 rounded-lg sm:rounded-xl flex items-center justify-between gap-2 transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#EEF0FF]/75 ring-1 ring-[#4942D4]/25"
                            : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-baseline gap-2 min-w-0">
                          <span className="text-xs sm:text-sm font-serif font-semibold text-slate-900 truncate">
                            {error.word}
                          </span>
                          <span className="text-[11px] sm:text-xs font-mono text-[#0284C7] shrink-0">
                            {error.correctIpa}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePlayWordAudio(error.word, false);
                            }}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isWordPlaying
                                ? "bg-[#4942D4] text-white"
                                : "text-slate-400 hover:text-[#4942D4] hover:bg-slate-200/60"
                            }`}
                            title="Listen"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                          <ChevronRight
                            className={`w-3.5 h-3.5 ${
                              isSelected ? "text-[#4942D4]" : "text-slate-300"
                            }`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Detailed Word Inspector */}
          <div className="lg:col-span-7">
            {selectedError ? (
              <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 p-3.5 sm:p-6 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] space-y-4 sm:space-y-6">
                {/* Word Header */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-b border-slate-100 pb-3 sm:pb-4">
                  <div className="flex items-baseline gap-2 sm:gap-3">
                    <h3 className="text-xl sm:text-3xl font-serif font-semibold text-slate-900">
                      {selectedError.word}
                    </h3>
                    <span className="text-xs sm:text-sm font-mono text-[#0284C7] font-medium">
                      {selectedError.correctIpa}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={() => handlePlayWordAudio(selectedError.word, false)}
                      className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-medium transition-colors cursor-pointer ${
                        playingWord === `${selectedError.word}:normal`
                          ? "bg-[#4942D4] text-white"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                      }`}
                    >
                      <Volume2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span>1.0x</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePlayWordAudio(selectedError.word, true)}
                      className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono transition-colors cursor-pointer ${
                        playingWord === `${selectedError.word}:slow`
                          ? "bg-[#4942D4] text-white"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                      }`}
                    >
                      0.75x
                    </button>

                    {errors.length > 1 && (
                      <div className="flex items-center gap-0.5 sm:gap-1 ml-0.5 sm:ml-1 text-[11px] sm:text-xs font-mono tabular-nums text-slate-500">
                        <button
                          type="button"
                          onClick={handlePrevWord}
                          className="p-1 sm:p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 hover:text-slate-900 cursor-pointer"
                          title="Previous"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span>
                          {selectedWordIndex + 1}/{errors.length}
                        </span>
                        <button
                          type="button"
                          onClick={handleNextWord}
                          className="p-1 sm:p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 hover:text-slate-900 cursor-pointer"
                          title="Next"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Stress & Contrast Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-6 pb-3.5 sm:pb-5 border-b border-slate-100">
                  <div className="space-y-0.5 sm:space-y-1">
                    <span className="text-[11px] sm:text-xs text-slate-400 block">Syllable stress</span>
                    <span className="font-mono text-sm sm:text-base font-semibold text-slate-900 block">
                      {selectedError.syllableStress}
                    </span>
                  </div>

                  <div className="space-y-0.5 sm:space-y-1">
                    <span className="text-[11px] sm:text-xs text-slate-400 block">Sound shift</span>
                    <div className="flex items-center gap-2 font-mono text-xs sm:text-sm">
                      <span className="line-through text-[#F41D48]">
                        {selectedError.learnerSound}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-[#4942D4] font-semibold">
                        {selectedError.correctIpa}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Mouth Mechanics */}
                <div className="flex items-start justify-between gap-4 pb-3.5 sm:pb-5 border-b border-slate-100">
                  <div className="space-y-1 sm:space-y-1.5">
                    <span className="text-[11px] sm:text-xs text-slate-400 block">
                      Mouth & tongue position
                    </span>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {selectedError.ruleOrMouthPosition}
                    </p>
                  </div>
                  <CartoonMouthGuide className="w-12 h-12 shrink-0 hidden sm:block" />
                </div>

                {/* Practical Tip */}
                <div className="space-y-1 sm:space-y-1.5">
                  <span className="text-[11px] sm:text-xs text-slate-400 block">
                    Practice tip
                  </span>
                  <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                    {selectedError.practicalTip}
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 p-6 sm:p-10 text-center space-y-2">
                <CheckCircle2 className="w-6 h-6 text-[#4942D4] mx-auto" />
                <h4 className="text-sm sm:text-base font-serif font-semibold text-slate-900">
                  Clear pronunciation
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  No phonetic substitution errors were detected in your recording.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. GRAMMAR TAB */}
      {activeTab === "grammar" && (
        <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 p-3.5 sm:p-6 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)]">
          {results.grammarMistakes.length === 0 ? (
            <div className="py-7 sm:py-10 text-center space-y-2">
              <CheckCircle2 className="w-6 h-6 mx-auto text-[#4942D4]" />
              <p className="text-sm font-serif font-medium text-slate-900">
                No grammar issues detected
              </p>
              <p className="text-xs text-slate-500">
                Your sentence structure, tenses, and agreements were accurate.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {results.grammarMistakes.map((mistake, idx) => (
                <div key={idx} className="py-3 sm:py-4 first:pt-0 last:pb-0 space-y-1.5 sm:space-y-2">
                  <span className="text-[11px] sm:text-xs text-slate-400 block">
                    {mistake.ruleCategory}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs sm:text-sm">
                    <span className="line-through text-[#F41D48]">
                      “{mistake.originalSnippet}”
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-[#4942D4] font-medium">
                      “{mistake.correctedSnippet}”
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {mistake.explanation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. POLISHED NATIVE TAB */}
      {activeTab === "native" && (
        <div className="space-y-3 sm:space-y-5">
          <div className="p-4 sm:p-8 bg-[#1E1B5E] text-white rounded-xl sm:rounded-2xl shadow-[0_12px_36px_rgba(30,27,94,0.24)] space-y-3 sm:space-y-4">
            <div className="flex items-center justify-between text-[11px] sm:text-xs text-sky-200/90">
              <span>Polished native version</span>
              <div className="flex items-center gap-3 sm:gap-3.5">
                <button
                  type="button"
                  onClick={handlePlayFullAudio}
                  className="inline-flex items-center gap-1 sm:gap-1.5 text-indigo-100 hover:text-white transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{isPlayingFull ? "Stop" : "Listen"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyFull}
                  className="inline-flex items-center gap-1 text-indigo-100 hover:text-white transition-colors cursor-pointer"
                >
                  {copiedFull ? <Check className="w-3.5 h-3.5 text-[#FCD31D]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedFull ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>

            <p className="text-base sm:text-2xl font-serif leading-relaxed text-white">
              “{results.correctedFullText}”
            </p>
          </div>

          {results.targetedPracticePhrases && results.targetedPracticePhrases.length > 0 && (
            <div className="p-3.5 sm:p-6 bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] space-y-2.5 sm:space-y-3">
              <h4 className="text-xs sm:text-sm font-serif font-semibold text-slate-900">
                Follow-up practice
              </h4>
              <div className="divide-y divide-slate-100">
                {results.targetedPracticePhrases.map((phrase, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 sm:gap-4 py-2.5 sm:py-3 first:pt-1 last:pb-0"
                  >
                    <span className="text-xs sm:text-sm font-serif text-slate-800">
                      <span className="font-mono text-[11px] sm:text-xs text-[#2EA8FF] mr-2 sm:mr-2.5">0{idx + 1}.</span>
                      “{phrase}”
                    </span>
                    <button
                      type="button"
                      onClick={() => handlePlayWordAudio(phrase, false)}
                      className="p-1.5 text-slate-400 hover:text-[#4942D4] rounded-lg transition-colors cursor-pointer shrink-0"
                      title="Listen"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
