import React, { useState, useRef } from "react";
import {
  AlertCircle,
  Loader2,
  Volume2,
  VolumeX,
  Check,
  Plus,
} from "lucide-react";
import { TextResults } from "./TextResults";
import { TextAnalysisResult, WritingModeTrack } from "../types";
import { playTtsAudio, stopAudio } from "../utils/audioPlayer";
import { getApiHeaders } from "../utils/apiKey";

interface TextModeProps {
  onSaveSession: (result: TextAnalysisResult) => void;
  savedSessions: string[];
  onSwitchToSoundLab?: () => void;
}

const GUIDED_TEMPLATES = {
  paragraph: {
    title: "P.E.E.L. Paragraph",
    subtitle: "Point · Explanation · Evidence · Link",
    template: `Firstly, regular reading substantially expands a language learner's active vocabulary. When learners encounter words repeatedly in authentic contexts, they absorb subtle nuances and grammatical patterns without memorizing isolated lists. For instance, studies by linguists demonstrate that reading for just twenty minutes daily exposes students to over 1.8 million words per year. Consequently, establishing a consistent reading habit is one of the most reliable methods for achieving fluent written and spoken expression.`,
    context: "Academic / Formal Essay",
    guide: [
      { step: "Point", tip: "State your central idea in one clear topic sentence.", starter: "Firstly, " },
      { step: "Explanation", tip: "Elaborate why or how this claim holds true.", starter: "This occurs primarily because " },
      { step: "Evidence", tip: "Support with a concrete study, example, or fact.", starter: "For instance, research demonstrates that " },
      { step: "Link", tip: "Connect back to your main argument or next point.", starter: "Consequently, " },
    ],
  },
  essay: {
    title: "4-Part Essay",
    subtitle: "Thesis · Evidence · Counterpoint · Conclusion",
    template: `In recent decades, the widespread integration of digital technology has fundamentally transformed how human beings communicate. While skeptics argue that digital screens alienate individuals from real-world relationships, I firmly believe that modern communication tools have expanded global collaboration and democratized educational access.

To begin with, digital platforms enable instant international knowledge sharing that was previously impossible. Academic researchers, professionals, and students from diverse economic backgrounds can now collaborate across continents in real time. For example, open-source repositories and virtual seminars allow young researchers in developing nations to participate in cutting-edge global discussions without prohibitive travel costs.

On the other hand, critics legitimately caution that excessive screen reliance can diminish interpersonal depth and shorten attention spans. Face-to-face interactions foster empathy and subtle non-verbal comprehension that video calls cannot fully replicate.

Ultimately, while the risks of digital distraction warrant disciplined boundaries, the educational and professional empowerment facilitated by digital communication is overwhelmingly advantageous. Societies must therefore cultivate mindful technology habits rather than retreat from progress.`,
    context: "Academic / Formal Essay",
    guide: [
      { step: "Introduction", tip: "Hook the reader, add brief context, and state a clear thesis.", starter: "In recent years, " },
      { step: "Body 1", tip: "Develop your strongest argument with concrete evidence.", starter: "To begin with, " },
      { step: "Counterpoint", tip: "Acknowledge an opposing view to show depth and balance.", starter: "On the other hand, " },
      { step: "Conclusion", tip: "Restate your thesis in fresh words with a clear takeaway.", starter: "Ultimately, " },
    ],
  },
};

const TRANSITIONS_LIBRARY = [
  { category: "Addition", words: ["Furthermore,", "Moreover,", "In addition,", "Additionally,"] },
  { category: "Contrast", words: ["However,", "In contrast,", "Conversely,", "Nevertheless,"] },
  { category: "Cause & Effect", words: ["Consequently,", "Therefore,", "As a result,", "Thus,"] },
  { category: "Illustration", words: ["For instance,", "Specifically,", "To illustrate,", "In particular,"] },
  { category: "Conclusion", words: ["Ultimately,", "In summary,", "In conclusion,", "Overall,"] },
];

const COMMON_SLIP_CHIPS = [
  { label: "'I am agree' → 'I agree'", text: "I am agree with your opinion on this matter." },
  { label: "'Since 3 years' → 'For 3 years'", text: "She has been studying in London since three years." },
  { label: "'Explain me' → 'Explain to me'", text: "Could you please explain me how this procedure works?" },
  { label: "'Depend of' → 'Depend on'", text: "The final budget will depend of the client approval." },
];

