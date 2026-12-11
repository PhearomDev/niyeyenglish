export type AppMode = "speech" | "text" | "soundlab" | "history" | "settings";

export type FontFamilyOption =
  | "editorial"
  | "modern"
  | "rounded"
  | "readability"
  | "literary"
  | "monospace";

export type FontSizeOption = "sm" | "base" | "lg" | "xl";

export interface UserTypographySettings {
  fontFamily: FontFamilyOption;
  fontSize: FontSizeOption;
}

export interface PronunciationError {
  word: string;
  learnerSound: string;
  correctIpa: string;
  syllableStress: string;
  ruleOrMouthPosition: string;
  practicalTip: string;
}

export interface GrammarMistake {
  originalSnippet: string;
  correctedSnippet: string;
  ruleCategory: string;
  explanation: string;
}

export interface SpeechAnalysisResult {
  transcript: string;
  clarityScore: number;
  pronunciationScore: number;
  grammarScore: number;
  overallAssessment: string;
  pronunciationErrors: PronunciationError[];
  grammarMistakes: GrammarMistake[];
  correctedFullText: string;
  targetedPracticePhrases: string[];
  referencePrompt?: string;
  createdAt: string;
}

export interface TextCorrection {
  type: string;
  original: string;
  corrected: string;
  ruleExplanation: string;
  futureSuggestion: string;
}

export interface PhrasingAlternative {
  register: string;
  phrasing: string;
  whyItWorks: string;
}

export interface VocabularyUpgrade {
  originalWord: string;
  suggestedWord: string;
  nuance: string;
  exampleSentence: string;
}

export type WritingModeTrack = "quick" | "paragraph" | "essay";

export interface ParagraphStructuralAnalysis {
  hasTopicSentence: boolean;
  topicSentenceFeedback: string;
  coherenceScore: number;
  transitionsUsed: string[];
  suggestedTransitions: string[];
  cohesionFeedback: string;
  structuralChecklist: {
    topicSentence: "strong" | "needs-work" | "missing";
    supportingDetail: "strong" | "needs-work" | "missing";
    evidenceExample: "strong" | "needs-work" | "missing";
    conclusionLink: "strong" | "needs-work" | "missing";
  };
  essayThesisEvaluation?: {
    strength: "strong" | "moderate" | "weak";
    thesisStatementFeedback: string;
    suggestedThesisUpgrade?: string;
  };
  paragraphBreakdownTip: string;
}

export interface TextAnalysisResult {
  originalText: string;
  correctedText: string;
  cefrLevel: string;
  overallAssessment: string;
  corrections: TextCorrection[];
  phrasingAlternatives: PhrasingAlternative[];
  vocabularyUpgrades: VocabularyUpgrade[];
  encouragingSummary: string;
  context?: string;
  writingTrack?: WritingModeTrack;
  structureAnalysis?: ParagraphStructuralAnalysis;
  createdAt: string;
}

export interface PracticePrompt {
  id: string;
  title: string;
  category: "Pronunciation Drills" | "Everyday English" | "Workplace & Career" | "Past Tense -ed" | "Idioms & Fluency";
  level: "Beginner" | "Intermediate" | "Advanced";
  targetPhonemes: string[];
  text: string;
  focusHint: string;
  syllableBreakdown?: string;
  phoneticTranscription?: string;
  accentFocus?: string;
  audioTip?: string;
}

export interface SoundLabItem {
  id: string;
  symbol: string;
  name: string;
  type: "consonant" | "vowel" | "ending" | "stress";
  description: string;
  mouthGuide: string;
  commonMistake: string;
  sampleWords: { word: string; ipa: string; example: string }[];
  minimalPairs: { wordA: string; ipaA: string; wordB: string; ipaB: string }[];
}

export interface SavedSession {
  id: string;
  type: "speech" | "text";
  timestamp: string;
  title: string;
  summary: string;
  score?: number;
  speechData?: SpeechAnalysisResult;
  textData?: TextAnalysisResult;
}
