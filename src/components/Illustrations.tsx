import React from "react";

// Top Header Monogram: Elegant open book & speech mark in sage green
export const EditorialLogo: React.FC<{ className?: string }> = ({ className = "w-7 h-7" }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 8C7 7 11 7 16 9C21 7 25 7 28 8V24C25 23 21 23 16 25C11 23 7 23 4 24V8Z" />
    <path d="M16 9V25" />
    <path d="M9 13C11 12.5 13 12.5 14 13" strokeWidth="1.5" />
    <path d="M18 13C19 12.5 21 12.5 23 13" strokeWidth="1.5" />
  </svg>
);

// Individual Standalone Cartoon Character Components (Backer.News sketch style)

// 1. Headphone Learner (Phonetics & Listening)
export const CartoonPhonetics: React.FC<{ className?: string }> = ({ className = "w-14 h-14" }) => (
  <svg viewBox="0 0 100 110" className={className} fill="none" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M30 45 C30 25, 70 25, 70 45" strokeWidth="2.2" />
    <rect x="24" y="42" width="8" height="16" rx="3" fill="#DFF2FF" strokeWidth="1.8" />
    <rect x="68" y="42" width="8" height="16" rx="3" fill="#DFF2FF" strokeWidth="1.8" />
    <circle cx="50" cy="50" r="18" fill="#FFF" />
    <path d="M36 42 Q50 32 64 42 Q50 36 36 42" fill="#1e293b" />
    <circle cx="45" cy="52" r="1.5" fill="#1e293b" />
    <circle cx="55" cy="52" r="1.5" fill="#1e293b" />
    <path d="M47 58 Q50 61 53 58" />
    <path d="M34 76 Q50 68 66 76" />
    <path d="M16 46 Q12 50 16 54" stroke="#2EA8FF" strokeWidth="1.8" />
    <path d="M84 46 Q88 50 84 54" stroke="#2EA8FF" strokeWidth="1.8" />
  </svg>
);

// 2. Bearded Speaker with Coffee (Fluency & Rhythm)
export const CartoonFluency: React.FC<{ className?: string }> = ({ className = "w-14 h-14" }) => (
  <svg viewBox="0 0 100 110" className={className} fill="none" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="50" cy="40" r="16" fill="#FFF" />
    <path d="M43 36 Q46 34 48 36" />
    <path d="M52 36 Q54 34 57 36" />
    <circle cx="45" cy="40" r="1.5" fill="#1e293b" />
    <circle cx="55" cy="40" r="1.5" fill="#1e293b" />
    <path d="M42 46 Q50 62 58 46 Z" fill="#1e293b" />
    <rect x="42" y="66" width="16" height="14" rx="2" fill="#FEF4B8" strokeWidth="1.8" />
    <path d="M58 70 Q63 70 63 75 Q63 80 58 80" />
    <path d="M28 85 Q50 72 72 85" />
  </svg>
);

// 3. Student Reading Open Book (Grammar & Vocabulary)
export const CartoonGrammar: React.FC<{ className?: string }> = ({ className = "w-14 h-14" }) => (
  <svg viewBox="0 0 100 110" className={className} fill="none" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="50" cy="42" r="16" fill="#FFF" />
    <path d="M38 34 Q50 26 62 34" fill="#1e293b" />
    <path d="M44 44 Q47 46 49 44" />
    <path d="M51 44 Q53 46 56 44" />
    <path d="M30 76 Q50 70 70 76 L70 62 Q50 56 30 62 Z" fill="#EEF0FF" strokeWidth="1.8" />
    <line x1="50" y1="58" x2="50" y2="73" strokeWidth="1.5" />
    <line x1="36" y1="65" x2="46" y2="67" stroke="#4942D4" strokeWidth="1.2" />
    <line x1="36" y1="69" x2="44" y2="71" stroke="#4942D4" strokeWidth="1.2" />
    <line x1="54" y1="67" x2="64" y2="65" stroke="#4942D4" strokeWidth="1.2" />
  </svg>
);

// 4. Character Practicing Mouth Shape in Mirror (Mouth Mechanics)
export const CartoonMouthGuide: React.FC<{ className?: string }> = ({ className = "w-14 h-14" }) => (
  <svg viewBox="0 0 100 110" className={className} fill="none" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="48" cy="42" r="16" fill="#FFF" />
    <path d="M34 40 Q48 30 62 40" fill="#1e293b" />
    <circle cx="44" cy="43" r="1.5" fill="#1e293b" />
    <circle cx="54" cy="43" r="1.5" fill="#1e293b" />
    <ellipse cx="49" cy="51" rx="4" ry="5" fill="#FFE4EA" stroke="#F41D48" strokeWidth="1.5" />
    <circle cx="76" cy="48" r="9" fill="#DFF2FF" strokeWidth="1.6" />
    <line x1="76" y1="57" x2="76" y2="72" strokeWidth="2.2" />
  </svg>
);

