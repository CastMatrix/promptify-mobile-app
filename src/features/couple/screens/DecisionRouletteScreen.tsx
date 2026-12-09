import { useMemo, useState } from 'react';
import { View } from 'react-native';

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

  const waitingLabel = `Waiting for ${partner}`;
  const acceptLabel = `${partner} accepts`;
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
      { label: 'Reset', disabled: false, onPress: reset, variant: 'primary' },
      {
        label: 'Ask to spin',
        disabled: true,
        onPress: () => undefined,
        variant: 'outline',
      },
    ];
  } else if (busy) {
    actions = [
      {
        label: 'Spinning…',
        disabled: true,
        onPress: () => undefined,
        variant: 'primary',
      },
      {
        label: 'Ask to reset',
        disabled: false,
        onPress: askRouletteReset,
        variant: 'outline',
      },
    ];
  } else if (askKind === 'spin' && !accepted) {
    actions = [
      {
        label: 'Ask to reset',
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
        label: 'Spin',
        disabled: !ready,
        onPress: spin,
        variant: 'primary',
      },
      {
        label: 'Ask to reset',
        disabled: false,
        onPress: askRouletteReset,
        variant: 'outline',
      },
    ];
  } else if (winner) {
    actions = [
      {
        label: 'Ask to reset',
        disabled: false,
        onPress: askRouletteReset,
        variant: 'primary',
      },
      {
        label: 'Reset',
        disabled: true,
        onPress: () => undefined,
        variant: 'outline',
      },
    ];
  } else {
    actions = [
      {
        label: 'Ask to spin',
        disabled: !ready,
        onPress: askRouletteSpin,
        variant: 'primary',
      },
      {
        label: 'Spin',
        disabled: true,
        onPress: () => undefined,
        variant: 'outline',
      },
    ];
  }

  return (
    <PlayFrame kicker="Fun" title="Decision roulette">
      <AppText variant="body" color={theme.colors.textSecondary}>
        You can read your own ideas. Your partner's stay hidden until a spin
        lands on one. Spin and reset each wait for the other person to accept.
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
          <AppText variant="label">Add one more idea</AppText>
          <AppText color={theme.colors.textSecondary}>
            The wheel needs two ideas before anyone can ask to spin.
          </AppText>
        </SoftCard>
      )}
      {askedBy !== null ? (
        <AppText variant="caption" color={theme.colors.textSecondary}>
          {accepted
            ? `${partner} accepted. ${
                askKind === 'reset' ? 'Reset' : 'Spin'
              } is on.`
            : `${askedBy} asked to ${
                askKind === 'reset' ? 'reset' : 'spin'
              }. ${partner} has to accept.`}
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
            {`${winner.label} wrote this. You can both read it.`}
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
          ? 'Hidden from you'
          : mine && !revealed
          ? `${idea.addedBy} · only you can see this`
          : `${idea.addedBy} · you can both see this`;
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
        label="Add an idea"
        variant="outline"
        disabled={busy}
        onPress={() => setAdding(true)}
      />
      <AppModal
        visible={adding}
        title="New idea"
        onClose={() => setAdding(false)}
      >
        <AppInput
          label="Idea"
          value={draft}
          onChangeText={setDraft}
          helperText="You can read this. Your partner cannot, until a spin lands on it."
        />
        <AppButton label="Save" onPress={save} />
      </AppModal>
    </PlayFrame>
  );
}
