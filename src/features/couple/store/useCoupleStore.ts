import { create } from 'zustand';

import { seedHeart } from '../model/doodle';
import {
  coupleName,
  nextSky,
  type CoupleName,
  type GoogleWeatherId,
} from '../model/googleWeather';
import { daysAgo } from '../model/time';
import { moodToWeather, RED_HANDED_BADGES } from '../model/viralCopy';
import type {
  CanvasMode,
  CarePackage,
  CoDrawSession,
  CompanionPet,
  CustomSticker,
  DashboardStack,
  DateJarCategory,
  DateJarItem,
  DinnerTable,
  FlightStatus,
  FlightTracker,
  HalfHeartPair,
  HapticPattern,
  HapticPulses,
  KeepsakeBook,
  KeepsakeFormat,
  MemoryItem,
  MemoryPin,
  Milestone,
  MoodChip,
  MoodWeather,
  NowPlaying,
  RedHandedBadge,
  RelationshipWrapped,
  RouletteIdea,
  PartnerRole,
  PartnerTelemetry,
  PortraitId,
  PetHealth,
  PetSuitcase,
  ProximityRadar,
  ScratchOff,
  SleepState,
  SleepStatus,
  SplitSnap,
  SnapPreset,
  Stroke,
  TelepathyGame,
  Throwback,
  TimeCapsule,
  TimezoneOverlap,
  TriviaSession,
  VoiceNote,
  WalkieTalkie,
  WatchParty,
  WatchPlatform,
  WidgetFont,
  WidgetFrame,
  WidgetTheme,
  WishlistItem,
} from '../model/types';

export const MOOD_CHIPS: MoodChip[] = [
  { emoji: '🥰', label: 'Miss u' },
  { emoji: '💼', label: 'Busy' },
  { emoji: '😴', label: 'Sleepy' },
  { emoji: '🍜', label: 'Eating' },
];

export const SNAP_PRESETS: SnapPreset[] = [
  { id: 'window', label: 'Window light', color: '#FFD7B5' },
  { id: 'coffee', label: 'Coffee cup', color: '#C4A484' },
  { id: 'dusk', label: 'Street at dusk', color: '#A78BFA' },
];

const INVITE_CODE = 'K7P-92X';

const SEED_TRIVIA: TriviaSession = {
  weekNumber: 12,
  compatibilityScore: 84,
  questions: [
    {
      id: 'triv-1',
      prompt: 'What do I hum while making tea?',
      options: ['An old film song', 'Nothing', 'The kettle itself'],
      selectedOptionIndex: null,
      partnerGuessIndex: 0,
      actualAnswerIndex: 0,
    },
    {
      id: 'triv-2',
      prompt: 'Where do I want the next trip?',
      options: ['Bengaluru', 'The coast', 'Stay home'],
      selectedOptionIndex: null,
      partnerGuessIndex: 0,
      actualAnswerIndex: 1,
    },
    {
      id: 'triv-3',
      prompt: 'What do I do when the train is late?',
      options: ['Text you', 'Read', 'Pace the platform'],
      selectedOptionIndex: null,
      partnerGuessIndex: 0,
      actualAnswerIndex: 0,
    },
  ],
};

function scoreTrivia(questions: TriviaSession['questions']): number {
  const answered = questions.filter(item => item.selectedOptionIndex !== null);
  if (answered.length === 0) {
    return 84;
  }
  const matches = answered.filter(
    item => item.selectedOptionIndex === item.actualAnswerIndex,
  ).length;
  return Math.round((matches / answered.length) * 100);
}

const INITIAL_MEETUP =
  Date.now() + 14 * 86_400_000 + 6 * 3_600_000 + 22 * 60_000;

function seedMemories(): MemoryItem[] {
  return [
    {
      id: 'mem-doodle-1',
      kind: 'doodle',
      title: 'Good-morning heart',
      createdAt: daysAgo(1),
      reaction: '❤️',
      strokes: [seedHeart()],
    },
    {
      id: 'mem-snap-1',
      kind: 'snap',
      title: 'Coffee cup',
      createdAt: daysAgo(3),
      reaction: '🔥',
      snap: SNAP_PRESETS[1],
      voiceNoteId: 'voice-seed-1',
    },
    {
      id: 'mem-qa-1',
      kind: 'qa',
      title: 'Daily Question #41',
      createdAt: daysAgo(4),
      note: 'You always text me when your train is late.',
    },
  ];
}

