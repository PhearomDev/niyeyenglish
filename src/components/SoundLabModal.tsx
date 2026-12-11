import React, { useState } from "react";
import { Volume2, ArrowRight, Mic, Search } from "lucide-react";
import { SOUND_LAB_ITEMS } from "../data/soundLabData";
import { playTtsAudio, stopAudio } from "../utils/audioPlayer";

interface SoundLabProps {
  onPracticeSound?: (symbolOrName: string) => void;
}

export const SoundLab: React.FC<SoundLabProps> = ({ onPracticeSound }) => {
  const [activeTab, setActiveTab] = useState<"all" | "consonant" | "vowel" | "ending">("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [playingWord, setPlayingWord] = useState<string | null>(null);

  const handlePlayWord = async (word: string, slow = false) => {
    const key = `${word}:${slow ? "slow" : "normal"}`;
    if (playingWord === key) {
      stopAudio();
      setPlayingWord(null);
      return;
    }

    setPlayingWord(key);
    await playTtsAudio({
      text: word,
      slow,
      voice: "Kore",
      onStart: () => setPlayingWord(key),
      onEnd: () => setPlayingWord(null),
      onError: () => setPlayingWord(null),
    });
  };

  const filteredItems = SOUND_LAB_ITEMS.filter((item) => {
    const matchesTab = activeTab === "all" || item.type === activeTab;
    const matchesSearch =
      !searchTerm.trim() ||
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sampleWords.some((w) => w.word.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  const tabs: { id: "all" | "consonant" | "vowel" | "ending"; label: string }[] = [
    { id: "all", label: "All" },
    { id: "consonant", label: "Consonants" },
    { id: "vowel", label: "Vowels" },
    { id: "ending", label: "-ED Endings" },
  ];

  return (
    <div className="max-w-6xl mx-auto py-1 sm:py-4 space-y-3 sm:space-y-5 animate-in fade-in duration-300">
      {/* Header & Controls */}
      <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] p-3.5 sm:p-6 space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5 sm:gap-2">
          <div>
            <h1 className="text-lg sm:text-2xl font-serif font-semibold text-slate-900 tracking-tight">
              Sound Lab
            </h1>
            <p className="text-[11px] sm:text-sm text-slate-500 mt-0.5">
              Tongue and lip placement for tricky English phonemes, minimal pairs, and -ed endings.
            </p>
          </div>
          <span className="text-[11px] sm:text-xs text-slate-400 tabular-nums shrink-0">
            {filteredItems.length} {filteredItems.length === 1 ? "sound" : "sounds"}
          </span>
        </div>

        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2 sm:gap-3 pt-0.5 sm:pt-1">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search phoneme, sound, or word..."
              className="w-full pl-9 sm:pl-10 pr-12 sm:pr-14 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-slate-50/80 border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#4942D4] transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 text-[11px] sm:text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center p-0.5 bg-slate-100/90 rounded-lg sm:rounded-xl border border-slate-200/60 overflow-x-auto no-scrollbar shrink-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-white text-slate-950 shadow-2xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sound Grid */}
      {filteredItems.length === 0 ? (
        <div className="py-10 sm:py-14 text-center bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] px-4 sm:px-6">
          <p className="text-xs sm:text-sm text-slate-600">No sounds matching &ldquo;{searchTerm}&rdquo;</p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setActiveTab("all");
            }}
            className="mt-2 text-xs font-medium text-[#4942D4] underline underline-offset-4 hover:text-[#2E279D] cursor-pointer"
          >
            Show all sounds
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-5">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] p-3.5 sm:p-6 flex flex-col justify-between gap-3 sm:gap-4"
            >
              <div className="space-y-3 sm:space-y-4">
                {/* Phoneme Header */}
                <div className="flex items-start justify-between gap-2.5 sm:gap-3 pb-2.5 sm:pb-3.5 border-b border-slate-100">
                  <div className="flex items-baseline gap-2.5 sm:gap-3">
                    <span className="text-xl sm:text-2xl font-mono font-semibold text-[#0284C7] tracking-tight">
                      {item.symbol}
                    </span>
                    <h3 className="text-sm sm:text-base font-serif font-semibold text-slate-900">
                      {item.name}
                    </h3>
                  </div>
                  <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-400 shrink-0 pt-0.5 sm:pt-1">
                    {item.type}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {item.description}
                </p>

                {/* Mouth & Tongue Mechanics */}
                <div className="space-y-1 pt-2.5 sm:pt-3 border-t border-slate-100 text-[11px] sm:text-xs">
                  <span className="font-medium text-slate-900 block">
                    Tongue &amp; lip placement
                  </span>
                  <p className="text-slate-600 leading-relaxed">
                    {item.mouthGuide}
                  </p>
                </div>

                {/* Common Mistake */}
                <div className="text-[11px] sm:text-xs leading-relaxed">
                  <span className="font-medium text-[#F41D48]">Common slip: </span>
                  <span className="text-slate-600">{item.commonMistake}</span>
                </div>

                {/* Sample Words */}
                <div className="pt-2.5 sm:pt-3 border-t border-slate-100 space-y-1.5 sm:space-y-2">
                  <span className="text-[11px] sm:text-xs text-slate-400 block">
                    Listen &amp; repeat
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                    {item.sampleWords.map((sample, idx) => {
                      const isPlaying = playingWord === `${sample.word}:normal`;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handlePlayWord(sample.word)}
                          className={`flex items-center justify-between px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg sm:rounded-xl border text-left transition-colors cursor-pointer ${
                            isPlaying
                              ? "bg-[#4942D4] text-white border-[#4942D4]"
                              : "bg-slate-50/80 text-slate-800 border-slate-200/70 hover:bg-[#EEF0FF]/70 hover:border-[#4942D4]/30"
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="text-[11px] sm:text-xs font-medium block truncate">{sample.word}</span>
                            <span
                              className={`text-[10px] sm:text-[11px] font-mono block truncate ${
                                isPlaying ? "text-indigo-100" : "text-slate-400"
                              }`}
                            >
                              {sample.ipa}
                            </span>
                          </div>
                          <Volume2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 opacity-60 ml-1.5 sm:ml-2" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Minimal Pairs */}
                {item.minimalPairs && item.minimalPairs.length > 0 && (
                  <div className="pt-2.5 sm:pt-3 border-t border-slate-100 space-y-1 sm:space-y-1.5">
                    <span className="text-[11px] sm:text-xs text-slate-400 block">
                      Minimal pairs
                    </span>
                    <div className="divide-y divide-slate-100">
                      {item.minimalPairs.map((pair, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between py-1.5 sm:py-2 text-[11px] sm:text-xs gap-1.5 sm:gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => handlePlayWord(pair.wordA)}
                            className="flex items-center gap-1 sm:gap-1.5 text-slate-800 hover:text-[#4942D4] font-medium cursor-pointer transition-colors min-w-0"
                          >
                            <Volume2 className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{pair.wordA}</span>
                            <span className="font-mono text-[10px] sm:text-[11px] text-slate-400 shrink-0">
                              {pair.ipaA}
                            </span>
                          </button>

                          <ArrowRight className="w-3 h-3 text-slate-300 shrink-0" />

                          <button
                            type="button"
                            onClick={() => handlePlayWord(pair.wordB)}
                            className="flex items-center gap-1 sm:gap-1.5 text-slate-800 hover:text-[#4942D4] font-medium cursor-pointer transition-colors min-w-0"
                          >
                            <Volume2 className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{pair.wordB}</span>
                            <span className="font-mono text-[10px] sm:text-[11px] text-slate-400 shrink-0">
                              {pair.ipaB}
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {onPracticeSound && (
                <button
                  type="button"
                  onClick={() => onPracticeSound(item.symbol)}
                  className="w-full py-2 sm:py-2.5 px-3.5 sm:px-4 rounded-lg sm:rounded-xl bg-[#4942D4] hover:bg-[#3B34B8] text-white font-medium text-[11px] sm:text-xs flex items-center justify-center gap-1.5 sm:gap-2 shadow-[0_2px_10px_rgba(73,66,212,0.24)] transition-colors cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5 text-sky-200" />
                  <span>Practice {item.symbol} in Speech</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
