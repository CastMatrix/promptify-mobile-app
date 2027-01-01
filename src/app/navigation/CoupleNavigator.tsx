import { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useTheme } from '../../design-system/themes/ThemeContext';
import { CoDrawCanvasModal } from '../../features/couple/components/CoDrawCanvasModal';
import { ThemeCustomizerSheet } from '../../features/couple/components/ThemeCustomizerSheet';
import { WatchPartyScreen } from '../../features/couple/screens/WatchPartyScreen';
import { WalkieTalkieScreen } from '../../features/couple/screens/WalkieTalkieScreen';
import { WrappedRecapModal } from '../../features/couple/components/WrappedRecapModal';
import { DecisionRouletteScreen } from '../../features/couple/screens/DecisionRouletteScreen';
import { KeepsakeBookScreen } from '../../features/couple/screens/KeepsakeBookScreen';
import { MemoryMapScreen } from '../../features/couple/screens/MemoryMapScreen';
import { MemoryMapAddScreen } from '../../features/couple/screens/MemoryMapAddScreen';
import { MemoryMapDetailScreen } from '../../features/couple/screens/MemoryMapDetailScreen';
import { MemoryMapJourneyScreen } from '../../features/couple/screens/MemoryMapJourneyScreen';
import { SpecialMomentScreen } from '../../features/couple/screens/SpecialMomentScreen';
import { SpecialMomentCreateScreen } from '../../features/couple/screens/SpecialMomentCreateScreen';
import { SpecialMomentDetailScreen } from '../../features/couple/screens/SpecialMomentDetailScreen';
import type { MomentCategory } from '../../features/couple/model/moment';
import { MultiWidgetStackScreen } from '../../features/couple/screens/MultiWidgetStackScreen';
import { OnboardingInviteScreen } from '../../features/couple/screens/OnboardingInviteScreen';
import { TimeCapsuleScreen } from '../../features/couple/screens/TimeCapsuleScreen';
import { WishlistScreen } from '../../features/couple/screens/WishlistScreen';
import { WishDetailScreen } from '../../features/couple/screens/WishDetailScreen';
import { TriviaHomeScreen } from '../../features/couple/screens/TriviaHomeScreen';
import { TriviaModesScreen } from '../../features/couple/screens/TriviaModesScreen';
import { TriviaCreateScreen } from '../../features/couple/screens/TriviaCreateScreen';
import { TriviaQuestionsScreen } from '../../features/couple/screens/TriviaQuestionsScreen';
import { TriviaQuizScreen } from '../../features/couple/screens/TriviaQuizScreen';
import { TelepathyScreen } from '../../features/couple/screens/TelepathyScreen';
import { ScratchOffScreen } from '../../features/couple/screens/ScratchOffScreen';
import { SplitSnapScreen } from '../../features/couple/screens/SplitSnapScreen';
import { SplitSnapCameraScreen } from '../../features/couple/screens/SplitSnapCameraScreen';
import { SplitSnapTimelineScreen } from '../../features/couple/screens/SplitSnapTimelineScreen';
import { FeatureScreen } from '../../features/couple/screens/FeatureScreen';
import { QuestionsScreen } from '../../features/couple/screens/QuestionsScreen';
import { DrawScreen } from '../../features/couple/screens/DrawScreen';
import { SnapScreen } from '../../features/couple/screens/SnapScreen';
import { SnapCameraScreen } from '../../features/couple/screens/SnapCameraScreen';
import { SetMoodScreen } from '../../features/couple/screens/SetMoodScreen';
import { MixtapeScreen } from '../../features/couple/screens/MixtapeScreen';
import { useCoupleStore } from '../../features/couple/store/useCoupleStore';
import { useFeature } from '../../core/features/featureFlags';
import { useRealtimeConnection } from '../../core/realtime/useRealtimeConnection';
import {
  usePartnerHome,
  useRecordInboxUpdates,
} from '../../features/vinyl/hooks/useVinylRecords';
import { RecordComposerScreen } from '../../features/vinyl/screens/RecordComposerScreen';
import { RecordPlayerScreen } from '../../features/vinyl/screens/RecordPlayerScreen';
import { useLocationSharing } from '../../features/location/hooks/useLocationSharing';
import { useBatteryReporting } from '../../features/location/hooks/useBatterySharing';
import { useHapticPulse } from '../../features/couple/hooks/useHapticPulse';
import { useHomeUnlinkWatch } from '../../features/couple/hooks/useHomeUnlinkWatch';
import {
  useMemoryUpdates,
  useMoodUpdates,
} from '../../features/couple/hooks/useCoupleRealtime';
import { useChatSummarySync } from '../../features/chat/hooks/useChat';
import { MainNavigator } from './MainNavigator';

export type CoupleStackParamList = {
  OnboardingInvite: undefined;
  MainTabs: undefined;
  CoDraw: undefined;
  DecisionRoulette: undefined;
  TriviaHome: undefined;
  TriviaModes: undefined;
  TriviaQuestions: undefined;
  TriviaCreate: undefined;
  TriviaQuiz: undefined;
  Telepathy: undefined;
  ScratchOff: undefined;
  SplitSnap: undefined;
  SplitSnapCamera: undefined;
  SplitSnapTimeline: undefined;
  SplitSnapVault: undefined;
  TimeCapsule: undefined;
  WatchParty: undefined;
  WalkieTalkie: undefined;
  Wishlist: undefined;
  WishDetail: { wishId: string };
  MemoryMap: undefined;
  MemoryMapAdd: undefined;
  MemoryMapDetail: { memoryId: string };
  MemoryMapJourney: undefined;
  WrappedRecap: undefined;
  KeepsakeBook: undefined;
  SpecialMoment: undefined;
  SpecialMomentCreate: { category?: MomentCategory } | undefined;
  SpecialMomentDetail: { momentId: string };
  WidgetStack: undefined;
  ThemeStudio: undefined;
  Questions: undefined;
  Draw: undefined;
  Snap: { memoryId?: string } | undefined;
  SnapCamera: undefined;
  SetMood: undefined;
  Mixtape: undefined;
  Chat: undefined;
  Feature: { feature: FeatureId };
  RecordComposer: { recordId?: string };
  RecordPlayer: { recordId: string };
};