interface CoupleState {
  role: PartnerRole;
  linked: boolean;
  you: string;
  partner: string;
  partnerOnline: boolean;
  together: boolean;
  distanceKm: number;
  skies: Record<CoupleName, GoogleWeatherId>;
  portraits: Record<CoupleName, PortraitId>;
  weatherLabel: string;
  partnerMood: string;
  draftMood: MoodChip;
  draftNote: string;
  mode: CanvasMode;
  strokes: Stroke[];
  snap: SnapPreset | null;
  reactions: string[];
  questionNumber: number;
  streak: number;
  prompt: string;
  yourAnswer: string;
  partnerAnswer: string;
  answerSubmitted: boolean;
  meetupTitle: string;
  meetupAt: number;
  togetherDays: number;
  milestones: Milestone[];
  memories: MemoryItem[];
  inviteCode: string;
  coDrawSession: CoDrawSession;
  voiceNotes: VoiceNote[];
  draftVoiceNoteId: string | null;
  hapticPulses: HapticPulses;
  partnerTelemetry: PartnerTelemetry;
  sleepState: SleepState;
  companionPet: CompanionPet;
  dateJarItems: DateJarItem[];
  rouletteIdeas: RouletteIdea[];
  rouletteAskedBy: string | null;
  rouletteAskKind: 'spin' | 'reset' | null;
  rouletteAccepted: boolean;
  revealedRouletteIds: string[];
  triviaSession: TriviaSession;
  timeCapsules: TimeCapsule[];
  nowPlaying: NowPlaying;
  flightTracker: FlightTracker;
  watchParty: WatchParty;
  wishlistItems: WishlistItem[];
  timezoneOverlap: TimezoneOverlap;
  memoryPins: MemoryPin[];
  relationshipWrapped: RelationshipWrapped;
  throwbacks: Throwback[];
  pinnedThrowbackId: string | null;
  widgetTheme: WidgetTheme;
  keepsakeBook: KeepsakeBook;
  dashboardStack: DashboardStack;
  redHandedBadge: RedHandedBadge;
  walkieTalkie: WalkieTalkie;
  petSuitcase: PetSuitcase;
  splitSnap: SplitSnap;
  telepathyGame: TelepathyGame;
  proximityRadar: ProximityRadar;
  scratchOff: ScratchOff;
  moodWeather: MoodWeather;
  carePackage: CarePackage;
  halfHeartPair: HalfHeartPair;
  customStickers: CustomSticker[];
  dinnerTable: DinnerTable;
  setRole: (role: PartnerRole) => void;
  setTogether: (together: boolean) => void;
  setOwnPortrait: (portrait: PortraitId) => void;
  cycleSky: () => void;
  publishMood: (partnerMood: string) => void;
  setMode: (mode: CanvasMode) => void;
  setDraftMood: (mood: MoodChip) => void;
  setDraftNote: (note: string) => void;
  addStroke: (stroke: Stroke) => void;
  undoStroke: () => void;
  clearStrokes: () => void;
  setSnap: (snap: SnapPreset) => void;
  addReaction: (emoji: string) => void;
  submitAnswer: (answer: string) => void;
  addMemory: (item: MemoryItem) => void;
  setPartnerDrawing: (active: boolean) => void;
  setPartnerCursor: (cursor: CoDrawSession['partnerCursor']) => void;
  addPartnerStroke: (stroke: Stroke) => void;
  undoPartnerStroke: () => void;
  clearCoDraw: () => void;
  setCoDrawMode: (mode: CoDrawSession['mode']) => void;
  addVoiceNote: (note: VoiceNote) => void;
  attachVoiceNote: (id: string, attachedToId: string) => void;
  setDraftVoiceNote: (id: string | null) => void;
  sendHaptic: (pattern: HapticPattern) => void;
  receiveHaptic: (pattern: HapticPattern) => void;
  setTelemetrySharing: (enabled: boolean) => void;
  setPartnerCharging: (charging: boolean) => void;
  setSleepStatus: (status: SleepStatus) => void;
  setAutoDetectSleep: (enabled: boolean) => void;
  checkInCompanion: (who: 'you' | 'partner') => void;
  setPetHealth: (health: PetHealth) => void;
  addDateIdea: (title: string, category: DateJarCategory) => void;
  addRouletteIdea: (title: string) => void;
  askRouletteSpin: () => void;
  askRouletteReset: () => void;
  acceptRouletteSpin: () => void;
  clearRouletteAsk: () => void;
  revealRouletteIdea: (id: string) => void;
  toggleDateIdea: (id: string) => void;
  answerTrivia: (questionId: string, optionIndex: number) => void;
  resetTrivia: () => void;
  addTimeCapsule: (
    capsule: Omit<TimeCapsule, 'id' | 'isUnlocked' | 'authoredByYou'>,
  ) => void;
  togglePreview: (playing: boolean) => void;
  tickPreview: () => void;
  addToSharedPlaylist: () => void;
  trackFlight: (flightNumber: string) => void;
  setFlightStatus: (status: FlightStatus) => void;
  setWatchPlatform: (platform: WatchPlatform) => void;
  setWatchTitle: (title: string) => void;
  setPartnerReady: (ready: boolean) => void;
  setWatchCountdown: (
    status: WatchParty['status'],
    countdownValue: number | null,
  ) => void;
  addWishlistItem: (
    item: Omit<WishlistItem, 'id' | 'addedBy' | 'isClaimed' | 'spoilerShield'>,
  ) => void;
  claimWishlistItem: (id: string) => void;
  setSpoilerShield: (enabled: boolean) => void;
  toggleYourFreeHour: (hourLabel: string) => void;
  setWrappedPeriod: (period: 'year' | 'month') => void;
  pinThrowback: (id: string) => void;
  setWidgetFrame: (frame: WidgetFrame) => void;
  setWidgetFont: (font: WidgetFont) => void;
  setKeepsakeFormat: (format: KeepsakeFormat) => void;
  setKeepsakeCount: (count: number) => void;
  reserveKeepsake: () => void;
  setLockWidget: (value: DashboardStack['lockScreenWidget']) => void;
  setHomePrimaryWidget: (value: DashboardStack['homePrimaryWidget']) => void;
  setHomeSecondaryWidget: (
    value: DashboardStack['homeSecondaryWidget'],
  ) => void;
  setRedHandedOptIn: (optIn: boolean) => void;
  setRedHandedCategory: (category: RedHandedBadge['category']) => void;
  setTransmitting: (isTransmitting: boolean, clipSec?: number) => void;
  setIncomingWalkie: (incomingActive: boolean) => void;
  setSilentWalkie: (silentModeBanner: boolean) => void;
  setSuitcasePacked: (packed: boolean) => void;
  bringPetHome: () => void;
  startSplitSnap: () => void;
  tickSplitSnap: () => void;
  captureSplitSide: (side: 'front' | 'back') => void;
  setPartnerSnapped: (partnerSnapped: boolean) => void;
  setTelepathyEntry: (myEntry: string) => void;
  startTelepathy: () => void;
  tickTelepathy: () => void;
  setRadarStage: (stageLabel: ProximityRadar['stageLabel']) => void;
  scratchMore: () => void;
  setFoilTheme: (foilTheme: ScratchOff['foilTheme']) => void;
  resetScratch: () => void;
  setWeatherMode: (weatherMode: MoodWeather['weatherMode']) => void;
  setAutoMoodWeather: (autoSyncWithMoods: boolean) => void;
  setRoughDay: (roughDayActive: boolean) => void;
  setSweetNote: (sweetNote: string) => void;
  setCareSlide: (activeSlideIndex: number) => void;
  setHalfMotif: (motif: HalfHeartPair['motif']) => void;
  snapPhones: (together: boolean) => void;
  addCutoutSticker: () => void;
  setUserEating: (userEatingNow: boolean) => void;
  setPartnerEating: (partnerEatingNow: boolean) => void;
  linkAccounts: () => void;
  unlink: () => void;
  setMeetup: (title: string, meetupAt: number) => void;
  addMilestone: (label: string) => void;
}

