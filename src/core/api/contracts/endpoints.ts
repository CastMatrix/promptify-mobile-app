/**
 * Luvdale Backend API 1.0.0.
 * Source: http://localhost:3000/api-docs
 *
 * Paths that are not in that specification stay `confirmed: false`.
 * Callers must refuse those requests.
 */
export interface EndpointContract {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string;
  confirmed: boolean;
}

export const apiContract = {
  auth: {
    register: {
      method: 'POST',
      path: '/api/v1/auth/register',
      confirmed: true,
    },
    login: { method: 'POST', path: '/api/v1/auth/login', confirmed: true },
    refresh: { method: 'POST', path: '/api/v1/auth/refresh', confirmed: true },
    logout: { method: 'POST', path: '/api/v1/auth/logout', confirmed: true },
    logoutAll: {
      method: 'POST',
      path: '/api/v1/auth/logout-all',
      confirmed: true,
    },
    session: { method: 'GET', path: '/api/v1/auth/me', confirmed: true },
    google: { method: 'GET', path: '/api/v1/auth/google', confirmed: true },
    googleCallback: {
      method: 'GET',
      path: '/api/v1/auth/google/callback',
      confirmed: true,
    },
  },
  users: {
    list: { method: 'GET', path: '/api/v1/users', confirmed: true },
    get: { method: 'GET', path: '/api/v1/users/{id}', confirmed: true },
    update: { method: 'PATCH', path: '/api/v1/users/{id}', confirmed: true },
    remove: { method: 'DELETE', path: '/api/v1/users/{id}', confirmed: true },
    assignRole: {
      method: 'POST',
      path: '/api/v1/users/{id}/roles',
      confirmed: true,
    },
    removeRole: {
      method: 'DELETE',
      path: '/api/v1/users/{id}/roles/{roleId}',
      confirmed: true,
    },
  },
  roles: {
    list: { method: 'GET', path: '/api/v1/roles', confirmed: true },
  },
  permissions: {
    list: { method: 'GET', path: '/api/v1/permissions', confirmed: true },
  },
  spotify: {
    connect: {
      method: 'POST',
      path: '/api/v1/spotify/connect',
      confirmed: true,
    },
    connection: {
      method: 'GET',
      path: '/api/v1/spotify/connection',
      confirmed: true,
    },
    disconnect: {
      method: 'DELETE',
      path: '/api/v1/spotify/connection',
      confirmed: true,
    },
    search: {
      method: 'GET',
      path: '/api/v1/spotify/search',
      confirmed: true,
    },
    play: {
      method: 'PUT',
      path: '/api/v1/spotify/me/player/play',
      confirmed: true,
    },
    pause: {
      method: 'PUT',
      path: '/api/v1/spotify/me/player/pause',
      confirmed: true,
    },
    currentlyPlaying: {
      method: 'GET',
      path: '/api/v1/spotify/me/player/currently-playing',
      confirmed: true,
    },
    devices: {
      method: 'GET',
      path: '/api/v1/spotify/me/player/devices',
      confirmed: true,
    },
    library: {
      method: 'PUT',
      path: '/api/v1/spotify/me/library',
      confirmed: true,
    },
  },
  appConfig: {
    get: { method: 'GET', path: '/api/v1/app-config', confirmed: true },
  },
  couples: {
    create: { method: 'POST', path: '/api/v1/couples', confirmed: true },
    join: { method: 'POST', path: '/api/v1/couples/join', confirmed: true },
    current: {
      method: 'GET',
      path: '/api/v1/couples/current',
      confirmed: true,
    },
    unlink: {
      method: 'DELETE',
      path: '/api/v1/couples/current',
      confirmed: true,
    },
    locationView: {
      method: 'GET',
      path: '/api/v1/couples/current/location',
      confirmed: true,
    },
    locationUpdate: {
      method: 'PUT',
      path: '/api/v1/couples/current/location',
      confirmed: true,
    },
    locationStop: {
      method: 'DELETE',
      path: '/api/v1/couples/current/location',
      confirmed: true,
    },
    partnerWeather: {
      method: 'GET',
      path: '/api/v1/couples/current/partner-weather',
      confirmed: true,
    },
    myWeather: {
      method: 'GET',
      path: '/api/v1/couples/current/my-weather',
      confirmed: true,
    },
    batteryView: {
      method: 'GET',
      path: '/api/v1/couples/current/battery',
      confirmed: true,
    },
    batteryUpdate: {
      method: 'PUT',
      path: '/api/v1/couples/current/battery',
      confirmed: true,
    },
    decideView: {
      method: 'GET',
      path: '/api/v1/couples/current/decide',
      confirmed: true,
    },
    decideAddIdea: {
      method: 'POST',
      path: '/api/v1/couples/current/decide/ideas',
      confirmed: true,
    },
    decideDeleteIdea: {
      method: 'DELETE',
      path: '/api/v1/couples/current/decide/ideas/{ideaId}',
      confirmed: true,
    },
    decideAsk: {
      method: 'POST',
      path: '/api/v1/couples/current/decide/ask',
      confirmed: true,
    },
    decideAccept: {
      method: 'POST',
      path: '/api/v1/couples/current/decide/accept',
      confirmed: true,
    },
    decideSpin: {
      method: 'POST',
      path: '/api/v1/couples/current/decide/spin',
      confirmed: true,
    },
    decideReset: {
      method: 'POST',
      path: '/api/v1/couples/current/decide/reset',
      confirmed: true,
    },
    capsuleList: {
      method: 'GET',
      path: '/api/v1/couples/current/capsules',
      confirmed: true,
    },
    capsuleCreate: {
      method: 'POST',
      path: '/api/v1/couples/current/capsules',
      confirmed: true,
    },
    capsuleOpen: {
      method: 'POST',
      path: '/api/v1/couples/current/capsules/{capsuleId}/open',
      confirmed: true,
    },
    capsuleDelete: {
      method: 'DELETE',
      path: '/api/v1/couples/current/capsules/{capsuleId}',
      confirmed: true,
    },
    momentsList: {
      method: 'GET',
      path: '/api/v1/couples/current/moments',
      confirmed: true,
    },
    momentCreate: {
      method: 'POST',
      path: '/api/v1/couples/current/moments',
      confirmed: true,
    },
    momentDelete: {
      method: 'DELETE',
      path: '/api/v1/couples/current/moments/{momentId}',
      confirmed: true,
    },
    momentRespond: {
      method: 'PUT',
      path: '/api/v1/couples/current/moments/{momentId}/response',
      confirmed: true,
    },
    occasionCreate: {
      method: 'POST',
      path: '/api/v1/couples/current/moments/occasions',
      confirmed: true,
    },
    occasionDelete: {
      method: 'DELETE',
      path: '/api/v1/couples/current/moments/occasions/{occasionId}',
      confirmed: true,
    },
    watchPartyView: {
      method: 'GET',
      path: '/api/v1/couples/current/watch-party',
      confirmed: true,
    },
    watchShowSet: {
      method: 'PUT',
      path: '/api/v1/couples/current/watch-party/show',
      confirmed: true,
    },
    watchReadySet: {
      method: 'POST',
      path: '/api/v1/couples/current/watch-party/ready',
      confirmed: true,
    },
    watchStart: {
      method: 'POST',
      path: '/api/v1/couples/current/watch-party/start',
      confirmed: true,
    },
    watchReset: {
      method: 'POST',
      path: '/api/v1/couples/current/watch-party/reset',
      confirmed: true,
    },
    triviaView: {
      method: 'GET',
      path: '/api/v1/couples/current/trivia',
      confirmed: true,
    },
    triviaStart: {
      method: 'POST',
      path: '/api/v1/couples/current/trivia/start',
      confirmed: true,
    },
    triviaAnswer: {
      method: 'POST',
      path: '/api/v1/couples/current/trivia/answer',
      confirmed: true,
    },
    triviaNext: {
      method: 'POST',
      path: '/api/v1/couples/current/trivia/next',
      confirmed: true,
    },
    triviaReset: {
      method: 'POST',
      path: '/api/v1/couples/current/trivia/reset',
      confirmed: true,
    },
    triviaQuestion: {
      method: 'POST',
      path: '/api/v1/couples/current/trivia/questions',
      confirmed: true,
    },
    telepathyView: {
      method: 'GET',
      path: '/api/v1/couples/current/telepathy',
      confirmed: true,
    },
    telepathyStart: {
      method: 'POST',
      path: '/api/v1/couples/current/telepathy/start',
      confirmed: true,
    },
    telepathySubmit: {
      method: 'POST',
      path: '/api/v1/couples/current/telepathy/submit',
      confirmed: true,
    },
    telepathyNext: {
      method: 'POST',
      path: '/api/v1/couples/current/telepathy/next',
      confirmed: true,
    },
    telepathyReset: {
      method: 'POST',
      path: '/api/v1/couples/current/telepathy/reset',
      confirmed: true,
    },
    scratchView: {
      method: 'GET',
      path: '/api/v1/couples/current/scratch',
      confirmed: true,
    },
    scratchDeal: {
      method: 'POST',
      path: '/api/v1/couples/current/scratch/deal',
      confirmed: true,
    },
    scratchProgress: {
      method: 'POST',
      path: '/api/v1/couples/current/scratch/progress',
      confirmed: true,
    },
    scratchReveal: {
      method: 'POST',
      path: '/api/v1/couples/current/scratch/reveal',
      confirmed: true,
    },
    scratchFoil: {
      method: 'POST',
      path: '/api/v1/couples/current/scratch/foil',
      confirmed: true,
    },
    scratchReset: {
      method: 'POST',
      path: '/api/v1/couples/current/scratch/reset',
      confirmed: true,
    },
    splitSnapView: {
      method: 'GET',
      path: '/api/v1/couples/current/split-snap',
      confirmed: true,
    },
    splitSnapStart: {
      method: 'POST',
      path: '/api/v1/couples/current/split-snap/start',
      confirmed: true,
    },
    splitSnapSubmit: {
      method: 'POST',
      path: '/api/v1/couples/current/split-snap/submit',
      confirmed: true,
    },
    splitSnapReset: {
      method: 'POST',
      path: '/api/v1/couples/current/split-snap/reset',
      confirmed: true,
    },
    splitSnapTimeline: {
      method: 'GET',
      path: '/api/v1/couples/current/split-snap/timeline',
      confirmed: true,
    },
    splitSnapVault: {
      method: 'GET',
      path: '/api/v1/couples/current/split-snap/vault',
      confirmed: true,
    },
    splitSnapVaultSave: {
      method: 'POST',
      path: '/api/v1/couples/current/split-snap/memories/:memoryId/vault',
      confirmed: true,
    },
    coDrawView: {
      method: 'GET',
      path: '/api/v1/couples/current/codraw',
      confirmed: true,
    },
    coDrawStroke: {
      method: 'POST',
      path: '/api/v1/couples/current/codraw/stroke',
      confirmed: true,
    },
    coDrawUndo: {
      method: 'POST',
      path: '/api/v1/couples/current/codraw/undo',
      confirmed: true,
    },
    coDrawClear: {
      method: 'POST',
      path: '/api/v1/couples/current/codraw/clear',
      confirmed: true,
    },
    wishlistView: {
      method: 'GET',
      path: '/api/v1/couples/current/wishlist',
      confirmed: true,
    },
    wishRandom: {
      method: 'GET',
      path: '/api/v1/couples/current/wishlist/random',
      confirmed: true,
    },
    wishCreate: {
      method: 'POST',
      path: '/api/v1/couples/current/wishlist/wishes',
      confirmed: true,
    },
    wishDetail: {
      method: 'GET',
      path: '/api/v1/couples/current/wishlist/wishes/{wishId}',
      confirmed: true,
    },
    wishUpdate: {
      method: 'PATCH',
      path: '/api/v1/couples/current/wishlist/wishes/{wishId}',
      confirmed: true,
    },
    wishDelete: {
      method: 'DELETE',
      path: '/api/v1/couples/current/wishlist/wishes/{wishId}',
      confirmed: true,
    },
    wishStatus: {
      method: 'PATCH',
      path: '/api/v1/couples/current/wishlist/wishes/{wishId}/status',
      confirmed: true,
    },
    wishReact: {
      method: 'POST',
      path: '/api/v1/couples/current/wishlist/wishes/{wishId}/reactions',
      confirmed: true,
    },
    wishUnreact: {
      method: 'DELETE',
      path: '/api/v1/couples/current/wishlist/wishes/{wishId}/reactions',
      confirmed: true,
    },
    wishComment: {
      method: 'POST',
      path: '/api/v1/couples/current/wishlist/wishes/{wishId}/comments',
      confirmed: true,
    },
    wishCommentDelete: {
      method: 'DELETE',
      path: '/api/v1/couples/current/wishlist/wishes/{wishId}/comments/{commentId}',
      confirmed: true,
    },
    wishMatchConfirm: {
      method: 'POST',
      path: '/api/v1/couples/current/wishlist/matches/{matchId}/confirm',
      confirmed: true,
    },
    wishMatchDismiss: {
      method: 'POST',
      path: '/api/v1/couples/current/wishlist/matches/{matchId}/dismiss',
      confirmed: true,
    },
    wishSurprise: {
      method: 'POST',
      path: '/api/v1/couples/current/wishlist/wishes/{wishId}/surprise',
      confirmed: true,
    },
    wishComplete: {
      method: 'POST',
      path: '/api/v1/couples/current/wishlist/wishes/{wishId}/complete',
      confirmed: true,
    },
    wishPlan: {
      method: 'POST',
      path: '/api/v1/couples/current/wishlist/wishes/{wishId}/plan',
      confirmed: true,
    },
    memoryMapView: {
      method: 'GET',
      path: '/api/v1/couples/current/memory-map',
      confirmed: true,
    },
    memoryMapRelive: {
      method: 'GET',
      path: '/api/v1/couples/current/memory-map/relive',
      confirmed: true,
    },
    memoryMapSearch: {
      method: 'GET',
      path: '/api/v1/couples/current/memory-map/places/search',
      confirmed: true,
    },
    memoryMapReverse: {
      method: 'GET',
      path: '/api/v1/couples/current/memory-map/places/reverse',
      confirmed: true,
    },
    memoryMapPrefs: {
      method: 'PATCH',
      path: '/api/v1/couples/current/memory-map/prefs',
      confirmed: true,
    },
    memoryMapCreate: {
      method: 'POST',
      path: '/api/v1/couples/current/memory-map/memories',
      confirmed: true,
    },
    memoryMapDetail: {
      method: 'GET',
      path: '/api/v1/couples/current/memory-map/memories/{memoryId}',
      confirmed: true,
    },
    memoryMapUpdate: {
      method: 'PATCH',
      path: '/api/v1/couples/current/memory-map/memories/{memoryId}',
      confirmed: true,
    },
    memoryMapDelete: {
      method: 'DELETE',
      path: '/api/v1/couples/current/memory-map/memories/{memoryId}',
      confirmed: true,
    },
    memoryMapMedia: {
      method: 'POST',
      path: '/api/v1/couples/current/memory-map/memories/{memoryId}/media',
      confirmed: true,
    },
    memoryMapJourneyCreate: {
      method: 'POST',
      path: '/api/v1/couples/current/memory-map/journeys',
      confirmed: true,
    },
    memoryMapJourneyUpdate: {
      method: 'PATCH',
      path: '/api/v1/couples/current/memory-map/journeys/{journeyId}',
      confirmed: true,
    },
    memoryMapJourneyDelete: {
      method: 'DELETE',
      path: '/api/v1/couples/current/memory-map/journeys/{journeyId}',
      confirmed: true,
    },
    mood: {
      method: 'PUT',
      path: '/api/v1/couples/current/mood',
      confirmed: true,
    },
    memoriesCreate: {
      method: 'POST',
      path: '/api/v1/couples/current/memories',
      confirmed: true,
    },
    memoriesList: {
      method: 'GET',
      path: '/api/v1/couples/current/memories',
      confirmed: true,
    },
    snapUpload: {
      method: 'POST',
      path: '/api/v1/couples/current/media/upload-ticket',
      confirmed: true,
    },
    memoryReaction: {
      method: 'POST',
      path: '/api/v1/couples/current/memories/{memoryId}/reaction',
      confirmed: true,
    },
    question: {
      method: 'GET',
      path: '/api/v1/couples/current/question',
      confirmed: true,
    },
    questionAnswer: {
      method: 'POST',
      path: '/api/v1/couples/current/question/answers',
      confirmed: true,
    },
    chatSummary: {
      method: 'GET',
      path: '/api/v1/couples/current/chat',
      confirmed: true,
    },
    chatMessages: {
      method: 'GET',
      path: '/api/v1/couples/current/chat/messages',
      confirmed: true,
    },
    chatSend: {
      method: 'POST',
      path: '/api/v1/couples/current/chat/messages',
      confirmed: true,
    },
    chatRead: {
      method: 'POST',
      path: '/api/v1/couples/current/chat/read',
      confirmed: true,
    },
    chatMessage: {
      method: 'PATCH',
      path: '/api/v1/couples/current/chat/messages/{messageId}',
      confirmed: true,
    },
    chatRemove: {
      method: 'DELETE',
      path: '/api/v1/couples/current/chat/messages/{messageId}',
      confirmed: true,
    },
  },
  devices: {
    registerPushToken: {
      method: 'PUT',
      path: '/api/v1/devices/push-token',
      confirmed: true,
    },
    unregisterPushToken: {
      method: 'DELETE',
      path: '/api/v1/devices/push-token',
      confirmed: true,
    },
  },
  vinyl: {
    uploads: { method: 'POST', path: '/api/v1/vinyl/uploads', confirmed: true },
    records: { method: 'GET', path: '/api/v1/vinyl/records', confirmed: true },
    createRecord: {
      method: 'POST',
      path: '/api/v1/vinyl/records',
      confirmed: true,
    },
    record: {
      method: 'GET',
      path: '/api/v1/vinyl/records/{recordId}',
      confirmed: true,
    },
    updateRecord: {
      method: 'PATCH',
      path: '/api/v1/vinyl/records/{recordId}',
      confirmed: true,
    },
    deleteRecord: {
      method: 'DELETE',
      path: '/api/v1/vinyl/records/{recordId}',
      confirmed: true,
    },
    addTrack: {
      method: 'POST',
      path: '/api/v1/vinyl/records/{recordId}/tracks',
      confirmed: true,
    },
    removeTrack: {
      method: 'DELETE',
      path: '/api/v1/vinyl/records/{recordId}/tracks/{trackId}',
      confirmed: true,
    },
    send: {
      method: 'POST',
      path: '/api/v1/vinyl/records/{recordId}/send',
      confirmed: true,
    },
    complete: {
      method: 'POST',
      path: '/api/v1/vinyl/records/{recordId}/complete',
      confirmed: true,
    },
    session: { method: 'GET', path: '/api/v1/vinyl/session', confirmed: true },
  },
} as const satisfies Record<string, Record<string, EndpointContract>>;

export function assertConfirmedEndpoint(
  endpoint: EndpointContract,
  name: string,
): string {
  if (!endpoint.confirmed || endpoint.path.trim().length === 0) {
    throw new Error(`UNCONFIRMED_ENDPOINT:${name}`);
  }
  return endpoint.path;
}

export function fillPath(path: string, params: Record<string, string>): string {
  return path.replace(/\{([^}]+)\}/g, (_match, key: string) => {
    const value = params[key];
    if (!value) {
      throw new Error(`MISSING_PATH_PARAM:${key}`);
    }
    return encodeURIComponent(value);
  });
}
