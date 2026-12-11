import React, { useState } from "react";
import {
  ArrowRight,
  RotateCcw,
  Copy,
  Check,
  BookmarkPlus,
  Volume2,
} from "lucide-react";
import { TextAnalysisResult } from "../types";
import { playTtsAudio, stopAudio } from "../utils/audioPlayer";

interface TextResultsProps {
  results: TextAnalysisResult;
  onReset: () => void;
  onSaveSession: () => void;
  isSaved?: boolean;
}

export const TextResults: React.FC<TextResultsProps> = ({
  results,
  onReset,
  onSaveSession,
  isSaved = false,
}) => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [copiedRegister, setCopiedRegister] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [rewriteInput, setRewriteInput] = useState("");
  const [rewriteFeedback, setRewriteFeedback] = useState<string | null>(null);

  const handlePlayAudio = async (text: string) => {
    if (isPlayingAudio) {
      stopAudio();
      setIsPlayingAudio(false);
      return;
    }

    setIsPlayingAudio(true);
    await playTtsAudio({
      text,
      slow: false,
      voice: "Kore",
      onStart: () => setIsPlayingAudio(true),
      onEnd: () => setIsPlayingAudio(false),
      onError: () => setIsPlayingAudio(false),
    });
  };

  const handleCopy = (text: string, registerName?: string) => {
    navigator.clipboard.writeText(text);
    if (registerName) {
      setCopiedRegister(registerName);
      setTimeout(() => setCopiedRegister(null), 2000);
    } else {
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    }
  };

  const handleCheckRewrite = () => {
    const cleanRewrite = rewriteInput.trim().toLowerCase().replace(/[.,!?;:]/g, "");
    const cleanTarget = results.correctedText.trim().toLowerCase().replace(/[.,!?;:]/g, "");

    if (!cleanRewrite) return;

    if (cleanRewrite === cleanTarget) {
      setRewriteFeedback("Exact match. You incorporated all grammar and vocabulary revisions.");
    } else {
      const targetWords = cleanTarget.split(/\s+/);
      const userWords = cleanRewrite.split(/\s+/);
      const matches = userWords.filter((w) => targetWords.includes(w)).length;
      const accuracy = Math.round((matches / Math.max(targetWords.length, 1)) * 100);

      if (accuracy >= 80) {
        setRewriteFeedback(`Strong revision (${accuracy}% overlap with the suggested version).`);
      } else {
        setRewriteFeedback("Good start. Compare the highlighted changes with the corrected version above.");
      }
    }
  };

  const availableCategories = Array.from(
    new Set(results.corrections.map((c) => c.type || "Grammar"))
  );

  const filteredCorrections =
    activeFilter === "all"
      ? results.corrections
      : results.corrections.filter((c) => (c.type || "Grammar").toLowerCase() === activeFilter.toLowerCase());

  const statusLabel = (val: string) => {
    if (val === "strong") return <span className="text-[#4942D4] font-medium">Strong</span>;
    if (val === "needs-work") return <span className="text-[#B47B00] font-medium">Needs work</span>;
    return <span className="text-[#F41D48] font-medium">Missing</span>;
  };

  return (
    <div className="space-y-3 sm:space-y-5">
      {/* 1. Header & Overview */}
      <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 p-3.5 sm:p-6 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] space-y-3 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 pb-3 sm:pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg sm:text-2xl font-serif font-semibold text-slate-900">
              Writing Review
            </h2>
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 mt-1 sm:mt-1.5 text-[11px] sm:text-xs text-slate-500 tabular-nums">
              <span>CEFR <strong className="text-slate-900">{results.cefrLevel || "B1"}</strong></span>
              <span aria-hidden="true">·</span>
              <span>{results.corrections.length} {results.corrections.length === 1 ? "revision" : "revisions"}</span>
              {results.structureAnalysis && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Coherence <strong className="text-[#4942D4]">{results.structureAnalysis.coherenceScore}%</strong></span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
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
              className="inline-flex items-center gap-1 sm:gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-medium bg-[#4942D4] hover:bg-[#3B34B8] text-white shadow-[0_2px_10px_rgba(73,66,212,0.26)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>New Draft</span>
            </button>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
          {results.overallAssessment || results.encouragingSummary}
        </p>
      </div>

      {/* 2. Original vs Corrected Comparison */}
      <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 p-3.5 sm:p-6 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between pb-2.5 sm:pb-3 border-b border-slate-100">
          <h3 className="text-sm sm:text-base font-serif font-semibold text-slate-900">
            Comparison
          </h3>
          <div className="flex items-center gap-2.5 sm:gap-3 text-[11px] sm:text-xs text-slate-600">
            <button
              type="button"
              onClick={() => handlePlayAudio(results.correctedText)}
              className="inline-flex items-center gap-1 sm:gap-1.5 hover:text-[#4942D4] transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{isPlayingAudio ? "Stop" : "Listen"}</span>
            </button>
            <button
              type="button"
              onClick={() => handleCopy(results.correctedText)}
              className="inline-flex items-center gap-1 sm:gap-1.5 hover:text-[#4942D4] transition-colors cursor-pointer"
            >
              {copiedText ? <Check className="w-3.5 h-3.5 text-[#4942D4]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedText ? "Copied" : "Copy"}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="space-y-1 sm:space-y-1.5">
            <span className="text-[11px] sm:text-xs text-slate-400 block">Original</span>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {results.originalText}
            </p>
          </div>

          <div className="space-y-1 sm:space-y-1.5 pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-slate-100 md:pl-6">
            <span className="text-[11px] sm:text-xs text-[#4942D4] font-medium block">Polished</span>
            <p className="text-xs sm:text-sm text-slate-900 leading-relaxed whitespace-pre-line">
              {results.correctedText}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Paragraph & Essay Structure Analysis */}
      {results.structureAnalysis && (
        <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 p-3.5 sm:p-6 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] space-y-3.5 sm:space-y-5">
          <div className="flex items-center justify-between pb-2.5 sm:pb-3 border-b border-slate-100">
            <h3 className="text-sm sm:text-base font-serif font-semibold text-slate-900">
              Structure & Flow
            </h3>
            <span className="text-[11px] sm:text-xs text-slate-500">
              {results.writingTrack === "essay"
                ? "Essay format"
                : results.writingTrack === "paragraph"
                ? "P.E.E.L. paragraph"
                : "General draft"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-2.5 sm:space-y-3">
              <div className="flex items-center justify-between text-[11px] sm:text-xs">
                <span className="font-medium text-slate-900">Topic sentence / Thesis</span>
                <span className={results.structureAnalysis.hasTopicSentence ? "text-[#4942D4] font-medium" : "text-[#F41D48] font-medium"}>
                  {results.structureAnalysis.hasTopicSentence ? "Clear" : "Needs focus"}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {results.structureAnalysis.topicSentenceFeedback}
              </p>

              {results.structureAnalysis.essayThesisEvaluation?.suggestedThesisUpgrade && (
                <div className="pt-2 border-t border-slate-100 space-y-1">
                  <span className="text-[11px] sm:text-xs text-slate-400 block">Suggested thesis</span>
                  <p className="text-xs sm:text-sm font-serif italic text-slate-800">
                    “{results.structureAnalysis.essayThesisEvaluation.suggestedThesisUpgrade}”
                  </p>
                </div>
              )}
            </div>

            <div className="divide-y divide-slate-100 text-[11px] sm:text-xs">
              <div className="flex items-center justify-between py-1.5 sm:py-2 first:pt-0">
                <span className="text-slate-600">Point (Topic claim)</span>
                {statusLabel(results.structureAnalysis.structuralChecklist.topicSentence)}
              </div>
              <div className="flex items-center justify-between py-1.5 sm:py-2">
                <span className="text-slate-600">Explanation</span>
                {statusLabel(results.structureAnalysis.structuralChecklist.supportingDetail)}
              </div>
              <div className="flex items-center justify-between py-1.5 sm:py-2">
                <span className="text-slate-600">Evidence & examples</span>
                {statusLabel(results.structureAnalysis.structuralChecklist.evidenceExample)}
              </div>
              <div className="flex items-center justify-between py-1.5 sm:py-2 last:pb-0">
                <span className="text-slate-600">Conclusion & link</span>
                {statusLabel(results.structureAnalysis.structuralChecklist.conclusionLink)}
              </div>
            </div>
          </div>

          <div className="pt-3 sm:pt-4 border-t border-slate-100 space-y-1.5 sm:space-y-2">
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {results.structureAnalysis.cohesionFeedback}
            </p>
            {results.structureAnalysis.suggestedTransitions.length > 0 && (
              <p className="text-[11px] sm:text-xs text-slate-500">
                Suggested transitions:{" "}
                <span className="font-mono text-[#0284C7]">
                  {results.structureAnalysis.suggestedTransitions.join(" · ")}
                </span>
              </p>
            )}
            <p className="text-xs sm:text-sm text-slate-900 pt-1.5 sm:pt-2">
              <strong className="font-medium">Coach advice: </strong>
              {results.structureAnalysis.paragraphBreakdownTip}
            </p>
          </div>
        </div>
      )}

      {/* 4. Itemized Corrections */}
      <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 p-3.5 sm:p-6 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] space-y-3 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 pb-2.5 sm:pb-3 border-b border-slate-100">
          <h3 className="text-sm sm:text-base font-serif font-semibold text-slate-900">
            Grammar & Phrasing Notes
          </h3>

          {availableCategories.length > 1 && (
            <div className="flex items-center gap-2.5 sm:gap-3 text-[11px] sm:text-xs overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setActiveFilter("all")}
                className={`cursor-pointer whitespace-nowrap ${
                  activeFilter === "all" ? "text-[#4942D4] font-semibold" : "text-slate-400 hover:text-slate-800"
                }`}
              >
                All ({results.corrections.length})
              </button>
              {availableCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveFilter(cat)}
                  className={`cursor-pointer whitespace-nowrap ${
                    activeFilter.toLowerCase() === cat.toLowerCase()
                      ? "text-[#4942D4] font-semibold"
                      : "text-slate-400 hover:text-slate-800"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="divide-y divide-slate-100">
          {filteredCorrections.map((corr, idx) => (
            <div key={idx} className="py-3 sm:py-4 first:pt-0 last:pb-0 space-y-1.5 sm:space-y-2">
              <span className="text-[11px] sm:text-xs text-slate-400 block">
                {corr.type || "Grammar"}
              </span>

              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs sm:text-sm">
                <span className="line-through text-[#F41D48]">“{corr.original}”</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-[#4942D4] font-medium">“{corr.corrected}”</span>
              </div>

              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {corr.ruleExplanation}
              </p>

              <p className="text-[11px] sm:text-xs text-slate-500">
                Tip: {corr.futureSuggestion}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Alternative Registers & Vocabulary */}
      {results.phrasingAlternatives && results.phrasingAlternatives.length > 0 && (
        <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 p-3.5 sm:p-6 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] space-y-3 sm:space-y-4">
          <h3 className="text-sm sm:text-base font-serif font-semibold text-slate-900 pb-2.5 sm:pb-3 border-b border-slate-100">
            Tone & Register Options
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {results.phrasingAlternatives.map((alt, idx) => (
              <div
                key={idx}
                className="space-y-1.5 sm:space-y-2 pt-3 first:pt-0 md:pt-0 border-t first:border-t-0 md:border-t-0 md:border-l md:first:border-l-0 border-slate-100 md:pl-5 md:first:pl-0"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900">
                    {alt.register}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(alt.phrasing, alt.register)}
                    className="text-slate-400 hover:text-[#4942D4] p-1 cursor-pointer"
                    title="Copy"
                  >
                    {copiedRegister === alt.register ? (
                      <Check className="w-3.5 h-3.5 text-[#4942D4]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <p className="text-xs sm:text-sm font-serif italic text-slate-800 leading-relaxed">
                  “{alt.phrasing}”
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed">
                  {alt.whyItWorks}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {results.vocabularyUpgrades && results.vocabularyUpgrades.length > 0 && (
        <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 p-3.5 sm:p-6 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] space-y-3 sm:space-y-4">
          <h3 className="text-sm sm:text-base font-serif font-semibold text-slate-900 pb-2.5 sm:pb-3 border-b border-slate-100">
            Vocabulary Upgrades
          </h3>

          <div className="divide-y divide-slate-100">
            {results.vocabularyUpgrades.map((vocab, idx) => (
              <div key={idx} className="py-2.5 sm:py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <span className="line-through text-slate-400">{vocab.originalWord}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-serif font-semibold text-[#4942D4]">{vocab.suggestedWord}</span>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-600">{vocab.nuance}</p>
                <p className="text-[11px] sm:text-xs font-serif italic text-slate-500">“{vocab.exampleSentence}”</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. Rewrite Practice */}
      <div className="p-3.5 sm:p-6 bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] space-y-2.5 sm:space-y-3">
        <h4 className="text-sm sm:text-base font-serif font-semibold text-slate-900">
          Practice Rewrite
        </h4>
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-2.5">
          <input
            type="text"
            value={rewriteInput}
            onChange={(e) => {
              setRewriteInput(e.target.value);
              setRewriteFeedback(null);
            }}
            placeholder="Rewrite your sentence applying the feedback..."
            className="flex-1 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl bg-slate-50/70 border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#4942D4]"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCheckRewrite();
            }}
          />
          <button
            type="button"
            onClick={handleCheckRewrite}
            disabled={!rewriteInput.trim()}
            className="px-4 py-2 sm:py-2.5 rounded-lg sm:rounded-xl bg-[#4942D4] hover:bg-[#3B34B8] text-white text-xs font-medium shadow-[0_2px_10px_rgba(73,66,212,0.24)] transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            Check Revision
          </button>
        </div>

        {rewriteFeedback && (
          <p className="text-[11px] sm:text-xs text-[#4942D4] font-medium pt-1">{rewriteFeedback}</p>
        )}
      </div>
    </div>
  );
};