export const TextMode: React.FC<TextModeProps> = ({
  onSaveSession,
  savedSessions,
}) => {
  const [inputText, setInputText] = useState("");
  const [context, setContext] = useState("Academic / Formal Essay");
  const [writingTrack, setWritingTrack] = useState<WritingModeTrack>("paragraph");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isPlayingInputAudio, setIsPlayingInputAudio] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<TextAnalysisResult | null>(null);
  const [copiedTransition, setCopiedTransition] = useState<string | null>(null);
  const [leftTab, setLeftTab] = useState<"structure" | "transitions" | "slips">("structure");
  const [mobileActiveView, setMobileActiveView] = useState<"guide" | "editor">("editor");

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handlePlayInput = async () => {
    if (!inputText.trim()) return;
    if (isPlayingInputAudio) {
      stopAudio();
      setIsPlayingInputAudio(false);
      return;
    }

    setIsPlayingInputAudio(true);
    await playTtsAudio({
      text: inputText,
      slow: false,
      voice: "Zephyr",
      onStart: () => setIsPlayingInputAudio(true),
      onEnd: () => setIsPlayingInputAudio(false),
      onError: () => setIsPlayingInputAudio(false),
    });
  };

  const handleInsertConnector = (word: string) => {
    const space = inputText.length > 0 && !inputText.endsWith(" ") && !inputText.endsWith("\n") ? " " : "";
    const suffix = word.endsWith(" ") ? "" : " ";
    setInputText((prev) => prev + space + word + suffix);
    setCopiedTransition(word);
    setMobileActiveView("editor");
    setTimeout(() => setCopiedTransition(null), 1200);
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const handleLoadBlueprint = (type: "paragraph" | "essay") => {
    const templateData = GUIDED_TEMPLATES[type];
    setInputText(templateData.template);
    setContext(templateData.context);
    setWritingTrack(type);
    setAnalysisError(null);
    setMobileActiveView("editor");
  };

  const handleAnalyze = async () => {
    if (!inputText.trim()) {
      setAnalysisError("Please write or paste your text to analyze.");
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const res = await fetch("/api/analyze-text", {
        method: "POST",
        headers: getApiHeaders(),
        body: JSON.stringify({
          text: inputText.trim(),
          context,
          writingTrack,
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
              ? "The server is starting up. Please try again in a few moments."
              : textPayload.slice(0, 100)
          }`
        );
      }

      if (!res.ok) {
        throw new Error(
          responsePayload?.error ||
            `Server responded with status ${res.status}. Please check your connection and try again.`
        );
      }

      if (!responsePayload || !responsePayload.corrections) {
        throw new Error("Received an incomplete analysis from the writing coach. Please try again.");
      }

      const data: TextAnalysisResult = responsePayload;
      data.createdAt = new Date().toISOString();
      data.context = context;
      data.writingTrack = writingTrack;
      setAnalysisResult(data);
    } catch (err: any) {
      console.error("Text analysis error:", err);
      setAnalysisError(
        err.message || "Failed to analyze text. Please check your network and try again."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setAnalysisResult(null);
    setAnalysisError(null);
  };

  const wordCount = inputText.trim().split(/\s+/).filter(Boolean).length;
  const sentenceCount = inputText
    .trim()
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean).length;
  const targetRange =
    writingTrack === "essay"
      ? "Target 180–320w"
      : writingTrack === "paragraph"
      ? "Target 60–120w"
      : null;
  const activeTemplate = writingTrack === "essay" ? GUIDED_TEMPLATES.essay : GUIDED_TEMPLATES.paragraph;

  return (
    <div className="max-w-6xl mx-auto">
      {analysisResult ? (
        <div className="max-w-5xl mx-auto">
          <TextResults
            results={analysisResult}
            onReset={handleReset}
            onSaveSession={() => onSaveSession(analysisResult)}
            isSaved={savedSessions.includes(analysisResult.createdAt)}
          />
        </div>
      ) : (
        <div className="space-y-2.5 sm:space-y-4">
          {/* Mobile View Toggle */}
          <div className="flex lg:hidden items-center justify-center">
            <div className="inline-flex items-center bg-white/95 backdrop-blur-md p-0.5 sm:p-1 rounded-lg sm:rounded-xl border border-slate-200/80 shadow-2xs text-[11px] sm:text-xs font-medium">
              <button
                type="button"
                onClick={() => setMobileActiveView("guide")}
                className={`px-3.5 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-colors cursor-pointer ${
                  mobileActiveView === "guide"
                    ? "bg-[#4942D4] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Guide
              </button>
              <button
                type="button"
                onClick={() => setMobileActiveView("editor")}
                className={`px-3.5 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-colors cursor-pointer ${
                  mobileActiveView === "editor"
                    ? "bg-[#4942D4] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Editor
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5 items-stretch">
            {/* LEFT COLUMN: Clean Writing Reference & Guide (5 cols) */}
            <div
              className={`lg:col-span-5 ${
                mobileActiveView === "guide" ? "block" : "hidden lg:block"
              }`}
            >
              <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] p-3.5 sm:p-6 flex flex-col max-h-[70vh] sm:max-h-none sm:h-[560px] lg:h-[590px]">
                {/* Assistant Sub-Navigation */}
                <div className="flex items-center justify-between gap-2 pb-2.5 sm:pb-4 border-b border-slate-100">
                  <div className="flex items-center bg-slate-100/90 p-0.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-medium overflow-x-auto no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setLeftTab("structure")}
                      className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                        leftTab === "structure"
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      Structure
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeftTab("transitions")}
                      className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                        leftTab === "transitions"
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      Transitions
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeftTab("slips")}
                      className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                        leftTab === "slips"
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      Common Slips
                    </button>
                  </div>
                </div>

                {/* TAB 1: Structure Guide */}
                {leftTab === "structure" && (
                  <div className="flex-1 flex flex-col justify-between overflow-hidden pt-3 sm:pt-4">
                    <div className="overflow-y-auto pr-1 space-y-3 sm:space-y-4">
                      <div className="flex items-start justify-between gap-2 sm:gap-3">
                        <div>
                          <h3 className="text-sm sm:text-base font-serif font-semibold text-slate-900">
                            {activeTemplate.title}
                          </h3>
                          <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                            {activeTemplate.subtitle}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleLoadBlueprint(writingTrack === "essay" ? "essay" : "paragraph")}
                          className="text-[11px] sm:text-xs font-medium text-[#4942D4] hover:underline underline-offset-4 shrink-0 cursor-pointer"
                        >
                          Load example
                        </button>
                      </div>

                      <div className="divide-y divide-slate-100">
                        {activeTemplate.guide.map((item, idx) => {
                          const stepTints = [
                            "bg-[#EBF6FF] text-[#0284C7]",
                            "bg-[#EEF0FF] text-[#4942D4]",
                            "bg-[#FFF1F3] text-[#F41D48]",
                            "bg-[#FEF9C3] text-[#A16207]",
                          ];
                          return (
                            <div key={idx} className="py-2.5 sm:py-3.5 space-y-1 sm:space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 sm:gap-2.5">
                                  <span
                                    className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full font-mono text-[10px] sm:text-[11px] font-semibold flex items-center justify-center shrink-0 ${
                                      stepTints[idx % stepTints.length]
                                    }`}
                                  >
                                    {idx + 1}
                                  </span>
                                  <span className="text-xs font-semibold text-slate-900">
                                    {item.step}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleInsertConnector(item.starter)}
                                  className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-mono text-slate-500 hover:text-[#4942D4] transition-colors cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Insert</span>
                                </button>
                              </div>
                              <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed pl-6 sm:pl-7.5">
                                {item.tip}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <p className="text-[11px] sm:text-xs text-slate-500 pt-2.5 sm:pt-3.5 border-t border-slate-100">
                      Focus each paragraph on one clear idea supported by evidence.
                    </p>
                  </div>
                )}

                {/* TAB 2: Transitions */}
                {leftTab === "transitions" && (
                  <div className="flex-1 overflow-y-auto pt-3 sm:pt-4 pr-1 divide-y divide-slate-100">
                    {TRANSITIONS_LIBRARY.map((grp, idx) => (
                      <div key={idx} className="py-2.5 sm:py-3.5 first:pt-0 space-y-1.5 sm:space-y-2">
                        <span className="text-[11px] sm:text-xs font-medium text-slate-400 block">
                          {grp.category}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {grp.words.map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => handleInsertConnector(w)}
                              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-mono bg-slate-50 hover:bg-[#EEF0FF] border border-slate-200/80 hover:border-[#4942D4]/35 text-slate-800 hover:text-[#2E279D] transition-colors cursor-pointer"
                            >
                              <span>{w}</span>
                              {copiedTransition === w && (
                                <Check className="w-3 h-3 text-[#4942D4]" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* TAB 3: Common ESL Slips */}
                {leftTab === "slips" && (
                  <div className="flex-1 overflow-y-auto pt-3 sm:pt-4 pr-1">
                    <p className="text-[11px] sm:text-xs text-slate-500 mb-2.5 sm:mb-3">
                      Select a common sentence slip to load and review its correction.
                    </p>
                    <div className="divide-y divide-slate-100">
                      {COMMON_SLIP_CHIPS.map((chip, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setInputText(chip.text);
                            setWritingTrack("quick");
                            setAnalysisError(null);
                            setMobileActiveView("editor");
                          }}
                          className="w-full text-left py-2.5 sm:py-3.5 hover:bg-slate-50 px-2 sm:px-2.5 -mx-2 sm:-mx-2.5 rounded-lg sm:rounded-xl transition-colors cursor-pointer"
                        >
                          <div className="font-mono text-[11px] sm:text-xs text-[#4942D4] font-medium">
                            {chip.label}
                          </div>
                          <div className="text-[11px] sm:text-xs text-slate-500 line-clamp-1 mt-0.5 sm:mt-1">
                            “{chip.text}”
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Serene Writing Canvas (7 cols) */}
            <div
              className={`lg:col-span-7 space-y-2.5 sm:space-y-3 ${
                mobileActiveView === "editor" ? "block" : "hidden lg:block"
              }`}
            >
              <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 p-3.5 sm:p-7 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] flex flex-col min-h-[340px] sm:h-[560px] lg:h-[590px]">
                {/* Top Track & Register Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-b border-slate-100 pb-2.5 sm:pb-4 mb-3 sm:mb-5">
                  <div className="flex items-center bg-slate-100/90 p-0.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => setWritingTrack("paragraph")}
                      className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                        writingTrack === "paragraph"
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      Paragraph
                    </button>
                    <button
                      type="button"
                      onClick={() => setWritingTrack("essay")}
                      className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                        writingTrack === "essay"
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      Essay
                    </button>
                    <button
                      type="button"
                      onClick={() => setWritingTrack("quick")}
                      className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                        writingTrack === "quick"
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      Quick Check
                    </button>
                  </div>

                  <select
                    value={context}
                    onChange={(e) => setContext(e.target.value)}
                    aria-label="Target writing register"
                    className="text-[11px] sm:text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200/80 rounded-lg px-2 sm:px-2.5 py-1 sm:py-1.5 text-slate-700 font-medium focus:outline-none focus:border-[#4942D4] cursor-pointer transition-colors"
                  >
                    <option value="Academic / Formal Essay">Academic / Formal</option>
                    <option value="Workplace / Business Email">Workplace / Business</option>
                    <option value="Opinion & Persuasive Article">Opinion / Persuasive</option>
                    <option value="Job Interview & Personal Pitch">Interview / Pitch</option>
                    <option value="Casual & Conversational">Casual / Conversational</option>
                  </select>
                </div>

                {/* Clean Editorial Textarea */}
                <textarea
                  ref={textareaRef}
                  value={inputText}
                  onChange={(e) => {
                    setInputText(e.target.value);
                    setAnalysisError(null);
                  }}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      e.preventDefault();
                      if (inputText.trim() && !isAnalyzing) handleAnalyze();
                    }
                  }}
                  placeholder={
                    writingTrack === "essay"
                      ? "Draft your essay here with an introduction, supporting body paragraphs, and a conclusion..."
                      : writingTrack === "paragraph"
                      ? "Write your paragraph here following Point → Explanation → Evidence → Link..."
                      : "Write or paste English text to check grammar, vocabulary, and natural phrasing..."
                  }
                  className="flex-1 min-h-[190px] sm:min-h-0 w-full py-1 bg-transparent text-slate-900 text-sm sm:text-base focus:outline-none resize-none leading-[1.65] sm:leading-[1.75] placeholder:text-slate-400"
                />

                {/* Quiet Footer Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 pt-3 sm:pt-4 mt-2 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 text-[11px] sm:text-xs text-slate-500">
                    <span className="font-mono tabular-nums text-slate-700">
                      {wordCount} {wordCount === 1 ? "word" : "words"}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-mono tabular-nums">
                      {sentenceCount} {sentenceCount === 1 ? "sentence" : "sentences"}
                    </span>
                    {targetRange && (
                      <>
                        <span aria-hidden="true" className="text-slate-300 hidden sm:inline">·</span>
                        <span className="text-slate-400 hidden sm:inline tabular-nums">{targetRange}</span>
                      </>
                    )}

                    {inputText && (
                      <>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <button
                          type="button"
                          onClick={handlePlayInput}
                          className="inline-flex items-center gap-1 text-slate-600 hover:text-[#4942D4] transition-colors cursor-pointer"
                          title="Listen to draft"
                        >
                          {isPlayingInputAudio ? (
                            <VolumeX className="w-3.5 h-3.5" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                          <span>{isPlayingInputAudio ? "Stop" : "Listen"}</span>
                        </button>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <button
                          type="button"
                          onClick={() => setInputText("")}
                          className="hover:text-[#F41D48] transition-colors cursor-pointer"
                        >
                          Clear
                        </button>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleAnalyze}
                    disabled={!inputText.trim() || isAnalyzing}
                    className="inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#4942D4] hover:bg-[#3B34B8] text-white font-medium text-xs sm:text-sm shadow-[0_3px_12px_rgba(73,66,212,0.28)] transition-all duration-150 disabled:opacity-40 disabled:shadow-none disabled:pointer-events-none cursor-pointer ml-auto whitespace-nowrap active:scale-[0.99]"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Analyzing...</span>
                      </>
                    ) : (
                      <span>Analyze Writing →</span>
                    )}
                  </button>
                </div>
              </div>

              {analysisError && (
                <div className="p-3 sm:p-4 bg-[#FFF1F3] border border-[#F41D48]/25 rounded-xl flex items-start gap-2 text-[11px] sm:text-xs text-rose-900">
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
