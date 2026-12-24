import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';

export type TelepathyPhase = 'idle' | 'answering' | 'revealed';

export interface TelepathyPromptView {
  text: string;
  category: string;
}

/**
 * The shared telepathy session as the caller sees it. The partner's entry
 * and the match verdict only appear once both partners answered.
 */
export interface TelepathyView {
  phase: TelepathyPhase;
  hasPartner: boolean;
  prompt: TelepathyPromptView | null;
  yourEntry: string | null;
  partnerEntry: string | null;
  partnerAnswered: boolean;
  youAnswered: boolean;
  youNext: boolean;
  partnerNext: boolean;
  matched: boolean | null;
  roundsPlayed: number;
  matches: number;
  currentStreak: number;
  bestStreak: number;
}

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function readPhase(value: unknown): TelepathyPhase {
  return value === 'answering' || value === 'revealed' ? value : 'idle';
}

function readCount(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
    ? value
    : 0;
}

function readEntry(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function readPrompt(value: unknown): TelepathyPromptView | null {
  if (!isRecord(value)) {
    return null;
  }
  return {
    text: typeof value.text === 'string' ? value.text : '',
    category: typeof value.category === 'string' ? value.category : '',
  };
}

/** Tolerant parser: malformed fields fall back to the idle lobby view. */
export function readTelepathyView(value: unknown): TelepathyView {
  if (!isRecord(value)) {
    fail('telepathy view');
  }
  return {
    phase: readPhase(value.phase),
    hasPartner: value.hasPartner === true,
    prompt: readPrompt(value.prompt),
    yourEntry: readEntry(value.yourEntry),
    partnerEntry: readEntry(value.partnerEntry),
    partnerAnswered: value.partnerAnswered === true,
    youAnswered: value.youAnswered === true,
    youNext: value.youNext === true,
    partnerNext: value.partnerNext === true,
    matched:
      value.matched === true ? true : value.matched === false ? false : null,
    roundsPlayed: readCount(value.roundsPlayed),
    matches: readCount(value.matches),
    currentStreak: readCount(value.currentStreak),
    bestStreak: readCount(value.bestStreak),
  };
}
