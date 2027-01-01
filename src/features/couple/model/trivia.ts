import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';

export type TriviaPhase = 'idle' | 'answering' | 'revealed' | 'finished';
export type TriviaMode = 'daily' | 'battle' | 'memory' | 'category';
export type TriviaRole = 'subject' | 'guesser' | 'shared';

export const TRIVIA_CATEGORIES = [
  'aboutMe',
  'ourStory',
  'memories',
  'thisOrThat',
  'love',
  'funny',
  'future',
] as const;

export type TriviaCategory = (typeof TRIVIA_CATEGORIES)[number];

export interface TriviaQuestionView {
  prompt: string;
  category: string;
  options: string[];
  kind: string;
  role: TriviaRole;
}

export interface TriviaHistoryView {
  playedOn: string;
  mode: TriviaMode;
  category: string;
  yourScore: number;
  partnerScore: number;
  matched: number;
  differed: number;
}

/**
 * The shared trivia session as the caller sees it. Picks stay hidden until
 * both partners have answered.
 */
export interface TriviaView {
  phase: TriviaPhase;
  hasPartner: boolean;
  currentIndex: number;
  totalQuestions: number;
  mode: TriviaMode;
  category: string;
  question: TriviaQuestionView | null;
  correctIndex: number | null;
  yourAnswer: number | null;
  partnerAnswer: number | null;
  partnerAnswered: boolean;
  youAnswered: boolean;
  youNext: boolean;
  partnerNext: boolean;
  yourScore: number;
  partnerScore: number;
  yourTotalScore: number;
  partnerTotalScore: number;
  roundsPlayed: number;
  streak: number;
  dailyDone: boolean;
  matched: boolean | null;
  revealNote: string | null;
  matchedCount: number;
  differedCount: number;
  customCount: number;
  customQuestions: TriviaCustomQuestionView[];
  history: TriviaHistoryView[];
}

export interface TriviaCustomQuestionView {
  id: string;
  prompt: string;
  options: string[];
}

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function readPhase(value: unknown): TriviaPhase {
  return value === 'answering' || value === 'revealed' || value === 'finished'
    ? value
    : 'idle';
}

function readMode(value: unknown): TriviaMode {
  return value === 'battle' || value === 'memory' || value === 'category'
    ? value
    : 'daily';
}

function readRole(value: unknown): TriviaRole {
  return value === 'subject' || value === 'guesser' ? value : 'shared';
}

function readCount(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
    ? value
    : 0;
}

function readIndex(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
    ? value
    : null;
}

function readQuestion(value: unknown): TriviaQuestionView | null {
  if (!isRecord(value)) {
    return null;
  }
  return {
    prompt: typeof value.prompt === 'string' ? value.prompt : '',
    category: typeof value.category === 'string' ? value.category : '',
    options: Array.isArray(value.options)
      ? value.options.filter(
          (option): option is string => typeof option === 'string',
        )
      : [],
    kind: typeof value.kind === 'string' ? value.kind : 'shared',
    role: readRole(value.role),
  };
}

function readCustomQuestions(value: unknown): TriviaCustomQuestionView[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap(entry => {
    if (
      !isRecord(entry) ||
      typeof entry.id !== 'string' ||
      typeof entry.prompt !== 'string' ||
      !Array.isArray(entry.options)
    ) {
      return [];
    }
    const options = entry.options.filter(
      (option): option is string => typeof option === 'string',
    );
    if (options.length === 0) {
      return [];
    }
    return [{ id: entry.id, prompt: entry.prompt, options }];
  });
}

function readHistory(value: unknown): TriviaHistoryView[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap(entry => {
    if (!isRecord(entry) || typeof entry.playedOn !== 'string') {
      return [];
    }
    return [
      {
        playedOn: entry.playedOn,
        mode: readMode(entry.mode),
        category: typeof entry.category === 'string' ? entry.category : '',
        yourScore: readCount(entry.yourScore),
        partnerScore: readCount(entry.partnerScore),
        matched: readCount(entry.matched),
        differed: readCount(entry.differed),
      },
    ];
  });
}

/** Tolerant parser: malformed fields fall back to the empty lobby view. */
export function readTriviaView(value: unknown): TriviaView {
  if (!isRecord(value)) {
    fail('trivia view');
  }
  return {
    phase: readPhase(value.phase),
    hasPartner: value.hasPartner === true,
    currentIndex: readCount(value.currentIndex),
    totalQuestions: readCount(value.totalQuestions),
    mode: readMode(value.mode),
    category: typeof value.category === 'string' ? value.category : '',
    question: readQuestion(value.question),
    correctIndex: readIndex(value.correctIndex),
    yourAnswer: readIndex(value.yourAnswer),
    partnerAnswer: readIndex(value.partnerAnswer),
    partnerAnswered: value.partnerAnswered === true,
    youAnswered: value.youAnswered === true,
    youNext: value.youNext === true,
    partnerNext: value.partnerNext === true,
    yourScore: readCount(value.yourScore),
    partnerScore: readCount(value.partnerScore),
    yourTotalScore: readCount(value.yourTotalScore),
    partnerTotalScore: readCount(value.partnerTotalScore),
    roundsPlayed: readCount(value.roundsPlayed),
    streak: readCount(value.streak),
    dailyDone: value.dailyDone === true,
    matched: typeof value.matched === 'boolean' ? value.matched : null,
    revealNote: typeof value.revealNote === 'string' ? value.revealNote : null,
    matchedCount: readCount(value.matchedCount),
    differedCount: readCount(value.differedCount),
    customCount: readCount(value.customCount),
    customQuestions: readCustomQuestions(value.customQuestions),
    history: readHistory(value.history),
  };
}
