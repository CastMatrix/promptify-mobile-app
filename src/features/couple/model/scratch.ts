import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';

export type ScratchPhase = 'idle' | 'active' | 'revealed';

export type FoilTheme = 'gold' | 'silver' | 'rose';

export const FOIL_THEMES: readonly FoilTheme[] = ['gold', 'silver', 'rose'];

/**
 * The shared scratch card as the caller sees it. The surprise text only
 * appears once the card is revealed — before that, neither phone receives
 * the words hiding under the foil.
 */
export interface ScratchView {
  phase: ScratchPhase;
  hasPartner: boolean;
  foilTheme: FoilTheme;
  scratchPercent: number;
  surpriseCategory: string;
  surpriseText: string | null;
  dealtByMe: boolean;
  revealedByMe: boolean;
  roundsPlayed: number;
}

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function readPhase(value: unknown): ScratchPhase {
  return value === 'active' || value === 'revealed' ? value : 'idle';
}

function readCount(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
    ? value
    : 0;
}

function readPercent(value: unknown): number {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 100
    ? value
    : 0;
}

function readFoil(value: unknown): FoilTheme {
  return value === 'silver' || value === 'rose' ? value : 'gold';
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function readNullableText(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/** Tolerant parser: malformed fields fall back to the idle lobby view. */
export function readScratchView(value: unknown): ScratchView {
  if (!isRecord(value)) {
    fail('scratch view');
  }
  return {
    phase: readPhase(value.phase),
    hasPartner: value.hasPartner === true,
    foilTheme: readFoil(value.foilTheme),
    scratchPercent: readPercent(value.scratchPercent),
    surpriseCategory: readText(value.surpriseCategory),
    surpriseText: readNullableText(value.surpriseText),
    dealtByMe: value.dealtByMe === true,
    revealedByMe: value.revealedByMe === true,
    roundsPlayed: readCount(value.roundsPlayed),
  };
}
