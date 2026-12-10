export type PartnerRole = 'creator' | 'invited';

export type CanvasMode = 'draw' | 'snap' | 'mood';

export type MemoryKind = 'doodle' | 'snap' | 'qa' | 'mood' | 'moment';

export type VaultFilter = 'all' | 'doodle' | 'snap' | 'qa' | 'moment';

export type PortraitId =
  | 'coral'
  | 'lavender'
  | 'butter'
  | 'peach'
  | 'ink'
  | 'sea';

export interface Point {
  x: number;
  y: number;
}

export interface Stroke {
  id: string;
  color: string;
  width: number;
  points: Point[];
}

export interface SnapPreset {
  id: string;
  label: string;
  color: string;
}

export interface MemoryItem {
  id: string;
  kind: MemoryKind;
  title: string;
  createdAt: string;
  reaction?: string;
  note?: string;
  emoji?: string;
  strokes?: Stroke[];
  snap?: SnapPreset;
  voiceNoteId?: string;
}

export type CoDrawMode = 'solo' | 'codraw';

export interface CoDrawSession {
  isPartnerActive: boolean;
  partnerCursor: { x: number; y: number; color: string };
  partnerStrokes: Stroke[];
  mode: CoDrawMode;
}

export interface VoiceNote {
  id: string;
  durationSec: number;
  createdAt: string;
  attachedToId?: string;
  waveform: number[];
}

export type HapticPattern =
  | 'heartbeat'
  | 'kiss'
  | 'hug'
  | 'miss_you'
  | 'love_you'
  | 'good_night'
  | 'gentle_touch'
  | 'reassurance';

export interface HapticPulses {
  lastSentPattern: HapticPattern;
  lastReceivedPattern: HapticPattern;
  lastReceivedAt: string | null;
  incomingPulseActive: boolean;
}

export interface PartnerTelemetry {
  batteryLevel: number;
  isCharging: boolean;
  stepsToday: number;
  stepGoal: number;
  syncEnabled: boolean;
}

export type SleepStatus = 'awake' | 'sleeping' | 'good_morning';

export interface SleepState {
  status: SleepStatus;
  autoDetectEnabled: boolean;
  lastSleepAt: string;
  lastWakeAt: string;
}

export interface Milestone {
  id: string;
  label: string;
  days: number;
}

export interface MoodChip {
  emoji: string;
  label: string;
}

export type PetSpecies = 'sprout_cat' | 'bonsai_fox';
export type PetHealth = 'thriving' | 'happy' | 'wilting';

export interface CompanionPet {
  name: string;
  species: PetSpecies;
  level: number;
  xp: number;
  streakDays: number;
  healthState: PetHealth;
  partnerCheckedInToday: boolean;
  userCheckedInToday: boolean;
}

export type DateJarCategory = 'movie' | 'restaurant' | 'trip';

export interface DateJarItem {
  id: string;
  title: string;
  category: DateJarCategory;
  addedBy: 'You' | 'Diya';
  completed: boolean;
}

export interface RouletteIdea {
  id: string;
  title: string;
  addedBy: string;
}

export interface TriviaQuestion {
  id: string;
  prompt: string;
  options: string[];
  selectedOptionIndex: number | null;
  partnerGuessIndex: number;
  actualAnswerIndex: number;
}

export interface TriviaSession {
  weekNumber: number;
  compatibilityScore: number;
  questions: TriviaQuestion[];
}

export type CapsuleMedia = 'letter' | 'photo' | 'video';

export interface TimeCapsule {
  id: string;
  title: string;
  unlockDateLabel: string;
  daysRemaining: number;
  mediaType: CapsuleMedia;
  isUnlocked: boolean;
  authoredByYou: boolean;
  previewText: string;
}

export interface NowPlaying {
  trackTitle: string;
  artist: string;
  albumArtLabel: string;
  progressSec: number;
  durationSec: number;
  isPlayingPreview: boolean;
  addedToSharedPlaylist: boolean;
  sharedPlaylistCount: number;
}

export type FlightStatus = 'scheduled' | 'in_air' | 'landed';

export interface FlightTracker {
  flightNumber: string;
  originCode: string;
  destinationCode: string;
  status: FlightStatus;
  progressPercent: number;
  landingCountdownLabel: string;
  departureTimeLocal: string;
  arrivalTimeLocal: string;
}

export type WatchPlatform = 'Netflix' | 'JioHotstar' | 'YouTube' | 'Prime';

export interface WatchParty {
  selectedPlatform: WatchPlatform;
  titleHint: string;
  countdownValue: number | null;
  status: 'idle' | 'counting' | 'playing';
  partnerReady: boolean;
}

