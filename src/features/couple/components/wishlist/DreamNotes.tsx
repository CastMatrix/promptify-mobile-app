import { Pressable, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppIcon, AppText } from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import type { WishCommentView } from '../../model/wishlist';
import { HAND_BOLD } from '../moments/momentUi';
import { PressScale } from '../moments/motion';

export function DreamNotes({
  comments,
  partnerName,
  draft,
  onDraft,
  onSend,
  onDelete,
}: {
  comments: WishCommentView[];
  partnerName: string;
  draft: string;
  onDraft: (value: string) => void;
  onSend: () => void;
  onDelete: (commentId: string) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const canSend = draft.trim().length > 0;

  return (
    <View style={{ gap: theme.spacing.md }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <AppText
          style={{
            flex: 1,
            fontFamily: HAND_BOLD,
            fontWeight: 'normal',
            fontSize: 28,
            lineHeight: 32,
          }}
        >
          {t('wishlist.notes')}
        </AppText>
        {comments.length > 0 ? (
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {comments.length}
          </AppText>
        ) : null}
      </View>

      {comments.length > 0 ? (
        <View style={{ gap: theme.spacing.sm }}>
          {comments.map(comment => (
            <View
              key={comment.id}
              style={{
                alignSelf: comment.mine ? 'flex-end' : 'flex-start',
                maxWidth: '86%',
                backgroundColor: comment.mine
                  ? theme.mode === 'dark'
                    ? '#3A2A55'
                    : '#FFFFFF'
                  : theme.mode === 'dark'
                  ? 'rgba(255,255,255,0.1)'
                  : 'rgba(255,255,255,0.68)',
                borderRadius: theme.radius.lg,
                borderBottomRightRadius: comment.mine ? 4 : theme.radius.lg,
                borderBottomLeftRadius: comment.mine ? theme.radius.lg : 4,
                paddingHorizontal: theme.spacing.md,
                paddingVertical: theme.spacing.sm,
                gap: 3,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: theme.spacing.md,
                }}
              >
                <AppText variant="caption" color={theme.colors.textSecondary}>
                  {comment.mine
                    ? t('wishlist.addedMe')
                    : t('wishlist.addedPartner', { partner: partnerName })}
                </AppText>
                {comment.mine ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('wishlist.deleteNote')}
                    hitSlop={8}
                    onPress={() => onDelete(comment.id)}
                  >
                    <AppIcon
                      name="trash"
                      size="sm"
                      color={theme.colors.textSecondary}
                    />
                  </Pressable>
                ) : null}
              </View>
              <AppText>{comment.body}</AppText>
            </View>
          ))}
        </View>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          backgroundColor: theme.colors.inputBackground,
          borderRadius: theme.radius.pill,
          paddingLeft: theme.spacing.lg,
          paddingRight: 6,
          paddingVertical: 5,
          borderWidth: 1,
          borderColor: theme.colors.border,
        }}
      >
        <TextInput
          value={draft}
          onChangeText={onDraft}
          placeholder={t('wishlist.notePlaceholder')}
          placeholderTextColor={theme.colors.textSecondary}
          returnKeyType="send"
          onSubmitEditing={() => {
            if (canSend) {
              onSend();
            }
          }}
          style={{
            flex: 1,
            color: theme.colors.text,
            fontSize: 15,
            paddingVertical: 6,
          }}
        />
        <PressScale
          accessibilityLabel={t('wishlist.sendNote')}
          disabled={!canSend}
          onPress={onSend}
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: canSend
              ? theme.colors.primary
              : theme.colors.border,
          }}
        >
          <AppIcon
            name="send"
            size="sm"
            color={
              canSend ? theme.colors.onPrimary : theme.colors.textSecondary
            }
          />
        </PressScale>
      </View>
    </View>
  );
}
