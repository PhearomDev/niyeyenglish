import React, { useState, useEffect } from "react";
import { Header } from "./components/Header";
import { SpeechMode } from "./components/SpeechMode";
import { TextMode } from "./components/TextMode";
import { SoundLab } from "./components/SoundLabModal";
import { HistoryDrawer } from "./components/HistoryDrawer";
import { SpeechResults } from "./components/SpeechResults";
import { TextResults } from "./components/TextResults";
import { SettingsView } from "./components/SettingsView";
import {
  AppMode,
  SavedSession,
  SpeechAnalysisResult,
  TextAnalysisResult,
  UserTypographySettings,
} from "./types";

const DEFAULT_TYPOGRAPHY: UserTypographySettings = {
  fontFamily: "editorial",
  fontSize: "base",
};

export default function App() {
  const [currentMode, setCurrentMode] = useState<AppMode>("speech");
  const [savedSessions, setSavedSessions] = useState<SavedSession[]>([]);
  const [activeSpeechReview, setActiveSpeechReview] = useState<SpeechAnalysisResult | null>(null);
  const [activeTextReview, setActiveTextReview] = useState<TextAnalysisResult | null>(null);
  const [typographySettings, setTypographySettings] = useState<UserTypographySettings>(() => {
    try {
      const stored = localStorage.getItem("articulate_typography_settings");
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.warn("Failed to read typography settings", e);
    }
    return DEFAULT_TYPOGRAPHY;
  });

  const handleUpdateTypography = (updates: Partial<UserTypographySettings>) => {
    setTypographySettings((prev) => {
      const next = { ...prev, ...updates };
      try {
        localStorage.setItem("articulate_typography_settings", JSON.stringify(next));
      } catch (e) {
        console.warn("Failed to persist typography settings", e);
      }
      return next;
    });
  };

  const handleResetTypography = () => {
    setTypographySettings(DEFAULT_TYPOGRAPHY);
    try {
      localStorage.removeItem("articulate_typography_settings");
    } catch (e) {
      console.warn("Failed to reset typography settings", e);
    }
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem("articulate_esl_sessions");
      if (stored) {
        setSavedSessions(JSON.parse(stored));
      }
    } catch (e) {
      console.warn("Failed to load saved sessions from storage", e);
    }
  }, []);

  const persistSessions = (newSessions: SavedSession[]) => {
    setSavedSessions(newSessions);
    try {
      localStorage.setItem("articulate_esl_sessions", JSON.stringify(newSessions));
    } catch (e) {
      console.warn("Failed to persist sessions", e);
    }
  };

  const handleSaveSpeechSession = (result: SpeechAnalysisResult) => {
    const newSession: SavedSession = {
      id: "speech_" + Date.now(),
      type: "speech",
      timestamp: result.createdAt || new Date().toISOString(),
      title: result.referencePrompt || result.transcript.slice(0, 45) + "...",
      summary: result.overallAssessment,
      score: result.pronunciationScore,
      speechData: result,
    };

    persistSessions([newSession, ...savedSessions]);
  };

  const handleSaveTextSession = (result: TextAnalysisResult) => {
    const newSession: SavedSession = {
      id: "text_" + Date.now(),
      type: "text",
      timestamp: result.createdAt || new Date().toISOString(),
      title: result.originalText.slice(0, 45) + "...",
      summary: result.overallAssessment,
      textData: result,
    };

    persistSessions([newSession, ...savedSessions]);
  };

  const handleDeleteSession = (id: string) => {
    persistSessions(savedSessions.filter((s) => s.id !== id));
  };

  const handleClearAllSessions = () => {
    persistSessions([]);
  };

  const handleSelectSessionFromHistory = (session: SavedSession) => {
    if (session.type === "speech" && session.speechData) {
      setActiveSpeechReview(session.speechData);
      setActiveTextReview(null);
      setCurrentMode("speech");
    } else if (session.type === "text" && session.textData) {
      setActiveTextReview(session.textData);
      setActiveSpeechReview(null);
      setCurrentMode("text");
    }
  };

  const savedTimestamps = savedSessions.map((s) => s.timestamp);

  return (
    <div
      className={`relative min-h-screen bg-[#F6F8FC] text-slate-900 flex flex-col font-theme-${typographySettings.fontFamily} font-size-${typographySettings.fontSize} selection:bg-[#EEF0FF] selection:text-[#2E279D]`}
    >
      {/* Crisp 4-hue brand hairline accent inspired by the NI YEY logo */}
      <div className="fixed top-0 inset-x-0 h-[3px] z-50 flex pointer-events-none" aria-hidden="true">
        <div className="flex-1 bg-[#2EA8FF]" />
        <div className="flex-1 bg-[#4942D4]" />
        <div className="flex-1 bg-[#F41D48]" />
        <div className="flex-1 bg-[#FCD31D]" />
      </div>

      {/* Luminous studio backdrop with ultra-subtle ambient washes from the logo palette */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 8% 6%, rgba(46, 168, 255, 0.11), transparent 36%), radial-gradient(circle at 92% 10%, rgba(73, 66, 212, 0.08), transparent 38%), radial-gradient(circle at 14% 92%, rgba(252, 211, 29, 0.08), transparent 34%), radial-gradient(circle at 88% 88%, rgba(244, 29, 72, 0.05), transparent 34%)",
        }}
      />

      {/* Sticky Minimal Navigation Header */}
      <div className="sticky top-0 z-40 px-2.5 sm:px-6 pt-2 sm:pt-3.5 pb-1">
        <Header
          currentMode={currentMode}
          onSelectMode={(mode) => {
            setCurrentMode(mode);
            setActiveSpeechReview(null);
            setActiveTextReview(null);
          }}
          savedCount={savedSessions.length}
          onOpenSettings={() => {
            setCurrentMode("settings");
            setActiveSpeechReview(null);
            setActiveTextReview(null);
          }}
        />
      </div>

      {/* Main Content Workbench */}
      <main className="relative z-10 flex-1 py-2.5 sm:py-5 px-2.5 sm:px-6">
        {currentMode === "speech" && (
          <>
            {activeSpeechReview ? (
              <div className="max-w-5xl mx-auto">
                <div className="mb-3 sm:mb-4 flex items-center justify-between gap-2">
                  <span className="text-[11px] sm:text-xs font-medium text-slate-600 bg-white px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg sm:rounded-xl border border-slate-200/80 shadow-2xs">
                    Saved speech review
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveSpeechReview(null)}
                    className="text-[11px] sm:text-xs font-medium text-slate-700 hover:text-[#4942D4] bg-white px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg sm:rounded-xl border border-slate-200/80 shadow-2xs cursor-pointer transition-colors"
                  >
                    ← Back to Speech
                  </button>
                </div>
                <SpeechResults
                  results={activeSpeechReview}
                  onReset={() => setActiveSpeechReview(null)}
                  onSaveSession={() => {}}
                  isSaved={true}
                />
              </div>
            ) : (
              <SpeechMode
                onSaveSession={handleSaveSpeechSession}
                savedSessions={savedTimestamps}
                onSwitchToSoundLab={() => setCurrentMode("soundlab")}
              />
            )}
          </>
        )}

        {currentMode === "text" && (
          <>
            {activeTextReview ? (
              <div className="max-w-5xl mx-auto">
                <div className="mb-3 sm:mb-4 flex items-center justify-between gap-2">
                  <span className="text-[11px] sm:text-xs font-medium text-slate-600 bg-white px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg sm:rounded-xl border border-slate-200/80 shadow-2xs">
                    Saved writing review
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTextReview(null)}
                    className="text-[11px] sm:text-xs font-medium text-slate-700 hover:text-[#4942D4] bg-white px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg sm:rounded-xl border border-slate-200/80 shadow-2xs cursor-pointer transition-colors"
                  >
                    ← Back to Writing
                  </button>
                </div>
                <TextResults
                  results={activeTextReview}
                  onReset={() => setActiveTextReview(null)}
                  onSaveSession={() => {}}
                  isSaved={true}
                />
              </div>
            ) : (
              <TextMode
                onSaveSession={handleSaveTextSession}
                savedSessions={savedTimestamps}
                onSwitchToSoundLab={() => setCurrentMode("soundlab")}
              />
            )}
          </>
        )}

        {currentMode === "soundlab" && (
          <SoundLab
            onPracticeSound={() => {
              setCurrentMode("speech");
              setActiveSpeechReview(null);
            }}
          />
        )}

        {currentMode === "history" && (
          <HistoryDrawer
            sessions={savedSessions}
            onSelectSession={handleSelectSessionFromHistory}
            onDeleteSession={handleDeleteSession}
            onClearAll={handleClearAllSessions}
          />
        )}

        {currentMode === "settings" && (
          <SettingsView
            settings={typographySettings}
            onUpdateSettings={handleUpdateTypography}
            onResetSettings={handleResetTypography}
            onNavigate={(mode) => {
              setCurrentMode(mode);
              setActiveSpeechReview(null);
              setActiveTextReview(null);
            }}
          />
        )}
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="relative z-10 py-2.5 sm:py-4 px-2.5 sm:px-6 text-[11px] sm:text-xs text-slate-600">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl bg-white/90 backdrop-blur-md border border-slate-200/75 shadow-[0_2px_12px_rgba(30,27,94,0.03)]">
          <img
            src="/assets/aistudio/Code_Generated_Image_e29f22eb.png"
            alt="Niyey English"
            referrerPolicy="no-referrer"
            className="h-6 sm:h-8 w-auto object-contain"
          />
          <span className="text-slate-400 tabular-nums">© 2026</span>
        </div>
      </footer>
    </div>
  );
}