export type GiftOccasion = 'Birthday' | 'Anniversary' | 'Just Because';

export interface WishlistItem {
  id: string;
  title: string;
  urlOrNote: string;
  sizeOrVariant?: string;
  occasion: GiftOccasion;
  addedBy: 'You' | 'Diya';
  isClaimed: boolean;
  spoilerShield: boolean;
}

export interface TimezoneSlot {
  hourLabel: string;
  yourFree: boolean;
  partnerFree: boolean;
  isOverlap: boolean;
}

export interface TimezoneOverlap {
  yourTzLabel: string;
  partnerTzLabel: string;
  offsetHoursDiff: number;
  slots: TimezoneSlot[];
}

export type MemoryPinKind = 'snap' | 'meetup';

export interface MemoryPin {
  id: string;
  placeName: string;
  cityLabel: string;
  coordsLabel: string;
  dateLabel: string;
  caption: string;
  kind: MemoryPinKind;
}

export interface RelationshipWrapped {
  periodLabel: string;
  topMood: string;
  topMoodCount: number;
  topDoodleColor: string;
  topDoodleHex: string;
  longestStreakDays: number;
  totalDoodles: number;
  highlightMemoryTitle: string;
}

export type ThrowbackBucket = '1 Month Ago' | '6 Months Ago' | '1 Year Ago';

export interface Throwback {
  id: string;
  bucket: ThrowbackBucket;
  dateLabel: string;
  title: string;
  kind: 'doodle' | 'snap';
}

export type WidgetFrame =
  | 'classic'
  | 'monsoon'
  | 'winter'
  | 'valentines'
  | 'diwali'
  | 'polaroid';

export type WidgetFont = 'sans' | 'handwritten' | 'editorial';

export interface WidgetTheme {
  activeFrame: WidgetFrame;
  fontStyle: WidgetFont;
}

export type KeepsakeFormat = 'Hardcover 8x8' | 'Softcover Mini';

export interface KeepsakeBook {
  editionTitle: string;
  format: KeepsakeFormat;
  selectedCount: number;
  totalPages: number;
  recipientName: string;
  citySummary: string;
  orderSubmitted: boolean;
}

export interface DashboardStack {
  lockScreenWidget: 'Countdown' | 'Mood' | 'Doodle';
  homePrimaryWidget: 'Doodle' | 'Photo Frame' | 'Countdown';
  homeSecondaryWidget: 'Pet & Streak' | 'Now Playing' | 'Flight Tracker';
}

export interface RedHandedBadge {
  optIn: boolean;
  activeBadge: string;
  category: 'scrolling' | 'coding' | 'late_night';
}

export interface WalkieTalkie {
  isTransmitting: boolean;
  incomingActive: boolean;
  silentModeBanner: boolean;
  lastClipDurationSec: number;
}

export interface PetSuitcase {
  suitcasePacked: boolean;
  reason: string;
  partnerIgnoredCount: number;
}

export interface SplitSnap {
  windowActive: boolean;
  secondsLeft: number;
  frontLabel: string;
  backLabel: string;
  partnerSnapped: boolean;
}

export interface TelepathyGame {
  prompt: string;
  secondsLeft: number;
  isRunning: boolean;
  myEntry: string;
  partnerEntry: string;
  matchedBadgeUnlocked: boolean;
}

export interface ProximityRadar {
  activeWithin5km: boolean;
  distanceMeters: number;
  stageLabel: '1.2 km' | '400 m' | '50 m' | 'Look behind you!';
}

export interface ScratchOff {
  isScratched: boolean;
  scratchPercent: number;
  secretCaption: string;
  foilTheme: 'gold' | 'silver' | 'rose';
}

export interface MoodWeather {
  weatherMode: 'sunny_glow' | 'cozy_rain' | 'late_neon' | 'date_sparks';
  autoSyncWithMoods: boolean;
}

export interface CarePackage {
  roughDayActive: boolean;
  sweetNote: string;
  voiceCount: number;
  photoCount: number;
  activeSlideIndex: number;
}

export interface HalfHeartPair {
  motif: 'locket' | 'cassette' | 'map';
  phonesSnappedTogether: boolean;
}

export interface CustomSticker {
  id: string;
  label: string;
  emojiOrTag: string;
  cutoutReady: boolean;
}

export interface DinnerTable {
  userEatingNow: boolean;
  partnerEatingNow: boolean;
  userMealLabel: string;
  partnerMealLabel: string;
}
