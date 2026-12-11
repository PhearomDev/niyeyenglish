import React from "react";
import { History, Mic, FileText, Trash2, Download, ArrowRight } from "lucide-react";
import { SavedSession } from "../types";

interface HistoryDrawerProps {
  sessions: SavedSession[];
  onSelectSession: (session: SavedSession) => void;
  onDeleteSession: (id: string) => void;
  onClearAll: () => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  sessions,
  onSelectSession,
  onDeleteSession,
  onClearAll,
}) => {
  const handleExportMarkdown = () => {
    let md = "# Niyey English - My Practice Notes\n\n";
    md += `Generated: ${new Date().toLocaleDateString()}\n\n`;

    sessions.forEach((s, idx) => {
      md += `## ${idx + 1}. [${s.type.toUpperCase()}] ${s.title}\n`;
      md += `*Date: ${new Date(s.timestamp).toLocaleString()}*\n\n`;
      md += `**Summary:** ${s.summary}\n\n`;

      if (s.speechData) {
        md += `- **Fluency Score:** ${s.speechData.clarityScore}%\n`;
        md += `- **Pronunciation Score:** ${s.speechData.pronunciationScore}%\n`;
        md += `- **Grammar Score:** ${s.speechData.grammarScore}%\n`;
        md += `- **Spoken Transcript:** "${s.speechData.transcript}"\n`;
        md += `- **Native Expression:** "${s.speechData.correctedFullText}"\n\n`;
        if (s.speechData.pronunciationErrors.length > 0) {
          md += `### Pronunciation Corrections:\n`;
          s.speechData.pronunciationErrors.forEach((err) => {
            md += `- **${err.word}** (${err.correctIpa}): Stressed as \`${err.syllableStress}\`. Tip: ${err.practicalTip}\n`;
          });
          md += `\n`;
        }
      }

      if (s.textData) {
        md += `- **CEFR Level:** ${s.textData.cefrLevel}\n`;
        md += `- **Original:** ${s.textData.originalText}\n`;
        md += `- **Corrected:** ${s.textData.correctedText}\n\n`;
        if (s.textData.corrections.length > 0) {
          md += `### Grammar & Vocabulary Rules:\n`;
          s.textData.corrections.forEach((c) => {
            md += `- [${c.type}] "${c.original}" -> "${c.corrected}". Rule: ${c.ruleExplanation}\n`;
          });
          md += `\n`;
        }
      }

      md += `---\n\n`;
    });

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ESL_Coaching_Notes_${new Date().toISOString().slice(0, 10)}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-5xl mx-auto py-1 sm:py-4 animate-in fade-in duration-300">
      <div className="bg-white/95 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-[0_6px_24px_rgba(30,27,94,0.05),0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        {/* Header */}
        <div className="px-3.5 sm:px-6 py-3.5 sm:py-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
          <div>
            <h1 className="text-lg sm:text-2xl font-serif font-semibold text-slate-900 tracking-tight">
              Saved Notes
            </h1>
            <p className="text-[11px] sm:text-sm text-slate-500 mt-0.5 tabular-nums">
              {sessions.length} {sessions.length === 1 ? "saved session" : "saved sessions"} · Review past pronunciation and writing feedback
            </p>
          </div>

          {sessions.length > 0 && (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleExportMarkdown}
                className="flex items-center gap-1 sm:gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-[#4942D4] text-white text-[11px] sm:text-xs font-medium hover:bg-[#3B34B8] shadow-[0_2px_10px_rgba(73,66,212,0.24)] transition-colors cursor-pointer"
              >
                <Download className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span>Export (.md)</span>
              </button>

              <button
                type="button"
                onClick={onClearAll}
                className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-slate-500 text-[11px] sm:text-xs font-medium hover:text-[#F41D48] hover:bg-[#FFF1F3] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          )}
        </div>

        {/* Content */}
        {sessions.length === 0 ? (
          <div className="py-10 sm:py-16 px-4 sm:px-6 text-center">
            <History className="w-7 h-7 sm:w-8 sm:h-8 mx-auto text-[#2EA8FF]/50 mb-2.5 sm:mb-3" />
            <h3 className="text-sm sm:text-base font-serif font-medium text-slate-800 mb-1">
              No saved sessions yet
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
              After a speech recording or writing review, choose &ldquo;Save&rdquo; to keep a personal study log here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="px-3.5 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 hover:bg-slate-50/75 transition-colors"
              >
                <div className="flex items-start gap-2.5 sm:gap-3.5 flex-1 min-w-0">
                  <div
                    className={`pt-0.5 shrink-0 ${
                      session.type === "speech" ? "text-[#2EA8FF]" : "text-[#4942D4]"
                    }`}
                  >
                    {session.type === "speech" ? (
                      <Mic className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    ) : (
                      <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mb-0.5 sm:mb-1">
                      <span className="text-xs sm:text-sm font-serif font-semibold text-slate-900 truncate">
                        {session.title}
                      </span>
                      <span className="text-[10px] sm:text-xs text-slate-400 tabular-nums">
                        {session.type === "speech" ? "Speech" : "Writing"} ·{" "}
                        {new Date(session.timestamp).toLocaleDateString()}
                      </span>
                    </div>

                    <p className="text-[11px] sm:text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {session.summary}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => onSelectSession(session)}
                    className="flex items-center gap-1 sm:gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg sm:rounded-xl bg-[#4942D4] hover:bg-[#3B34B8] text-white text-[11px] sm:text-xs font-medium transition-colors cursor-pointer"
                  >
                    <span>Review</span>
                    <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteSession(session.id)}
                    className="p-1.5 sm:p-2 text-slate-400 hover:text-[#F41D48] rounded-lg sm:rounded-xl hover:bg-[#FFF1F3] transition-colors cursor-pointer"
                    title="Delete note"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
