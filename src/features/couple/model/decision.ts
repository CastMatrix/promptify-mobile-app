import { isRecord } from '../../../core/api/envelope';
import { ApiContractError } from '../../../core/errors/AppError';

/** One wheel slice as this phone may see it. Partner titles stay null until revealed. */
export interface DecideIdeaView {
  id: string;
  title: string | null;
  mine: boolean;
  revealed: boolean;
  createdAt: string;
}

export type DecideAskKind = 'spin' | 'reset';

export interface DecideAskView {
  kind: DecideAskKind;
  byMe: boolean;
  accepted: boolean;
}

/** Viewer-relative roulette state, mirroring the backend view. */
export interface DecideView {
  ideas: DecideIdeaView[];
  ask: DecideAskView | null;
  lastWinnerId: string | null;
  spinRound: number;
}

function fail(what: string): never {
  throw new ApiContractError(`The server sent an unexpected ${what}.`);
}

function readIdea(value: unknown): DecideIdeaView | null {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    value.id.length === 0
  ) {
    return null;
  }
  return {
    id: value.id,
    title: typeof value.title === 'string' ? value.title : null,
    mine: value.mine === true,
    revealed: value.revealed === true,
    createdAt: typeof value.createdAt === 'string' ? value.createdAt : '',
  };
}

export function readDecideView(value: unknown): DecideView {
  if (!isRecord(value)) {
    fail('decision view');
  }
  const ideas = Array.isArray(value.ideas)
    ? value.ideas
        .map(readIdea)
        .filter((idea): idea is DecideIdeaView => idea !== null)
    : [];
  let ask: DecideAskView | null = null;
  if (
    isRecord(value.ask) &&
    (value.ask.kind === 'spin' || value.ask.kind === 'reset')
  ) {
    ask = {
      kind: value.ask.kind,
      byMe: value.ask.byMe === true,
      accepted: value.ask.accepted === true,
    };
  }
  return {
    ideas,
    ask,
    lastWinnerId:
      typeof value.lastWinnerId === 'string' ? value.lastWinnerId : null,
    spinRound:
      typeof value.spinRound === 'number' &&
      Number.isFinite(value.spinRound) &&
      value.spinRound >= 0
        ? Math.floor(value.spinRound)
        : 0,
  };
}

/** Index of the winning idea in the shared slice order, or -1 when there is none. */
export function decideWinnerIndex(view: DecideView): number {
  if (!view.lastWinnerId) {
    return -1;
  }
  return view.ideas.findIndex(idea => idea.id === view.lastWinnerId);
}