export const useCoupleStore = create<CoupleState>(set => ({
  role: 'creator',
  linked: false,
  you: 'Aarav',
  partner: 'Diya',
  partnerOnline: true,
  together: false,
  distanceKm: 340,
  skies: { Aarav: 'CLEAR', Diya: 'LIGHT_RAIN' },
  portraits: { Aarav: 'coral', Diya: 'lavender' },
  weatherLabel: '22°C 🌦️',
  partnerMood: '☕ Missing you • Busy until 7 PM',
  draftMood: MOOD_CHIPS[0] ?? { emoji: '🥰', label: 'Miss u' },
  draftNote: '',
  mode: 'draw',
  strokes: [seedHeart()],
  snap: null,
  reactions: [],
  questionNumber: 42,
  streak: 18,
  prompt:
    'What is one tiny everyday habit of mine that secretly makes you smile?',
  yourAnswer: '',
  partnerAnswer:
    'The way you hum when you make tea. I hear it from the other room and the whole day feels softer.',
  answerSubmitted: false,
  meetupTitle: '✈️ BENGALURU TRIP',
  meetupAt: INITIAL_MEETUP,
  togetherDays: 412,
  milestones: [{ id: 'together', label: 'Days Together', days: 412 }],
  memories: seedMemories(),
  inviteCode: INVITE_CODE,
  coDrawSession: {
    isPartnerActive: false,
    partnerCursor: { x: 120, y: 90, color: '#A78BFA' },
    partnerStrokes: [],
    mode: 'solo',
  },
  voiceNotes: [
    {
      id: 'voice-seed-1',
      durationSec: 7,
      createdAt: daysAgo(1),
      attachedToId: 'mem-doodle-1',
      waveform: [0.3, 0.6, 0.9, 0.5, 0.8, 0.4, 0.7, 1, 0.6, 0.35, 0.75, 0.5],
    },
  ],
  draftVoiceNoteId: null,
  hapticPulses: {
    lastSentPattern: 'kiss',
    lastReceivedPattern: 'kiss',
    lastReceivedAt: null,
    incomingPulseActive: false,
  },
  partnerTelemetry: {
    batteryLevel: 14,
    isCharging: false,
    stepsToday: 6840,
    stepGoal: 10000,
    syncEnabled: true,
  },
  sleepState: {
    status: 'awake',
    autoDetectEnabled: false,
    lastSleepAt: daysAgo(1),
    lastWakeAt: new Date().toISOString(),
  },
  companionPet: {
    name: 'Miso',
    species: 'sprout_cat',
    level: 4,
    xp: 40,
    streakDays: 18,
    healthState: 'thriving',
    partnerCheckedInToday: false,
    userCheckedInToday: false,
  },
  rouletteIdeas: [
    { id: 'roulette-1', title: 'Cook at home', addedBy: 'Aarav' },
    { id: 'roulette-2', title: 'Night walk', addedBy: 'Diya' },
    { id: 'roulette-3', title: 'Board game', addedBy: 'Aarav' },
    { id: 'roulette-4', title: 'Long call', addedBy: 'Diya' },
  ],
  rouletteAskedBy: null,
  rouletteAskKind: null,
  rouletteAccepted: false,
  revealedRouletteIds: [],
  dateJarItems: [
    {
      id: 'date-1',
      title: 'Rainy-day film at home',
      category: 'movie',
      addedBy: 'You',
      completed: false,
    },
    {
      id: 'date-2',
      title: 'Filter coffee and a shared dosa',
      category: 'restaurant',
      addedBy: 'Diya',
      completed: false,
    },
    {
      id: 'date-3',
      title: 'Bengaluru weekend walk',
      category: 'trip',
      addedBy: 'Diya',
      completed: false,
    },
  ],
  triviaSession: SEED_TRIVIA,
  timeCapsules: [
    {
      id: 'cap-1',
      title: 'Anniversary letter',
      unlockDateLabel: 'Anniversary',
      daysRemaining: 42,
      mediaType: 'letter',
      isUnlocked: false,
      authoredByYou: true,
      previewText: 'Open me when we have been us for another year.',
    },
    {
      id: 'cap-2',
      title: 'First morning photo',
      unlockDateLabel: 'Already opened',
      daysRemaining: 0,
      mediaType: 'photo',
      isUnlocked: true,
      authoredByYou: false,
      previewText: 'The window light, your cup, and the note you left.',
    },
    {
      id: 'cap-3',
      title: 'Birthday tape',
      unlockDateLabel: 'Birthday',
      daysRemaining: 18,
      mediaType: 'video',
      isUnlocked: false,
      authoredByYou: true,
      previewText: 'I saved this for the morning of your birthday.',
    },
  ],
  nowPlaying: {
    trackTitle: 'Pink + White',
    artist: 'Frank Ocean',
    albumArtLabel: 'Blonde',
    progressSec: 18,
    durationSec: 184,
    isPlayingPreview: false,
    addedToSharedPlaylist: false,
    sharedPlaylistCount: 6,
  },
  flightTracker: {
    flightNumber: '6E-5312',
    originCode: 'BLR',
    destinationCode: 'DEL',
    status: 'in_air',
    progressPercent: 68,
    landingCountdownLabel: 'Lands in 1h 18m',
    departureTimeLocal: '6:40 PM',
    arrivalTimeLocal: '9:25 PM',
  },
  watchParty: {
    selectedPlatform: 'Netflix',
    titleHint: 'Crime thriller episode',
    countdownValue: null,
    status: 'idle',
    partnerReady: true,
  },
  wishlistItems: [
    {
      id: 'gift-1',
      title: 'Linen shirt',
      urlOrNote: 'The shop on Church Street',
      sizeOrVariant: 'Size M',
      occasion: 'Birthday',
      addedBy: 'Diya',
      isClaimed: false,
      spoilerShield: true,
    },
    {
      id: 'gift-2',
      title: 'Train sketchbook',
      urlOrNote: 'Plain paper, not ruled',
      sizeOrVariant: 'A5',
      occasion: 'Just Because',
      addedBy: 'You',
      isClaimed: false,
      spoilerShield: false,
    },
  ],
  timezoneOverlap: {
    yourTzLabel: 'IST (UTC+5:30)',
    partnerTzLabel: 'GMT (UTC+0)',
    offsetHoursDiff: 5.5,
    slots: [
      {
        hourLabel: '6 PM',
        yourFree: true,
        partnerFree: false,
        isOverlap: false,
      },
      { hourLabel: '7 PM', yourFree: true, partnerFree: true, isOverlap: true },
      { hourLabel: '8 PM', yourFree: true, partnerFree: true, isOverlap: true },
      { hourLabel: '9 PM', yourFree: true, partnerFree: true, isOverlap: true },
      {
        hourLabel: '10 PM',
        yourFree: true,
        partnerFree: true,
        isOverlap: true,
      },
      {
        hourLabel: '11 PM',
        yourFree: false,
        partnerFree: true,
        isOverlap: false,
      },
    ],
  },
  memoryPins: [
    {
      id: 'pin-blr',
      placeName: 'Cubbon Park',
      cityLabel: 'Bengaluru',
      coordsLabel: '12.98° N, 77.59° E',
      dateLabel: '12 Mar 2026',
      caption: 'First meetup doodle under the rain trees',
      kind: 'meetup',
    },
    {
      id: 'pin-del',
      placeName: 'India Gate',
      cityLabel: 'Delhi',
      coordsLabel: '28.61° N, 77.23° E',
      dateLabel: '2 Nov 2025',
      caption: 'Night snap after the flight landed',
      kind: 'snap',
    },
    {
      id: 'pin-goa',
      placeName: 'Baga',
      cityLabel: 'Goa',
      coordsLabel: '15.56° N, 73.75° E',
      dateLabel: '18 Jan 2026',
      caption: 'Sunset snap from the last evening',
      kind: 'snap',
    },
    {
      id: 'pin-hyd',
      placeName: 'Charminar',
      cityLabel: 'Hyderabad',
      coordsLabel: '17.36° N, 78.47° E',
      dateLabel: '9 Aug 2026',
      caption: 'Halfway meetup between the two cities',
      kind: 'meetup',
    },
  ],
  relationshipWrapped: {
    periodLabel: '2026 Wrapped',
    topMood: 'Miss u',
    topMoodCount: 42,
    topDoodleColor: 'Coral',
    topDoodleHex: '#FF6B6B',
    longestStreakDays: 18,
    totalDoodles: 86,
    highlightMemoryTitle: 'Cubbon Park doodle',
  },
  throwbacks: [
    {
      id: 'tb-1m',
      bucket: '1 Month Ago',
      dateLabel: '8 Nov 2026',
      title: 'Tea-cup doodle',
      kind: 'doodle',
    },
    {
      id: 'tb-6m',
      bucket: '6 Months Ago',
      dateLabel: '8 Jun 2026',
      title: 'Monsoon window snap',
      kind: 'snap',
    },
    {
      id: 'tb-1y',
      bucket: '1 Year Ago',
      dateLabel: '8 Dec 2025',
      title: 'First shared heart',
      kind: 'doodle',
    },
  ],
  pinnedThrowbackId: 'tb-1m',
  widgetTheme: {
    activeFrame: 'classic',
    fontStyle: 'sans',
  },
  keepsakeBook: {
    editionTitle: 'Aarav & Diya, 2026',
    format: 'Hardcover 8x8',
    selectedCount: 24,
    totalPages: 48,
    recipientName: 'Diya',
    citySummary: 'Bengaluru 560001',
    orderSubmitted: false,
  },
  dashboardStack: {
    lockScreenWidget: 'Countdown',
    homePrimaryWidget: 'Doodle',
    homeSecondaryWidget: 'Pet & Streak',
  },
  redHandedBadge: {
    optIn: true,
    activeBadge: RED_HANDED_BADGES.scrolling,
    category: 'scrolling',
  },
  walkieTalkie: {
    isTransmitting: false,
    incomingActive: false,
    silentModeBanner: false,
    lastClipDurationSec: 0,
  },
  petSuitcase: {
    suitcasePacked: false,
    reason: 'Diya packed a tiny suitcase because you left them on read!',
    partnerIgnoredCount: 2,
  },
  splitSnap: {
    windowActive: false,
    secondsLeft: 120,
    frontLabel: 'Front cam',
    backLabel: 'Rear cam',
    partnerSnapped: false,
  },
  telepathyGame: {
    prompt: 'First fruit you both think of',
    secondsLeft: 10,
    isRunning: false,
    myEntry: '',
    partnerEntry: 'Mango',
    matchedBadgeUnlocked: false,
  },
  proximityRadar: {
    activeWithin5km: true,
    distanceMeters: 1200,
    stageLabel: '1.2 km',
  },
  scratchOff: {
    isScratched: false,
    scratchPercent: 0,
    secretCaption: 'Meet me at Cubbon at 7',
    foilTheme: 'gold',
  },
  moodWeather: {
    weatherMode: 'sunny_glow',
    autoSyncWithMoods: false,
  },
  carePackage: {
    roughDayActive: false,
    sweetNote: 'I am here. Tea is on me.',
    voiceCount: 3,
    photoCount: 3,
    activeSlideIndex: 0,
  },
  halfHeartPair: {
    motif: 'locket',
    phonesSnappedTogether: false,
  },
  customStickers: [
    {
      id: 'sticker-heart',
      label: 'Heart eyes',
      emojiOrTag: '😍',
      cutoutReady: true,
    },
    {
      id: 'sticker-goof',
      label: 'Goofy',
      emojiOrTag: '🤪',
      cutoutReady: false,
    },
  ],
  dinnerTable: {
    userEatingNow: false,
    partnerEatingNow: true,
    userMealLabel: 'Idli, 8:30 AM IST',
    partnerMealLabel: 'Toast, 3:00 AM GMT',
  },
  setRole: role =>
    set({
      role,
      you: role === 'creator' ? 'Aarav' : 'Diya',
      partner: role === 'creator' ? 'Diya' : 'Aarav',
    }),
  setTogether: together => set({ together }),
  setOwnPortrait: portrait =>
    set(state => {
      const name = coupleName(state.you);
      return { portraits: { ...state.portraits, [name]: portrait } };
    }),
  cycleSky: () =>
    set(state => {
      const name = coupleName(state.partner);
      const current = state.skies[name] ?? 'CLEAR';
      return {
        skies: { ...state.skies, [name]: nextSky(current) },
      };
    }),
  publishMood: partnerMood => set({ partnerMood }),
  setMode: mode => set({ mode }),
  setDraftMood: draftMood =>
    set(state => ({
      draftMood,
      moodWeather: state.moodWeather.autoSyncWithMoods
        ? {
            ...state.moodWeather,
            weatherMode: moodToWeather(draftMood.label),
          }
        : state.moodWeather,
    })),
  setDraftNote: draftNote => set({ draftNote: draftNote.slice(0, 40) }),
  addStroke: stroke => set(state => ({ strokes: [...state.strokes, stroke] })),
  undoStroke: () => set(state => ({ strokes: state.strokes.slice(0, -1) })),
  clearStrokes: () => set({ strokes: [] }),
  setSnap: snap => set({ snap, mode: 'snap' }),
  addReaction: emoji =>
    set(state => ({ reactions: [...state.reactions, emoji] })),
  submitAnswer: answer =>
    set({ yourAnswer: answer.trim(), answerSubmitted: true }),
  addMemory: item => set(state => ({ memories: [item, ...state.memories] })),
  setPartnerDrawing: isPartnerActive =>
    set(state => ({
      coDrawSession: { ...state.coDrawSession, isPartnerActive },
    })),
  setPartnerCursor: partnerCursor =>
    set(state => ({
      coDrawSession: { ...state.coDrawSession, partnerCursor },
    })),
  addPartnerStroke: stroke =>
    set(state => ({
      coDrawSession: {
        ...state.coDrawSession,
        partnerStrokes: [...state.coDrawSession.partnerStrokes, stroke],
      },
    })),
  undoPartnerStroke: () =>
    set(state => ({
      coDrawSession: {
        ...state.coDrawSession,
        partnerStrokes: state.coDrawSession.partnerStrokes.slice(0, -1),
      },
    })),
  clearCoDraw: () =>
    set(state => ({
      coDrawSession: { ...state.coDrawSession, partnerStrokes: [] },
    })),
  setCoDrawMode: mode =>
    set(state => ({
      coDrawSession: { ...state.coDrawSession, mode },
    })),
  addVoiceNote: note =>
    set(state => ({ voiceNotes: [note, ...state.voiceNotes] })),
  attachVoiceNote: (id, attachedToId) =>
    set(state => ({
      voiceNotes: state.voiceNotes.map(note =>
        note.id === id ? { ...note, attachedToId } : note,
      ),
      draftVoiceNoteId: id,
    })),
  setDraftVoiceNote: draftVoiceNoteId => set({ draftVoiceNoteId }),
  sendHaptic: lastSentPattern =>
    set(state => ({
      hapticPulses: { ...state.hapticPulses, lastSentPattern },
    })),
  receiveHaptic: lastReceivedPattern => {
    set(state => ({
      hapticPulses: {
        ...state.hapticPulses,
        lastReceivedPattern,
        incomingPulseActive: true,
        lastReceivedAt: new Date().toISOString(),
      },
    }));
    setTimeout(() => {
      set(state => ({
        hapticPulses: { ...state.hapticPulses, incomingPulseActive: false },
      }));
    }, 1800);
  },
  setTelemetrySharing: syncEnabled =>
    set(state => ({
      partnerTelemetry: { ...state.partnerTelemetry, syncEnabled },
    })),
  setPartnerCharging: isCharging =>
    set(state => ({
      partnerTelemetry: { ...state.partnerTelemetry, isCharging },
    })),
  setSleepStatus: status =>
    set(state => ({
      sleepState: {
        ...state.sleepState,
        status,
        lastSleepAt:
          status === 'sleeping'
            ? new Date().toISOString()
            : state.sleepState.lastSleepAt,
        lastWakeAt:
          status === 'good_morning'
            ? new Date().toISOString()
            : state.sleepState.lastWakeAt,
      },
    })),
  setAutoDetectSleep: autoDetectEnabled =>
    set(state => ({
      sleepState: { ...state.sleepState, autoDetectEnabled },
    })),
  checkInCompanion: who =>
    set(state => {
      const pet = state.companionPet;
      const userCheckedInToday = who === 'you' ? true : pet.userCheckedInToday;
      const partnerCheckedInToday =
        who === 'partner' ? true : pet.partnerCheckedInToday;
      const already =
        who === 'you' ? pet.userCheckedInToday : pet.partnerCheckedInToday;
      if (already) {
        return state;
      }
      const both = userCheckedInToday && partnerCheckedInToday;
      const xp = pet.xp + (who === 'you' ? 20 : 0);
      return {
        companionPet: {
          ...pet,
          userCheckedInToday,
          partnerCheckedInToday,
          xp,
          level: Math.max(pet.level, Math.floor(xp / 25) + 1),
          streakDays:
            both && pet.healthState !== 'wilting'
              ? pet.streakDays + 1
              : pet.streakDays,
          healthState:
            pet.healthState === 'wilting'
              ? 'wilting'
              : both
              ? 'thriving'
              : 'happy',
        },
      };
    }),
  setPetHealth: healthState =>
    set(state => ({
      companionPet: { ...state.companionPet, healthState },
    })),
  addRouletteIdea: title =>
    set(state => ({
      rouletteIdeas: [
        {
          id: `roulette-${Date.now()}`,
          title: title.trim(),
          addedBy: state.you,
        },
        ...state.rouletteIdeas,
      ],
    })),
  askRouletteSpin: () =>
    set(state => {
      if (state.rouletteAskKind !== null) {
        return state;
      }
      return {
        rouletteAskedBy: state.you,
        rouletteAskKind: 'spin',
        rouletteAccepted: false,
      };
    }),
  askRouletteReset: () =>
    set(state => {
      if (state.rouletteAskKind === 'reset') {
        return state;
      }
      return {
        rouletteAskedBy: state.you,
        rouletteAskKind: 'reset',
        rouletteAccepted: false,
      };
    }),
  acceptRouletteSpin: () =>
    set(state => {
      if (state.rouletteAskedBy === null || state.rouletteAccepted) {
        return state;
      }
      return { rouletteAccepted: true };
    }),
  clearRouletteAsk: () =>
    set({
      rouletteAskedBy: null,
      rouletteAskKind: null,
      rouletteAccepted: false,
    }),
  revealRouletteIdea: id =>
    set(state => ({
      revealedRouletteIds: state.revealedRouletteIds.includes(id)
        ? state.revealedRouletteIds
        : [...state.revealedRouletteIds, id],
    })),
  addDateIdea: (title, category) =>
    set(state => ({
      dateJarItems: [
        {
          id: `date-${Date.now()}`,
          title: title.trim(),
          category,
          addedBy: 'You',
          completed: false,
        },
        ...state.dateJarItems,
      ],
    })),
  toggleDateIdea: id =>
    set(state => ({
      dateJarItems: state.dateJarItems.map(item =>
        item.id === id ? { ...item, completed: !item.completed } : item,
      ),
    })),
  answerTrivia: (questionId, optionIndex) =>
    set(state => {
      const questions = state.triviaSession.questions.map(question =>
        question.id === questionId
          ? { ...question, selectedOptionIndex: optionIndex }
          : question,
      );
      return {
        triviaSession: {
          ...state.triviaSession,
          questions,
          compatibilityScore: scoreTrivia(questions),
        },
      };
    }),
  resetTrivia: () =>
    set({
      triviaSession: {
        ...SEED_TRIVIA,
        questions: SEED_TRIVIA.questions.map(question => ({
          ...question,
          selectedOptionIndex: null,
        })),
      },
    }),
  addTimeCapsule: capsule =>
    set(state => ({
      timeCapsules: [
        {
          ...capsule,
          id: `cap-${Date.now()}`,
          isUnlocked: capsule.daysRemaining <= 0,
          authoredByYou: true,
        },
        ...state.timeCapsules,
      ],
    })),
  togglePreview: isPlayingPreview =>
    set(state => ({
      nowPlaying: { ...state.nowPlaying, isPlayingPreview },
    })),
  tickPreview: () =>
    set(state => {
      const next = state.nowPlaying.progressSec + 1;
      if (next >= state.nowPlaying.durationSec) {
        return {
          nowPlaying: {
            ...state.nowPlaying,
            progressSec: state.nowPlaying.durationSec,
            isPlayingPreview: false,
          },
        };
      }
      return {
        nowPlaying: { ...state.nowPlaying, progressSec: next },
      };
    }),
  addToSharedPlaylist: () =>
    set(state => {
      if (state.nowPlaying.addedToSharedPlaylist) {
        return state;
      }
      return {
        nowPlaying: {
          ...state.nowPlaying,
          addedToSharedPlaylist: true,
          sharedPlaylistCount: state.nowPlaying.sharedPlaylistCount + 1,
        },
      };
    }),
  trackFlight: flightNumber =>
    set(state => ({
      flightTracker: {
        ...state.flightTracker,
        flightNumber: flightNumber.trim().toUpperCase(),
        originCode: 'BLR',
        destinationCode: 'DEL',
        status: 'in_air',
        progressPercent: 68,
        landingCountdownLabel: 'Lands in 1h 18m',
        departureTimeLocal: '6:40 PM',
        arrivalTimeLocal: '9:25 PM',
      },
    })),
  setFlightStatus: status =>
    set(state => ({
      flightTracker: {
        ...state.flightTracker,
        status,
        progressPercent:
          status === 'scheduled' ? 0 : status === 'in_air' ? 68 : 100,
        landingCountdownLabel:
          status === 'scheduled'
            ? 'Departs in 2h 10m'
            : status === 'in_air'
            ? 'Lands in 1h 18m'
            : 'Landed',
      },
    })),
  setWatchPlatform: selectedPlatform =>
    set(state => ({
      watchParty: { ...state.watchParty, selectedPlatform },
    })),
  setWatchTitle: titleHint =>
    set(state => ({
      watchParty: { ...state.watchParty, titleHint },
    })),
  setPartnerReady: partnerReady =>
    set(state => ({
      watchParty: { ...state.watchParty, partnerReady },
    })),
  setWatchCountdown: (status, countdownValue) =>
    set(state => ({
      watchParty: { ...state.watchParty, status, countdownValue },
    })),
  addWishlistItem: item =>
    set(state => ({
      wishlistItems: [
        {
          ...item,
          id: `gift-${Date.now()}`,
          addedBy: 'You',
          isClaimed: false,
          spoilerShield: false,
        },
        ...state.wishlistItems,
      ],
    })),
  claimWishlistItem: id =>
    set(state => ({
      wishlistItems: state.wishlistItems.map(item =>
        item.id === id ? { ...item, isClaimed: !item.isClaimed } : item,
      ),
    })),
  setSpoilerShield: enabled =>
    set(state => ({
      wishlistItems: state.wishlistItems.map(item =>
        item.addedBy === 'Diya' ? { ...item, spoilerShield: enabled } : item,
      ),
    })),
  toggleYourFreeHour: hourLabel =>
    set(state => ({
      timezoneOverlap: {
        ...state.timezoneOverlap,
        slots: state.timezoneOverlap.slots.map(slot => {
          if (slot.hourLabel !== hourLabel) {
            return slot;
          }
          const yourFree = !slot.yourFree;
          return {
            ...slot,
            yourFree,
            isOverlap: yourFree && slot.partnerFree,
          };
        }),
      },
    })),
  setWrappedPeriod: period =>
    set({
      relationshipWrapped:
        period === 'year'
          ? {
              periodLabel: '2026 Wrapped',
              topMood: 'Miss u',
              topMoodCount: 42,
              topDoodleColor: 'Coral',
              topDoodleHex: '#FF6B6B',
              longestStreakDays: 18,
              totalDoodles: 86,
              highlightMemoryTitle: 'Cubbon Park doodle',
            }
          : {
              periodLabel: 'December Recap',
              topMood: 'Busy',
              topMoodCount: 9,
              topDoodleColor: 'Lavender',
              topDoodleHex: '#A78BFA',
              longestStreakDays: 6,
              totalDoodles: 14,
              highlightMemoryTitle: 'Sunday voice note',
            },
    }),
  pinThrowback: pinnedThrowbackId => set({ pinnedThrowbackId }),
  setWidgetFrame: activeFrame =>
    set(state => ({
      widgetTheme: { ...state.widgetTheme, activeFrame },
    })),
  setWidgetFont: fontStyle =>
    set(state => ({
      widgetTheme: { ...state.widgetTheme, fontStyle },
    })),
  setKeepsakeFormat: format =>
    set(state => ({
      keepsakeBook: {
        ...state.keepsakeBook,
        format,
        totalPages:
          format === 'Hardcover 8x8'
            ? state.keepsakeBook.selectedCount * 2
            : state.keepsakeBook.selectedCount,
        orderSubmitted: false,
      },
    })),
  setKeepsakeCount: selectedCount =>
    set(state => ({
      keepsakeBook: {
        ...state.keepsakeBook,
        selectedCount,
        totalPages:
          state.keepsakeBook.format === 'Hardcover 8x8'
            ? selectedCount * 2
            : selectedCount,
        orderSubmitted: false,
      },
    })),
  reserveKeepsake: () =>
    set(state => ({
      keepsakeBook: { ...state.keepsakeBook, orderSubmitted: true },
    })),
  setLockWidget: lockScreenWidget =>
    set(state => ({
      dashboardStack: { ...state.dashboardStack, lockScreenWidget },
    })),
  setHomePrimaryWidget: homePrimaryWidget =>
    set(state => ({
      dashboardStack: { ...state.dashboardStack, homePrimaryWidget },
    })),
  setHomeSecondaryWidget: homeSecondaryWidget =>
    set(state => ({
      dashboardStack: { ...state.dashboardStack, homeSecondaryWidget },
    })),
  setRedHandedOptIn: optIn =>
    set(state => ({
      redHandedBadge: { ...state.redHandedBadge, optIn },
    })),
  setRedHandedCategory: category =>
    set(state => ({
      redHandedBadge: {
        ...state.redHandedBadge,
        category,
        activeBadge: RED_HANDED_BADGES[category],
      },
    })),
  setTransmitting: (isTransmitting, clipSec) =>
    set(state => ({
      walkieTalkie: {
        ...state.walkieTalkie,
        isTransmitting,
        lastClipDurationSec: isTransmitting
          ? state.walkieTalkie.lastClipDurationSec
          : clipSec ?? state.walkieTalkie.lastClipDurationSec,
      },
    })),
  setIncomingWalkie: incomingActive =>
    set(state => ({
      walkieTalkie: { ...state.walkieTalkie, incomingActive },
    })),
  setSilentWalkie: silentModeBanner =>
    set(state => ({
      walkieTalkie: { ...state.walkieTalkie, silentModeBanner },
    })),
  setSuitcasePacked: suitcasePacked =>
    set(state => ({
      petSuitcase: {
        ...state.petSuitcase,
        suitcasePacked,
        partnerIgnoredCount: suitcasePacked
          ? Math.max(state.petSuitcase.partnerIgnoredCount, 2)
          : state.petSuitcase.partnerIgnoredCount,
        reason: suitcasePacked
          ? `${state.partner} packed a tiny suitcase because you left them on read!`
          : `${state.partner} is back on the widget.`,
      },
    })),
  bringPetHome: () =>
    set(state => ({
      petSuitcase: {
        suitcasePacked: false,
        partnerIgnoredCount: 0,
        reason: `${state.partner} unpacked and came back.`,
      },
    })),
  startSplitSnap: () =>
    set(state => ({
      splitSnap: {
        ...state.splitSnap,
        windowActive: true,
        secondsLeft: 120,
        partnerSnapped: false,
      },
    })),
  tickSplitSnap: () =>
    set(state => {
      if (!state.splitSnap.windowActive) {
        return state;
      }
      const secondsLeft = Math.max(0, state.splitSnap.secondsLeft - 1);
      return {
        splitSnap: {
          ...state.splitSnap,
          secondsLeft,
          windowActive: secondsLeft > 0,
        },
      };
    }),
  captureSplitSide: side =>
    set(state => ({
      splitSnap: {
        ...state.splitSnap,
        frontLabel:
          side === 'front' ? 'Front selfie' : state.splitSnap.frontLabel,
        backLabel: side === 'back' ? 'Rear room' : state.splitSnap.backLabel,
      },
    })),
  setPartnerSnapped: partnerSnapped =>
    set(state => ({
      splitSnap: { ...state.splitSnap, partnerSnapped },
    })),
  setTelepathyEntry: myEntry =>
    set(state => {
      const done =
        !state.telepathyGame.isRunning && state.telepathyGame.secondsLeft === 0;
      const mine = myEntry.trim().toLowerCase();
      const theirs = state.telepathyGame.partnerEntry.trim().toLowerCase();
      return {
        telepathyGame: {
          ...state.telepathyGame,
          myEntry,
          matchedBadgeUnlocked: done && mine.length > 0 && mine === theirs,
        },
      };
    }),
  startTelepathy: () =>
    set(state => ({
      telepathyGame: {
        ...state.telepathyGame,
        secondsLeft: 10,
        isRunning: true,
        myEntry: '',
        matchedBadgeUnlocked: false,
      },
    })),
  tickTelepathy: () =>
    set(state => {
      if (!state.telepathyGame.isRunning) {
        return state;
      }
      const secondsLeft = state.telepathyGame.secondsLeft - 1;
      if (secondsLeft > 0) {
        return {
          telepathyGame: { ...state.telepathyGame, secondsLeft },
        };
      }
      const mine = state.telepathyGame.myEntry.trim().toLowerCase();
      const theirs = state.telepathyGame.partnerEntry.trim().toLowerCase();
      return {
        telepathyGame: {
          ...state.telepathyGame,
          secondsLeft: 0,
          isRunning: false,
          matchedBadgeUnlocked: mine.length > 0 && mine === theirs,
        },
      };
    }),
  setRadarStage: stageLabel => {
    const meters = {
      '1.2 km': 1200,
      '400 m': 400,
      '50 m': 50,
      'Look behind you!': 5,
    } as const;
    set({
      proximityRadar: {
        activeWithin5km: true,
        stageLabel,
        distanceMeters: meters[stageLabel],
      },
    });
  },
  scratchMore: () =>
    set(state => {
      const scratchPercent = Math.min(
        100,
        state.scratchOff.scratchPercent + 20,
      );
      return {
        scratchOff: {
          ...state.scratchOff,
          scratchPercent,
          isScratched: scratchPercent >= 100,
        },
      };
    }),
  setFoilTheme: foilTheme =>
    set(state => ({
      scratchOff: { ...state.scratchOff, foilTheme },
    })),
  resetScratch: () =>
    set(state => ({
      scratchOff: {
        ...state.scratchOff,
        scratchPercent: 0,
        isScratched: false,
      },
    })),
  setWeatherMode: weatherMode =>
    set(state => ({
      moodWeather: { ...state.moodWeather, weatherMode },
    })),
  setAutoMoodWeather: autoSyncWithMoods =>
    set(state => ({
      moodWeather: {
        autoSyncWithMoods,
        weatherMode: autoSyncWithMoods
          ? moodToWeather(state.draftMood.label)
          : state.moodWeather.weatherMode,
      },
    })),
  setRoughDay: roughDayActive =>
    set(state => ({
      carePackage: { ...state.carePackage, roughDayActive },
    })),
  setSweetNote: sweetNote =>
    set(state => ({
      carePackage: {
        ...state.carePackage,
        sweetNote: sweetNote.slice(0, 160),
      },
    })),
  setCareSlide: activeSlideIndex =>
    set(state => ({
      carePackage: {
        ...state.carePackage,
        activeSlideIndex: Math.min(5, Math.max(0, activeSlideIndex)),
      },
    })),
  setHalfMotif: motif =>
    set(state => ({
      halfHeartPair: { ...state.halfHeartPair, motif },
    })),
  snapPhones: phonesSnappedTogether =>
    set(state => ({
      halfHeartPair: { ...state.halfHeartPair, phonesSnappedTogether },
    })),
  addCutoutSticker: () =>
    set(state => ({
      customStickers: [
        ...state.customStickers,
        {
          id: `sticker-${Date.now()}`,
          label: 'Goofy selfie',
          emojiOrTag: '😜',
          cutoutReady: true,
        },
      ],
    })),
  setUserEating: userEatingNow =>
    set(state => ({
      dinnerTable: { ...state.dinnerTable, userEatingNow },
    })),
  setPartnerEating: partnerEatingNow =>
    set(state => ({
      dinnerTable: { ...state.dinnerTable, partnerEatingNow },
    })),
  linkAccounts: () => set({ linked: true }),
  unlink: () => set({ linked: false }),
  setMeetup: (meetupTitle, meetupAt) => set({ meetupTitle, meetupAt }),
  addMilestone: label =>
    set(state => ({
      milestones: [
        ...state.milestones,
        {
          id: `mile-${Date.now()}`,
          label: label.trim(),
          days: state.togetherDays,
        },
      ],
    })),
}));