// 5. Learner with Cat on Shoulder (Daily Habit & Encouragement)
export const CartoonCat: React.FC<{ className?: string }> = ({ className = "w-14 h-14" }) => (
  <svg viewBox="0 0 100 110" className={className} fill="none" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="42" cy="46" r="16" fill="#FFF" />
    <path d="M30 40 Q42 32 54 40" fill="#1e293b" />
    <circle cx="39" cy="47" r="1.5" fill="#1e293b" />
    <circle cx="47" cy="47" r="1.5" fill="#1e293b" />
    <path d="M41 53 Q43 55 45 53" />
    {/* Cat on shoulder with sunny yellow eyes */}
    <circle cx="70" cy="52" r="10" fill="#FFF" />
    <path d="M63 45 L66 42 L68 46" fill="#1e293b" />
    <path d="M72 46 L75 42 L78 45" fill="#1e293b" />
    <ellipse cx="67" cy="52" rx="2" ry="3" fill="#FCD31D" stroke="#1e293b" strokeWidth="1" />
    <ellipse cx="73" cy="52" rx="2" ry="3" fill="#FCD31D" stroke="#1e293b" strokeWidth="1" />
    <path d="M65 57 L60 56 M65 58 L60 59" strokeWidth="1" />
    <path d="M75 57 L80 56 M75 58 L80 59" strokeWidth="1" />
  </svg>
);

// 6. Laptop Learner with "Hello!" Speech Bubble
export const CartoonLaptop: React.FC<{ className?: string }> = ({ className = "w-14 h-14" }) => (
  <svg viewBox="0 0 100 110" className={className} fill="none" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="46" cy="40" r="15" fill="#FFF" />
    <path d="M34 35 Q46 28 58 35" fill="#1e293b" />
    <circle cx="43" cy="41" r="1.5" fill="#1e293b" />
    <circle cx="51" cy="41" r="1.5" fill="#1e293b" />
    <path d="M44 47 Q47 50 50 47" />
    <polygon points="32,75 68,75 74,84 26,84" fill="#EEF0FF" strokeWidth="1.6" />
    <rect x="36" y="60" width="28" height="15" rx="1" fill="#FFF" strokeWidth="1.6" />
    <rect x="68" y="22" width="26" height="16" rx="4" fill="#FFF" stroke="#4942D4" strokeWidth="1.5" />
    <text x="73" y="33" fontSize="8" fill="#4942D4" fontFamily="serif" fontStyle="italic">"Hello!"</text>
  </svg>
);

// Hand-Drawn Learner Collage (Clean Minimal Cartoon Strip)
export const SketchedLearnerCollage: React.FC<{
  onSelectCategory?: (category: string) => void;
  activeCategory?: string;
}> = ({ onSelectCategory, activeCategory }) => {
  const characters = [
    {
      id: "Pronunciation Drills",
      name: "Phonetics",
      accentColor: "#2EA8FF",
      component: <CartoonPhonetics className="w-7 h-7 sm:w-11 sm:h-11 mx-auto" />,
    },
    {
      id: "Past Tense -ed",
      name: "-ED Endings",
      accentColor: "#F41D48",
      component: <CartoonMouthGuide className="w-7 h-7 sm:w-11 sm:h-11 mx-auto" />,
    },
    {
      id: "Workplace & Career",
      name: "Workplace",
      accentColor: "#4942D4",
      component: <CartoonFluency className="w-7 h-7 sm:w-11 sm:h-11 mx-auto" />,
    },
    {
      id: "Everyday English",
      name: "Daily",
      accentColor: "#E5A800",
      component: <CartoonCat className="w-7 h-7 sm:w-11 sm:h-11 mx-auto" />,
    },
    {
      id: "Grammar",
      name: "Grammar",
      accentColor: "#4942D4",
      component: <CartoonGrammar className="w-7 h-7 sm:w-11 sm:h-11 mx-auto" />,
    },
    {
      id: "Idioms & Fluency",
      name: "Idioms",
      accentColor: "#2EA8FF",
      component: <CartoonLaptop className="w-7 h-7 sm:w-11 sm:h-11 mx-auto" />,
    },
  ];

  return (
    <div className="flex sm:grid sm:grid-cols-6 gap-1.5 sm:gap-2.5 w-full overflow-x-auto no-scrollbar py-0.5">
      {characters.map((char) => {
        const isSelected = activeCategory === char.id;
        return (
          <button
            key={char.id}
            type="button"
            onClick={() => onSelectCategory?.(char.id)}
            className={`group shrink-0 min-w-[74px] sm:min-w-0 px-2 sm:px-3 py-1.5 sm:py-2.5 rounded-xl sm:rounded-2xl transition-all duration-150 cursor-pointer flex flex-col items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4942D4]/30 ${
              isSelected
                ? "bg-white border border-[#4942D4]/55 ring-2 ring-[#4942D4]/15 shadow-[0_4px_14px_rgba(73,66,212,0.12)] sm:-translate-y-0.5"
                : "bg-white/95 border border-slate-200/80 shadow-[0_2px_10px_rgba(30,27,94,0.04)] hover:bg-white hover:border-slate-300/90 sm:hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(30,27,94,0.08)]"
            }`}
            title={`Filter ${char.name} drills`}
          >
            <div className="transition-transform duration-150 group-hover:scale-105">
              {char.component}
            </div>
            <span
              className={`text-[10px] sm:text-xs font-medium mt-0.5 sm:mt-1 whitespace-nowrap ${
                isSelected ? "text-[#4942D4] font-semibold" : "text-slate-600 group-hover:text-slate-950"
              }`}
            >
              {char.name}
            </span>
          </button>
        );
      })}
    </div>
  );
};