export type FeatureId = 'flight' | 'throwback' | 'now-playing' | 'haptics';

const Stack = createNativeStackNavigator<CoupleStackParamList>();

export function CoupleNavigator() {
  const theme = useTheme();
  const linked = useCoupleStore(state => state.linked);
  const linkAccounts = useCoupleStore(state => state.linkAccounts);
  const unlink = useCoupleStore(state => state.unlink);
  const vinylRecords = useFeature('vinylRecords');
  useRealtimeConnection();
  useRecordInboxUpdates();
  useMoodUpdates();
  useMemoryUpdates();
  useLocationSharing();
  useBatteryReporting();
  useHapticPulse();
  useHomeUnlinkWatch();
  useChatSummarySync();

  // Entry into the shared home follows the real backend home: linked opens the app,
  // and having no home (or being unlinked) returns to the invite screen.
  const { home } = usePartnerHome();
  const homeStatus = home.data?.status ?? null;
  useEffect(() => {
    if (homeStatus === 'linked') {
      linkAccounts();
    } else if (home.data === null || homeStatus === 'unlinked') {
      unlink();
    }
  }, [home.data, homeStatus, linkAccounts, unlink]);

  return (
    <>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        {linked ? (
          <>
            <Stack.Screen name="MainTabs" component={MainNavigator} />
            <Stack.Screen
              name="DecisionRoulette"
              component={DecisionRouletteScreen}
            />
            <Stack.Screen name="TriviaHome" component={TriviaHomeScreen} />
            <Stack.Screen name="TriviaModes" component={TriviaModesScreen} />
            <Stack.Screen
              name="TriviaQuestions"
              component={TriviaQuestionsScreen}
            />
            <Stack.Screen name="TriviaCreate" component={TriviaCreateScreen} />
            <Stack.Screen name="TriviaQuiz" component={TriviaQuizScreen} />
            <Stack.Screen name="Telepathy" component={TelepathyScreen} />
            <Stack.Screen name="ScratchOff" component={ScratchOffScreen} />
            <Stack.Screen name="SplitSnap" component={SplitSnapScreen} />
            <Stack.Screen
              name="SplitSnapCamera"
              component={SplitSnapCameraScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen
              name="SplitSnapTimeline"
              component={SplitSnapTimelineScreen}
            />
            <Stack.Screen
              name="SplitSnapVault"
              component={SplitSnapTimelineScreen}
            />
            <Stack.Screen name="TimeCapsule" component={TimeCapsuleScreen} />
            <Stack.Screen name="Wishlist" component={WishlistScreen} />
            <Stack.Screen name="WishDetail" component={WishDetailScreen} />
            <Stack.Screen name="MemoryMap" component={MemoryMapScreen} />
            <Stack.Screen name="MemoryMapAdd" component={MemoryMapAddScreen} />
            <Stack.Screen
              name="MemoryMapDetail"
              component={MemoryMapDetailScreen}
            />
            <Stack.Screen
              name="MemoryMapJourney"
              component={MemoryMapJourneyScreen}
            />
            <Stack.Screen name="KeepsakeBook" component={KeepsakeBookScreen} />
            <Stack.Screen
              name="SpecialMoment"
              component={SpecialMomentScreen}
            />
            <Stack.Screen
              name="SpecialMomentCreate"
              component={SpecialMomentCreateScreen}
              options={{
                animation: 'slide_from_bottom',
                gestureEnabled: false,
              }}
            />
            <Stack.Screen
              name="SpecialMomentDetail"
              component={SpecialMomentDetailScreen}
              options={{ animation: 'fade' }}
            />
            <Stack.Screen
              name="WidgetStack"
              component={MultiWidgetStackScreen}
            />
            <Stack.Screen name="ThemeStudio" component={ThemeCustomizerSheet} />
            <Stack.Screen name="Questions" component={QuestionsScreen} />
            <Stack.Screen name="Draw" component={DrawScreen} />
            <Stack.Screen name="Snap" component={SnapScreen} />
            <Stack.Screen
              name="SnapCamera"
              component={SnapCameraScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen name="SetMood" component={SetMoodScreen} />
            <Stack.Screen name="Mixtape" component={MixtapeScreen} />
            <Stack.Screen name="Feature" component={FeatureScreen} />
            {vinylRecords ? (
              <>
                <Stack.Screen
                  name="RecordComposer"
                  component={RecordComposerScreen}
                />
                <Stack.Screen
                  name="RecordPlayer"
                  component={RecordPlayerScreen}
                />
              </>
            ) : null}
            <Stack.Screen
              name="WrappedRecap"
              component={WrappedRecapModal}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen
              name="WatchParty"
              component={WatchPartyScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen
              name="WalkieTalkie"
              component={WalkieTalkieScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen
              name="CoDraw"
              component={CoDrawCanvasModal}
              options={{ presentation: 'modal' }}
            />
          </>
        ) : (
          <Stack.Screen
            name="OnboardingInvite"
            component={OnboardingInviteScreen}
          />
        )}
      </Stack.Navigator>
    </>
  );
}
