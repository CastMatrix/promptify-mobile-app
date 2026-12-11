import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppButton,
  AppInput,
  AppModal,
  AppText,
} from '../../../design-system/components';
import { useTheme } from '../../../design-system/themes/ThemeContext';
import { DecisionWheel, type WheelChoice } from '../components/DecisionWheel';
import { PlayFrame } from '../components/PlayFrame';
import { SoftCard } from '../components/SoftCard';
import { useCoupleStore } from '../store/useCoupleStore';

const YOU_FILL = '#FF6B6B';
const PARTNER_FILL = '#A78BFA';
const NAME_INK = '#FFF8F2';

export function DecisionRouletteScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const you = useCoupleStore(state => state.you);
  const partner = useCoupleStore(state => state.partner);
  const ideas = useCoupleStore(state => state.rouletteIdeas);
  const askedBy = useCoupleStore(state => state.rouletteAskedBy);
  const askKind = useCoupleStore(state => state.rouletteAskKind);
  const accepted = useCoupleStore(state => state.rouletteAccepted);
  const revealedIds = useCoupleStore(state => state.revealedRouletteIds);
  const addRouletteIdea = useCoupleStore(state => state.addRouletteIdea);
  const askRouletteSpin = useCoupleStore(state => state.askRouletteSpin);
  const askRouletteReset = useCoupleStore(state => state.askRouletteReset);
  const acceptRouletteSpin = useCoupleStore(state => state.acceptRouletteSpin);
  const clearRouletteAsk = useCoupleStore(state => state.clearRouletteAsk);
  const revealRouletteIdea = useCoupleStore(state => state.revealRouletteIdea);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [spinId, setSpinId] = useState(0);
  const [resetId, setResetId] = useState(0);
  const [target, setTarget] = useState<number | null>(null);
  const [winner, setWinner] = useState<WheelChoice | null>(null);
  const choices = useMemo(
    () =>
      ideas.map(idea => ({
        label: idea.addedBy,
        secret: idea.title,
        fill: idea.addedBy === you ? YOU_FILL : PARTNER_FILL,
        ink: NAME_INK,
      })),
    [ideas, you],
  );
  const ready = choices.length >= 2;
  const yours = theme.mode === 'dark' ? '#3A2428' : '#FFF1F0';
  const theirs = theme.mode === 'dark' ? '#2A2440' : '#F6F1FF';
  const spinAllowed = ready && askKind === 'spin' && accepted && !busy;

  const reset = () => {
    setBusy(false);
    setWinner(null);
    setTarget(null);
    setResetId(current => current + 1);
    clearRouletteAsk();
  };

  const spin = () => {
    if (!spinAllowed) {
      return;
    }
    const index = Math.floor(Math.random() * choices.length);
    setBusy(true);
    setWinner(null);
    setTarget(index);
    setSpinId(current => current + 1);
  };

  const save = () => {
    const title = draft.trim();
    if (title.length === 0) {
      return;
    }
    addRouletteIdea(title);
    setDraft('');
    setAdding(false);
    setWinner(null);
    setSpinId(0);
    setTarget(null);
  };

  const waitingLabel = t('roulette.waitingFor', { partner });
  const acceptLabel = t('roulette.accepts', { partner });
  let actions: {
    label: string;
    disabled: boolean;
    onPress: () => void;
    variant: 'primary' | 'secondary' | 'outline';
  }[];
  if (askKind === 'reset' && !accepted) {
    actions = [
      {
        label: waitingLabel,
        disabled: true,
        onPress: () => undefined,
        variant: 'secondary',
      },
      {
        label: acceptLabel,
        disabled: false,
        onPress: acceptRouletteSpin,
        variant: 'primary',
      },
    ];
  } else if (askKind === 'reset' && accepted) {
    actions = [
      {
        label: t('roulette.reset'),
        disabled: false,
        onPress: reset,
        variant: 'primary',
      },
      {
        label: t('roulette.askToSpin'),
        disabled: true,
        onPress: () => undefined,
        variant: 'outline',
      },
    ];
  } else if (busy) {
    actions = [
      {
        label: t('roulette.spinning'),
        disabled: true,
        onPress: () => undefined,
        variant: 'primary',
      },
      {
        label: t('roulette.askToReset'),
        disabled: false,
        onPress: askRouletteReset,
        variant: 'outline',
      },
    ];
  } else if (askKind === 'spin' && !accepted) {
    actions = [
      {
        label: t('roulette.askToReset'),
        disabled: false,
        onPress: askRouletteReset,
        variant: 'outline',
      },
      {
        label: acceptLabel,
        disabled: false,
        onPress: acceptRouletteSpin,
        variant: 'primary',
      },
    ];
  } else if (askKind === 'spin' && accepted) {
    actions = [
      {
        label: t('roulette.spin'),
        disabled: !ready,
        onPress: spin,
        variant: 'primary',
      },
      {
        label: t('roulette.askToReset'),
        disabled: false,
        onPress: askRouletteReset,
        variant: 'outline',
      },
    ];
  } else if (winner) {
    actions = [
      {
        label: t('roulette.askToReset'),
        disabled: false,
        onPress: askRouletteReset,
        variant: 'primary',
      },
      {
        label: t('roulette.reset'),
        disabled: true,
        onPress: () => undefined,
        variant: 'outline',
      },
    ];
  } else {
    actions = [
      {
        label: t('roulette.askToSpin'),
        disabled: !ready,
        onPress: askRouletteSpin,
        variant: 'primary',
      },
      {
        label: t('roulette.spin'),
        disabled: true,
        onPress: () => undefined,
        variant: 'outline',
      },
    ];
  }

  return (
    <PlayFrame kicker={t('play.segments.fun')} title={t('roulette.frameTitle')}>
      <AppText variant="body" color={theme.colors.textSecondary}>
        {t('roulette.intro')}
      </AppText>
      {ready ? (
        <DecisionWheel
          choices={choices}
          spinId={spinId}
          resetId={resetId}
          targetIndex={target}
          onLand={index => {
            const idea = ideas[index];
            setBusy(false);
            setWinner(choices[index] ?? null);
            if (idea) {
              revealRouletteIdea(idea.id);
            }
            if (askKind !== 'reset') {
              clearRouletteAsk();
            }
          }}
        />
      ) : (
        <SoftCard>
          <AppText variant="label">{t('roulette.addOneMore')}</AppText>
          <AppText color={theme.colors.textSecondary}>
            {t('roulette.needsTwo')}
          </AppText>
        </SoftCard>
      )}
      {askedBy !== null ? (
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {accepted
            ? t('roulette.acceptedOn', {
                partner,
                action:
                  askKind === 'reset'
                    ? t('roulette.reset')
                    : t('roulette.spin'),
              })
            : t('roulette.askedLine', {
                askedBy,
                partner,
                action:
                  askKind === 'reset'
                    ? t('roulette.actionReset')
                    : t('roulette.actionSpin'),
              })}
        </AppText>
      ) : null}
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        {actions.map(action => (
          <View key={action.label} style={{ flex: 1 }}>
            <AppButton
              label={action.label}
              variant={action.variant}
              disabled={action.disabled}
              onPress={action.onPress}
            />
          </View>
        ))}
      </View>
      {winner ? (
        <SoftCard style={{ backgroundColor: winner.fill }}>
          <AppText variant="caption" color={winner.ink}>
            {t('roulette.winnerCaption', { label: winner.label })}
          </AppText>
          <AppText
            variant="headline"
            color={winner.ink}
            accessibilityLiveRegion="polite"
          >
            {winner.secret ?? winner.label}
          </AppText>
        </SoftCard>
      ) : null}
      {ideas.map(idea => {
        const mine = idea.addedBy === you;
        const revealed = revealedIds.includes(idea.id);
        const showTitle = mine || revealed;
        const caption = !showTitle
          ? t('roulette.hiddenFromYou')
          : mine && !revealed
          ? t('roulette.onlyYouCaption', { name: idea.addedBy })
          : t('roulette.bothSeeCaption', { name: idea.addedBy });
        return (
          <View
            key={idea.id}
            style={{
              minHeight: 56,
              justifyContent: 'center',
              padding: theme.spacing.md,
              borderRadius: theme.radius.lg,
              backgroundColor: mine ? yours : theirs,
            }}
          >
            <AppText variant="label">
              {showTitle ? idea.title : idea.addedBy}
            </AppText>
            <AppText variant="caption" color={theme.colors.textSecondary}>
              {caption}
            </AppText>
          </View>
        );
      })}
      <AppButton
        label={t('roulette.addIdea')}
        variant="outline"
        disabled={busy}
        onPress={() => setAdding(true)}
      />
      <AppModal
        visible={adding}
        title={t('roulette.newIdeaModal')}
        onClose={() => setAdding(false)}
      >
        <AppInput
          label={t('roulette.ideaField')}
          value={draft}
          onChangeText={setDraft}
          helperText={t('roulette.ideaHelper')}
        />
        <AppButton label={t('common.save')} onPress={save} />
      </AppModal>
    </PlayFrame>
  );
}
