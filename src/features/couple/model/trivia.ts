import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';

export type TriviaPhase = 'idle' | 'answering' | 'revealed' | 'finished';

export interface TriviaQuestionView {
  prompt: string;
  category: string;
  options: string[];
}

/**
 * The shared trivia session as the caller sees it. Picks and scores are
 * viewer-relative, and `correctIndex`/`partnerAnswer` are only present
 * once the current question has revealed.
 */
export interface TriviaView {
  phase: TriviaPhase;
  hasPartner: boolean;
  currentIndex: number;
  totalQuestions: number;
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
}

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function readPhase(value: unknown): TriviaPhase {
  return value === 'answering' || value === 'revealed' || value === 'finished'
    ? value
    : 'idle';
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
  };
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
  };
}
