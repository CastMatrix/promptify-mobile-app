export type VinylSide = 'A' | 'B';
export type RecordStatus = 'draft' | 'sent';
export type RecordDirection = 'sent' | 'received';
export type PlaybackStatus = 'playing' | 'paused' | 'stopped';
export type MediaPurpose =
  | 'track-audio'
  | 'cover-photo'
  | 'reveal-photo'
  | 'avatar-photo'
  | 'capsule-video';
export type RecordBox = 'received' | 'sent' | 'all';

export interface VinylTrack {
  id: string;
  side: VinylSide;
  position: number;
  title: string;
  durationMs: number;
  contentType: string;
  audioUrl: string;
}

export interface RecordReveal {
  locked: boolean;
  message: string | null;
  photoUrl: string | null;
}

export interface RecordSummary {
  id: string;
  title: string;
  labelText: string | null;
  labelColor: string;
  coverPhotoUrl: string | null;
  status: RecordStatus;
  direction: RecordDirection;
  from: { id: string; name: string };
  trackCount: number;
  totalDurationMs: number;
  hasReveal: boolean;
  sentAt: string | null;
  firstPlayedAt: string | null;
  completedAt: string | null;
}

export interface VinylRecord extends RecordSummary {
  sides: Record<VinylSide, VinylTrack[]>;
  reveal: RecordReveal | null;
}

/** The shared turntable. startedAt is server time (epoch ms) when positionMs was true. */
export interface PlaybackState {
  recordId: string;
  side: VinylSide;
  trackId: string | null;
  status: PlaybackStatus;
  positionMs: number;
  startedAt: number;
  revision: number;
  updatedBy: string | null;
}

export type PlaybackCommand =
  | {
      type: 'play';
      recordId: string;
      side: VinylSide;
      trackId: string;
      positionMs: number;
    }
  | { type: 'pause'; recordId: string }
  | { type: 'resume'; recordId: string }
  | { type: 'seek'; recordId: string; positionMs: number }
  | { type: 'track'; recordId: string; trackId: string }
  | { type: 'side'; recordId: string; side: VinylSide }
  | { type: 'stop'; recordId: string };

export interface UploadTicket {
  key: string;
  uploadUrl: string;
  method: 'PUT';
  headers: Record<string, string>;
}

export interface MoodState {
  emoji: string;
  label: string;
  note: string | null;
}

export interface PartnerHome {
  status: 'pending' | 'linked' | 'unlinked';
  inviteCode: string | null;
  youId: string | null;
  youName: string | null;
  youAvatarUrl: string | null;
  partnerName: string | null;
  partnerAvatarUrl: string | null;
  moods: { yours: MoodState | null; partner: MoodState | null };
}
