import React, { useState } from "react";
import {
  Check,
  RotateCcw,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Eye,
  EyeOff,
  Trash2,
  ExternalLink,
  ArrowLeft,
} from "lucide-react";
import { AppMode, FontFamilyOption, FontSizeOption, UserTypographySettings } from "../types";
import { getCustomApiKey, setCustomApiKey } from "../utils/apiKey";

interface SettingsViewProps {
  settings: UserTypographySettings;
  onUpdateSettings: (newSettings: Partial<UserTypographySettings>) => void;
  onResetSettings: () => void;
  onNavigate: (mode: AppMode) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onResetSettings,
  onNavigate,
}) => {
  const [customKeyInput, setCustomKeyInput] = useState(() => getCustomApiKey());
  const [activeKey, setActiveKey] = useState(() => getCustomApiKey());
  const [showKey, setShowKey] = useState(false);
  const [keySaved, setKeySaved] = useState(false);
  const [testStatus, setTestStatus] = useState<"idle" | "checking" | "success" | "warning">("idle");
  const [testMessage, setTestMessage] = useState<string>("");

  const handleSaveCustomKey = () => {
    setCustomApiKey(customKeyInput);
    setActiveKey(customKeyInput.trim());
    setKeySaved(true);
    setTimeout(() => setKeySaved(false), 2000);
    handleTestConnection(customKeyInput.trim());
  };

  const handleClearCustomKey = () => {
    setCustomKeyInput("");
    setCustomApiKey("");
    setActiveKey("");
    setTestStatus("idle");
    setTestMessage("");
  };

  const handleTestConnection = async (keyOverride?: string) => {
    setTestStatus("checking");
    setTestMessage("Testing Gemini connection...");
    try {
      const keyToTest =
        keyOverride !== undefined ? keyOverride : customKeyInput.trim() || getCustomApiKey();
      const res = await fetch("/api/health", {
        headers: keyToTest ? { "x-gemini-api-key": keyToTest } : {},
      });
      const data = await res.json();
      if (res.ok && data.hasApiKey) {
        setTestStatus("success");
        setTestMessage(
          data.isCustomKey
            ? "Your custom Gemini API key was validated successfully."
            : "Connected to the default server Gemini engine."
        );
      } else {
        setTestStatus("warning");
        setTestMessage(data.error || "API key verification failed. Please check your key.");
      }
    } catch {
      setTestStatus("warning");
      setTestMessage("Could not connect to backend service.");
    }
  };

  const fontFamilies: {
    id: FontFamilyOption;
    name: string;
    description: string;
    sampleText: string;
    tag: string;
  }[] = [
    {
      id: "editorial",
      name: "Editorial Serif",
      description: "Fraunces & Jakarta — warm editorial display",
      sampleText: "Clear Fluency & Phonetics",
      tag: "Default",
    },
    {
      id: "modern",
      name: "Modern Sans",
      description: "Inter — crisp, contemporary interface",
      sampleText: "Clear Fluency & Phonetics",
      tag: "Clean",
    },
    {
      id: "rounded",
      name: "Rounded Geometric",
      description: "Outfit — soft, approachable geometry",
      sampleText: "Clear Fluency & Phonetics",
      tag: "Friendly",
    },
    {
      id: "readability",
      name: "High Readability",
      description: "Lexend — designed to reduce reading strain",
      sampleText: "Clear Fluency & Phonetics",
      tag: "Accessibility",
    },
    {
      id: "literary",
      name: "Literary Classic",
      description: "Lora — warm, bookish publication feel",
      sampleText: "Clear Fluency & Phonetics",
      tag: "Bookish",
    },
    {
      id: "monospace",
      name: "Acoustic Mono",
      description: "JetBrains Mono — precise technical & IPA feel",
      sampleText: "Clear Fluency & Phonetics",
      tag: "Mono",
    },
  ];

  const fontSizes: {
    id: FontSizeOption;
    label: string;
    percentage: string;
    description: string;
  }[] = [
    { id: "sm", label: "Compact", percentage: "90%", description: "Dense layout" },
    { id: "base", label: "Default", percentage: "100%", description: "Balanced scale" },
    { id: "lg", label: "Large", percentage: "110%", description: "Easy reading" },
    { id: "xl", label: "Extra Large", percentage: "125%", description: "Max legibility" },
  ];

  const currentFontObj = fontFamilies.find((f) => f.id === settings.fontFamily) || fontFamilies[0];
  const currentSizeObj = fontSizes.find((s) => s.id === settings.fontSize) || fontSizes[1];

  return (
    <div className="max-w-5xl mx-auto py-1 sm:py-4 space-y-3 sm:space-y-4 animate-in fade-in duration-300">
      {/* Minimal Top Bar */}
      <div className="flex items-center justify-between gap-2 sm:gap-3 px-0.5 sm:px-1">
        <button
          type="button"
          onClick={() => onNavigate("speech")}
          className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-slate-700 hover:text-[#4942D4] bg-white px-2.5 sm:px-3.5 py-1.5 rounded-lg sm:rounded-xl border border-slate-200/80 shadow-2xs cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          <span>Back to Studio</span>
        </button>

        <button
          type="button"
          onClick={onResetSettings}
          className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-slate-600 hover:text-[#4942D4] bg-white px-2.5 sm:px-3.5 py-1.5 rounded-lg sm:rounded-xl border border-slate-200/80 shadow-2xs cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          <span>Reset defaults</span>
        </button>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5 items-start">
        {/* Left Column: All Settings in One Cohesive Card */}
        <div className="lg:col-span-8 bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] divide-y divide-slate-100">
          {/* Header */}
          <div className="p-3.5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-1.5 sm:gap-2">
            <div>
              <h1 className="text-lg sm:text-2xl font-serif font-semibold text-slate-900 tracking-tight">
                Typography &amp; Display Settings
              </h1>
              <p className="text-[11px] sm:text-sm text-slate-500 mt-0.5">
                Adjust your reading font, text scale, and personal Gemini API key.
              </p>
            </div>
            <span className="text-[11px] sm:text-xs text-slate-400 tabular-nums shrink-0">
              {currentFontObj.name} · {currentSizeObj.percentage}
            </span>
          </div>

          {/* Text Size */}
          <section className="p-3.5 sm:p-6 space-y-2.5 sm:space-y-3.5">
            <div>
              <h2 className="text-xs sm:text-sm font-semibold text-slate-900">Text Size</h2>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Scales scripts, transcripts, and coaching notes proportionally.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
              {fontSizes.map((size) => {
                const isSelected = settings.fontSize === size.id;
                return (
                  <button
                    key={size.id}
                    type="button"
                    onClick={() => onUpdateSettings({ fontSize: size.id })}
                    className={`p-2.5 sm:p-3 rounded-lg sm:rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#4942D4] text-white border-[#4942D4] shadow-[0_2px_10px_rgba(73,66,212,0.24)]"
                        : "bg-slate-50/75 hover:bg-slate-100/80 border-slate-200/70 text-slate-800"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-1 mb-0.5">
                      <span className="text-[11px] sm:text-xs font-semibold">{size.label}</span>
                      <span
                        className={`text-[10px] sm:text-[11px] font-mono tabular-nums ${
                          isSelected ? "text-indigo-100" : "text-slate-400"
                        }`}
                      >
                        {size.percentage}
                      </span>
                    </div>
                    <p
                      className={`text-[10px] sm:text-[11px] ${
                        isSelected ? "text-indigo-100/85" : "text-slate-500"
                      }`}
                    >
                      {size.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Font Family */}
          <section className="p-3.5 sm:p-6 space-y-2.5 sm:space-y-3.5">
            <div>
              <h2 className="text-xs sm:text-sm font-semibold text-slate-900">Font Family</h2>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Choose the reading typeface used across the studio.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
              {fontFamilies.map((font) => {
                const isSelected = settings.fontFamily === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => onUpdateSettings({ fontFamily: font.id })}
                    className={`p-2.5 sm:p-3.5 rounded-lg sm:rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 sm:gap-2.5 ${
                      isSelected
                        ? "bg-[#EEF0FF]/70 border-[#4942D4] ring-1 ring-[#4942D4]/25"
                        : "bg-slate-50/75 hover:bg-slate-100/75 border-slate-200/70"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                            {font.name}
                          </span>
                          <span className="text-[10px] sm:text-[11px] text-slate-400 shrink-0">
                            · {font.tag}
                          </span>
                        </div>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#4942D4] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 line-clamp-1">
                        {font.description}
                      </p>
                    </div>

                    <div className="text-[11px] sm:text-xs text-slate-700 pt-1.5 sm:pt-2 border-t border-slate-200/60 truncate">
                      {font.sampleText}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Gemini API Key */}
          <section className="p-3.5 sm:p-6 space-y-2.5 sm:space-y-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-1.5 sm:gap-2">
              <div>
                <h2 className="text-xs sm:text-sm font-semibold text-slate-900">
                  Gemini API Key
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                  Add your own key in the browser to use your personal Google AI Studio quota.
                </p>
              </div>
              <span
                className={`text-[11px] sm:text-xs font-medium ${
                  activeKey ? "text-[#4942D4]" : "text-slate-400"
                }`}
              >
                {activeKey ? "Custom key active" : "Server default active"}
              </span>
            </div>

            <div className="space-y-2.5 sm:space-y-3">
              <div className="relative flex items-center">
                <input
                  type={showKey ? "text" : "password"}
                  value={customKeyInput}
                  onChange={(e) => setCustomKeyInput(e.target.value)}
                  placeholder="Paste your Gemini API key (AIzaSy...)"
                  className="w-full pl-3 sm:pl-3.5 pr-18 sm:pr-20 py-2 sm:py-2.5 text-[11px] sm:text-xs font-mono rounded-lg sm:rounded-xl bg-slate-50/80 border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#4942D4] transition-colors"
                />
                <div className="absolute right-1.5 sm:right-2 flex items-center gap-0.5 sm:gap-1">
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    title={showKey ? "Hide key" : "Show key"}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer transition-colors"
                  >
                    {showKey ? <EyeOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                  </button>
                  {customKeyInput && (
                    <button
                      type="button"
                      onClick={handleClearCustomKey}
                      title="Clear custom key"
                      className="p-1.5 rounded-lg hover:bg-[#FFF1F3] text-slate-400 hover:text-[#F41D48] cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={handleSaveCustomKey}
                    className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-medium shadow-[0_2px_10px_rgba(73,66,212,0.24)] transition-colors cursor-pointer ${
                      keySaved
                        ? "bg-[#2EA8FF] text-white"
                        : "bg-[#4942D4] hover:bg-[#3B34B8] text-white"
                    }`}
                  >
                    {keySaved ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <KeyRound className="w-3.5 h-3.5" />
                    )}
                    <span>{keySaved ? "Saved" : "Save Key"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTestConnection()}
                    disabled={testStatus === "checking"}
                    className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[11px] sm:text-xs font-medium text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-slate-500 ${
                        testStatus === "checking" ? "animate-spin" : ""
                      }`}
                    />
                    <span>{testStatus === "checking" ? "Verifying..." : "Test Connection"}</span>
                  </button>
                </div>

                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-[#4942D4] hover:underline underline-offset-4 transition-colors"
                >
                  <span>Get API key</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {testStatus !== "idle" && (
                <div
                  className={`flex items-start gap-2 text-[11px] sm:text-xs pt-1 ${
                    testStatus === "success"
                      ? "text-[#4942D4]"
                      : testStatus === "warning"
                      ? "text-[#F41D48]"
                      : "text-slate-500"
                  }`}
                >
                  {testStatus === "success" && (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  {testStatus === "warning" && (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  {testStatus === "checking" && (
                    <RefreshCw className="w-4 h-4 animate-spin shrink-0 mt-0.5" />
                  )}
                  <span className="leading-relaxed">{testMessage}</span>
                </div>
              )}

              <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed pt-0.5 sm:pt-1">
                Stored locally in your browser&apos;s{" "}
                <code className="font-mono text-[10px] sm:text-[11px] text-slate-700">localStorage</code> and used
                for your speech and writing reviews. Clearing the key returns to the default server
                engine.
              </p>
            </div>
          </section>
        </div>

        {/* Right Column: Sticky Live Preview */}
        <div className="lg:col-span-4 bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] p-3.5 sm:p-6 space-y-3.5 sm:space-y-5 lg:sticky lg:top-20">
          <div className="pb-2.5 sm:pb-3 border-b border-slate-100">
            <h3 className="text-xs sm:text-sm font-semibold text-slate-900">Live Preview</h3>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
              Updates immediately as you adjust settings
            </p>
          </div>

          {/* Phonetic Drill Sample */}
          <div className="space-y-1.5 sm:space-y-2">
            <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-400">
              Target Drill · /θ/
            </div>
            <p className="text-xs sm:text-sm font-serif text-slate-900 leading-relaxed font-medium">
              &ldquo;Thirty-three thousand thinkers thought of thoughtful things.&rdquo;
            </p>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[11px] sm:text-xs">
              <span className="font-mono font-medium text-[#0284C7]">/ˈθɜːrti θriː/</span>
              <span className="text-slate-500">
                Place tongue gently between upper and lower teeth.
              </span>
            </div>
          </div>

          {/* Writing Sample */}
          <div className="pt-3 sm:pt-4 border-t border-slate-100 space-y-1.5 sm:space-y-2">
            <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-400">
              Writing Sample · Essay Flow
            </div>
            <p className="text-[11px] sm:text-xs text-slate-700 leading-relaxed">
              A clear paragraph opens with a focused topic sentence, supports it with specific
              evidence, and bridges cleanly back to the main thesis.
            </p>
            <div className="text-[11px] sm:text-xs text-slate-500 pt-0.5 sm:pt-1">
              Transition:{" "}
              <span className="text-[#4942D4] font-serif italic">
                &ldquo;Consequently, this illustrates...&rdquo;
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
