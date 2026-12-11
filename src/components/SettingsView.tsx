import React, { useState } from "react";
import {
  Check,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Eye,
  EyeOff,
  Trash2,
  ExternalLink,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { AppMode, FontFamilyOption, FontSizeOption, UserTypographySettings } from "../types";
import { getCustomApiKey, setCustomApiKey } from "../utils/apiKey";

type SettingsTab = "settings" | "guide" | "about";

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
  const [activeTab, setActiveTab] = useState<SettingsTab>("settings");
  const [customKeyInput, setCustomKeyInput] = useState(() => getCustomApiKey());
  const [activeKey, setActiveKey] = useState(() => getCustomApiKey());
  const [showKey, setShowKey] = useState(false);
  const [keySaved, setKeySaved] = useState(false);
  const [testStatus, setTestStatus] = useState<"idle" | "checking" | "success" | "warning">("idle");
  const [testMessage, setTestMessage] = useState<string>("");

  const handleSaveCustomKey = () => {
    setCustomKeyInput(customKeyInput.trim());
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
    setTestMessage("Verifying connection...");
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
            ? "Custom Gemini API key verified."
            : "Connected to the default server engine."
        );
      } else {
        setTestStatus("warning");
        setTestMessage(data.error || "API key verification failed.");
      }
    } catch {
      setTestStatus("warning");
      setTestMessage("Could not connect to backend service.");
    }
  };

  const fontFamilies: {
    id: FontFamilyOption;
    name: string;
    subtitle: string;
  }[] = [
    { id: "editorial", name: "Editorial Serif", subtitle: "Fraunces & Jakarta" },
    { id: "modern", name: "Modern Sans", subtitle: "Inter" },
    { id: "rounded", name: "Rounded", subtitle: "Outfit" },
    { id: "readability", name: "High Readability", subtitle: "Lexend" },
    { id: "literary", name: "Literary Classic", subtitle: "Lora" },
    { id: "monospace", name: "Acoustic Mono", subtitle: "JetBrains Mono" },
  ];

  const fontSizes: {
    id: FontSizeOption;
    label: string;
    percentage: string;
  }[] = [
    { id: "sm", label: "Compact", percentage: "90%" },
    { id: "base", label: "Default", percentage: "100%" },
    { id: "lg", label: "Large", percentage: "110%" },
    { id: "xl", label: "XL", percentage: "125%" },
  ];

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: "settings", label: "Display & API" },
    { id: "guide", label: "How to Use" },
    { id: "about", label: "About Us" },
  ];

  const usageSteps = [
    {
      num: "01",
      title: "Practice speech & pronunciation",
      body: "Choose a drill or speak freely in Speech, record up to 60s, and tap Analyze for clarity scores, IPA phonetics, and mouth-position tips.",
    },
    {
      num: "02",
      title: "Refine your writing",
      body: "Paste a sentence, paragraph, or essay in Writing to get CEFR estimates, grammar fixes, tone rewrites, and vocabulary upgrades.",
    },
    {
      num: "03",
      title: "Train tricky sounds",
      body: "Explore difficult phonemes in Sound Lab and tap any word or Listen button to hear slow, clear pronunciation modeling.",
    },
    {
      num: "04",
      title: "Save notes for review",
      body: "Bookmark any speech or writing analysis to Notes to revisit corrections and practice phrases anytime.",
    },
  ];

  return (
    <div className="max-w-2xl mx-auto py-2 sm:py-6 animate-in fade-in duration-200">
      {/* Main Minimal Container */}
      <div className="bg-white/95 backdrop-blur-xl rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
        {/* Header + Minimal Underline Tabs */}
        <div className="px-4 sm:px-7 pt-4 sm:pt-6 border-b border-slate-100">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate("speech")}
                aria-label="Back to Studio"
                className="p-1.5 -ml-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100/80 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <h1 className="text-base sm:text-lg font-serif font-semibold text-slate-900 tracking-tight">
                Settings
              </h1>
            </div>

            {activeTab === "settings" && (
              <button
                type="button"
                onClick={onResetSettings}
                className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <nav
            role="tablist"
            aria-label="Settings sections"
            className="flex items-center gap-5 sm:gap-7 -mb-px overflow-x-auto no-scrollbar"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative pb-3 text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? "text-slate-950"
                      : "text-slate-400 hover:text-slate-700"
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#4942D4] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* TAB 1: Display & API */}
        {activeTab === "settings" && (
          <div className="divide-y divide-slate-100">
            {/* Text Size */}
            <section className="px-4 sm:px-7 py-5 space-y-3">
              <div className="flex items-baseline justify-between">
                <h2 className="text-xs sm:text-[13px] font-semibold text-slate-900">
                  Text Size
                </h2>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {fontSizes.find((s) => s.id === settings.fontSize)?.percentage}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100/80">
                {fontSizes.map((size) => {
                  const isSelected = settings.fontSize === size.id;
                  return (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() => onUpdateSettings({ fontSize: size.id })}
                      className={`py-2 px-2 rounded-lg text-[11px] sm:text-xs font-medium transition-all cursor-pointer ${
                        isSelected
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {size.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Font Family + Compact Live Preview */}
            <section className="px-4 sm:px-7 py-5 space-y-4">
              <div>
                <h2 className="text-xs sm:text-[13px] font-semibold text-slate-900">
                  Font Family
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
                  Reading typeface across scripts and notes.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {fontFamilies.map((font) => {
                  const isSelected = settings.fontFamily === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => onUpdateSettings({ fontFamily: font.id })}
                      className={`px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? "border-[#4942D4] bg-[#4942D4]/[0.04]"
                          : "border-slate-200/75 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-medium text-slate-900 truncate">
                          {font.name}
                        </span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[#4942D4] shrink-0" />
                        )}
                      </div>
                      <span className="block text-[10px] sm:text-[11px] text-slate-400 mt-0.5 truncate">
                        {font.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Minimal Inline Preview */}
              <div className="px-3.5 py-3 rounded-xl bg-slate-50/80 space-y-1">
                <p className="text-xs sm:text-sm font-serif text-slate-900 leading-relaxed">
                  &ldquo;Thirty-three thousand thinkers thought of thoughtful things.&rdquo;
                </p>
                <p className="text-[11px] text-slate-400">
                  <span className="font-mono text-[#4942D4]">/ˈθɜːrti θriː/</span> · Place tongue
                  gently between upper and lower teeth.
                </p>
              </div>
            </section>

            {/* Gemini API Key */}
            <section className="px-4 sm:px-7 py-5 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-xs sm:text-[13px] font-semibold text-slate-900">
                    Gemini API Key
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
                    Optional personal key stored only in your browser.
                  </p>
                </div>
                <span
                  className={`text-[11px] font-medium shrink-0 ${
                    activeKey ? "text-[#4942D4]" : "text-slate-400"
                  }`}
                >
                  {activeKey ? "Custom key" : "Server default"}
                </span>
              </div>

              <div className="relative flex items-center">
                <input
                  type={showKey ? "text" : "password"}
                  value={customKeyInput}
                  onChange={(e) => setCustomKeyInput(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full pl-3.5 pr-16 py-2.5 text-xs font-mono rounded-xl bg-slate-50/80 border border-slate-200/80 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#4942D4] transition-colors"
                />
                <div className="absolute right-2 flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    title={showKey ? "Hide key" : "Show key"}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  >
                    {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  {customKeyInput && (
                    <button
                      type="button"
                      onClick={handleClearCustomKey}
                      title="Clear key"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#F41D48] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveCustomKey}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      keySaved
                        ? "bg-[#2EA8FF] text-white"
                        : "bg-[#4942D4] hover:bg-[#3B34B8] text-white"
                    }`}
                  >
                    {keySaved && <Check className="w-3.5 h-3.5" />}
                    <span>{keySaved ? "Saved" : "Save Key"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTestConnection()}
                    disabled={testStatus === "checking"}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${testStatus === "checking" ? "animate-spin" : ""}`}
                    />
                    <span>{testStatus === "checking" ? "Testing..." : "Test"}</span>
                  </button>
                </div>

                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-slate-500 hover:text-[#4942D4] transition-colors"
                >
                  <span>Get API key</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {testStatus !== "idle" && (
                <div
                  className={`flex items-start gap-2 text-xs pt-1 ${
                    testStatus === "success"
                      ? "text-[#4942D4]"
                      : testStatus === "warning"
                      ? "text-[#F41D48]"
                      : "text-slate-400"
                  }`}
                >
                  {testStatus === "success" && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
                  {testStatus === "warning" && <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                  {testStatus === "checking" && (
                    <RefreshCw className="w-4 h-4 animate-spin shrink-0 mt-0.5" />
                  )}
                  <span className="leading-relaxed">{testMessage}</span>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: How to Use */}
        {activeTab === "guide" && (
          <div className="divide-y divide-slate-100">
            <section className="px-4 sm:px-7 py-5 divide-y divide-slate-100">
              {usageSteps.map((item) => (
                <div
                  key={item.num}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-baseline gap-4"
                >
                  <span className="text-[11px] font-mono text-[#4942D4] font-semibold shrink-0">
                    {item.num}
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h2 className="text-xs sm:text-[13px] font-semibold text-slate-900">
                      {item.title}
                    </h2>
                    <p className="text-xs text-slate-500 leading-relaxed">{item.body}</p>
                  </div>
                </div>
              ))}
            </section>

            {/* Minimal Personal API Key Note */}
            <section className="px-4 sm:px-7 py-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs sm:text-[13px] font-semibold text-slate-900">
                  Using your own Gemini API key
                </h2>
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-[#4942D4] hover:underline"
                >
                  <span>Google AI Studio</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Create a free key in Google AI Studio, open{" "}
                <button
                  type="button"
                  onClick={() => setActiveTab("settings")}
                  className="text-slate-900 font-medium underline underline-offset-2 hover:text-[#4942D4] cursor-pointer"
                >
                  Display &amp; API
                </button>
                , paste it in, and click <span className="text-slate-800 font-medium">Save Key</span>.
              </p>
            </section>

            {/* Quick Tips */}
            <section className="px-4 sm:px-7 py-5 flex items-center justify-between gap-3">
              <p className="text-[11px] sm:text-xs text-slate-400">
                Tip: 5–45 second recordings in a quiet room give the sharpest phonetic feedback.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("speech")}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4942D4] hover:underline shrink-0 cursor-pointer"
              >
                <span>Try now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </section>
          </div>
        )}

        {/* TAB 3: About Us */}
        {activeTab === "about" && (
          <div className="divide-y divide-slate-100">
            <section className="px-4 sm:px-7 py-6 flex items-center gap-4">
              <img
                src="/assets/aistudio/Code_Generated_Image_e29f22eb.png"
                alt="Niyey English"
                referrerPolicy="no-referrer"
                className="h-12 sm:h-14 w-auto object-contain shrink-0"
              />
              <div>
                <h2 className="text-base sm:text-lg font-serif font-semibold text-slate-900 tracking-tight">
                  Niyey English
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  An AI ESL &amp; pronunciation studio designed to help learners speak and write
                  English with clarity and confidence.
                </p>
              </div>
            </section>

            <section className="px-4 sm:px-7 py-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              <div className="space-y-0.5">
                <h3 className="text-xs font-semibold text-slate-900">IPA &amp; Mouth Coaching</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Tongue placement, syllable stress, and minimal pairs tailored to your speech.
                </p>
              </div>
              <div className="space-y-0.5">
                <h3 className="text-xs font-semibold text-slate-900">Audio Modeling</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Clear spoken examples to train both listening and articulation.
                </p>
              </div>
              <div className="space-y-0.5">
                <h3 className="text-xs font-semibold text-slate-900">Writing &amp; Tone</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Grammar insights and natural rewrites across casual, workplace, and academic
                  registers.
                </p>
              </div>
              <div className="space-y-0.5">
                <h3 className="text-xs font-semibold text-slate-900">Local-First Privacy</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  No sign-up needed. Your API key, settings, and Notes stay in your browser.
                </p>
              </div>
            </section>

            <section className="px-4 sm:px-7 py-4 flex items-center justify-between gap-3">
              <span className="text-[11px] sm:text-xs text-slate-400">
                Niyey English · © 2026
              </span>
              <button
                type="button"
                onClick={() => onNavigate("speech")}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#4942D4] hover:bg-[#3B34B8] text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <span>Start practicing</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