// 4 Feature Icons in hand-drawn doodle style
export const FeatureDoodle: React.FC<{ type: "pronunciation" | "grammar" | "soundlab" | "phrasing" }> = ({ type }) => {
  if (type === "pronunciation") {
    return (
      <svg viewBox="0 0 48 48" className="w-9 h-9 mx-auto" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 24 L40 10 L26 40 L22 28 Z" fill="#DFF2FF" />
        <path d="M22 28 L40 10" />
        <path d="M8 28 Q4 34 10 38 Q16 42 18 36" stroke="#2EA8FF" strokeWidth="1.5" strokeDasharray="2 2" />
      </svg>
    );
  }

  if (type === "grammar") {
    return (
      <svg viewBox="0 0 48 48" className="w-9 h-9 mx-auto" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="24" cy="16" r="8" fill="#FFF" />
        <path d="M16 14 Q24 8 32 14" fill="#1e293b" />
        <circle cx="21" cy="17" r="1" fill="#1e293b" />
        <circle cx="27" cy="17" r="1" fill="#1e293b" />
        <path d="M12 36 Q24 30 36 36 L36 26 Q24 20 12 26 Z" fill="#FEF4B8" />
        <line x1="24" y1="23" x2="24" y2="33" />
      </svg>
    );
  }

  if (type === "soundlab") {
    return (
      <svg viewBox="0 0 48 48" className="w-9 h-9 mx-auto" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="20" cy="20" r="10" fill="#FFF" />
        <path d="M12 16 Q20 10 28 16" fill="#1e293b" />
        <circle cx="17" cy="20" r="1" fill="#1e293b" />
        <path d="M30 18 Q35 15 35 22 Q35 28 30 25" stroke="#4942D4" strokeWidth="2" />
        <circle cx="38" cy="14" r="2" fill="#4942D4" />
        <path d="M40 14 V8 L44 10" stroke="#4942D4" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 48 48" className="w-9 h-9 mx-auto" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="26" cy="12" rx="12" ry="4" fill="#FFE4EA" stroke="#1e293b" />
      <path d="M16 32 Q20 22 28 22 Q34 22 36 28" />
      <circle cx="28" cy="24" r="1.5" fill="#1e293b" />
      <path d="M34 26 Q38 27 36 31" />
      <path d="M22 32 Q24 40 28 40 Q32 40 34 32" fill="#FEF4B8" />
    </svg>
  );
};

// Signature Brand Highlight Banner
export const SageBanner: React.FC<{
  title: string;
  italicWord?: string;
  subtitle: string;
  actionText?: string;
  onAction?: () => void;
}> = ({
  title,
  italicWord,
  subtitle,
  actionText,
  onAction,
}) => {
  return (
    <div className="relative w-full overflow-hidden rounded-2xl bg-[#EEF0FF] border border-[#D4D8FF] p-5 sm:p-7">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
        <div className="space-y-1.5 z-10 flex-1">
          <h3 className="text-xl sm:text-2xl font-serif text-slate-900 leading-tight">
            {title}{" "}
            {italicWord && (
              <span className="italic font-normal text-[#4942D4]">{italicWord}</span>
            )}
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed max-w-lg">
            {subtitle}
          </p>
          {actionText && (
            <button
              onClick={onAction}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4942D4] hover:bg-[#3B34B8] text-white font-medium text-xs shadow-xs transition-colors cursor-pointer"
            >
              <span>{actionText}</span>
              <span>→</span>
            </button>
          )}
        </div>

        <div className="shrink-0 flex items-center justify-center">
          <CartoonMouthGuide className="w-16 h-16 sm:w-20 sm:h-20" />
        </div>
      </div>
    </div>
  );
};
