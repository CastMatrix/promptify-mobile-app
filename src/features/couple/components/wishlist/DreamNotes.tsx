import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppButton,
  AppInput,
  AppText,
} from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import type { WishCommentView } from '../../model/wishlist';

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

  return (
    <View style={{ gap: theme.spacing.md }}>
      <AppText variant="label">{t('wishlist.notes')}</AppText>
      {comments.map(comment => (
        <View
          key={comment.id}
          style={{
            alignSelf: comment.mine ? 'flex-end' : 'flex-start',
            maxWidth: '86%',
            backgroundColor: comment.mine
              ? theme.mode === 'dark'
                ? '#3A2A55'
                : '#EDE4FC'
              : theme.colors.surface,
            borderRadius: theme.radius.lg,
            padding: theme.spacing.md,
            gap: 4,
          }}
        >
          <AppText variant="caption" color={theme.colors.textSecondary}>
            {comment.mine
              ? t('wishlist.addedMe')
              : t('wishlist.addedPartner', { partner: partnerName })}
          </AppText>
          <AppText>{comment.body}</AppText>
          {comment.mine ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('wishlist.deleteNote')}
              onPress={() => onDelete(comment.id)}
            >
              <AppText variant="caption" color={theme.colors.textSecondary}>
                {t('wishlist.deleteNote')}
              </AppText>
            </Pressable>
          ) : null}
        </View>
      ))}
      <AppInput
        label={t('wishlist.notes')}
        placeholder={t('wishlist.notePlaceholder')}
        value={draft}
        onChangeText={onDraft}
      />
      <AppButton
        label={t('wishlist.sendNote')}
        onPress={onSend}
        disabled={draft.trim().length === 0}
      />
    </View>
  );
}
