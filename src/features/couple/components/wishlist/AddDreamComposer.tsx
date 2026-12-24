import { useEffect, useState, type ReactNode } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import {
  AppButton,
  AppCalendar,
  AppInput,
  AppText,
  AppTextArea,
  useToast,
} from '../../../../design-system/components';
import { useTheme } from '../../../../design-system/themes/ThemeContext';
import { uploadSnapPhoto } from '../../api/coupleApi';
import { createWish, updateWish } from '../../api/wishlistApi';
import { pickPhoto, type PickedPhoto } from '../../../vinyl/media/pickPhoto';
import {
  WISH_CATEGORIES,
  WISH_OWNERSHIPS,
  WISH_PRIORITIES,
  WISH_VISIBILITIES,
  type WishCategory,
  type WishOwnership,
  type WishPriority,
  type WishView,
  type WishVisibility,
  type WishlistView,
} from '../../model/wishlist';
import { DreamChoice } from './DreamChoice';
import { parseYmd, wishlistErrorText, ymd } from './wishlistUi';

export function AddDreamComposer({
  visible,
  wish,
  onClose,
  onSaved,
}: {
  visible: boolean;
  wish?: WishView | null;
  onClose: () => void;
  onSaved: (view: WishlistView) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const editing = Boolean(wish);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<WishCategory>('experiences');
  const [ownership, setOwnership] = useState<WishOwnership>('both');
  const [visibility, setVisibility] = useState<WishVisibility>('shared');
  const [priority, setPriority] = useState<WishPriority>('soon');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [budget, setBudget] = useState('');
  const [target, setTarget] = useState<Date | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setTitle(wish?.title ?? '');
    setDescription(wish?.description ?? '');
    setCategory(wish?.category ?? 'experiences');
    setOwnership(wish?.ownership ?? 'both');
    setVisibility(wish?.visibility ?? 'shared');
    setPriority(wish?.priority ?? 'soon');
    setLocation(wish?.location ?? '');
    setNote(wish?.personalNote ?? '');
    setBudget(
      wish?.estimatedBudget !== null && wish?.estimatedBudget !== undefined
        ? String(wish.estimatedBudget)
        : '',
    );
    setTarget(wish?.targetDate ? parseYmd(wish.targetDate) : null);
    setCalendarOpen(false);
    setPhotos([]);
  }, [visible, wish]);

  const save = async () => {
    if (title.trim().length === 0) {
      toast.show(t('wishlist.titleRequired'));
      return;
    }
    setSaving(true);
    try {
      const budgetValue = budget.trim() ? Number(budget.trim()) : null;
      const estimatedBudget =
        budgetValue !== null && Number.isInteger(budgetValue)
          ? budgetValue
          : null;
      if (editing && wish) {
        const next = await updateWish(wish.id, {
          title: title.trim(),
          description: description.trim(),
          category,
          ownership,
          visibility,
          priority,
          location: location.trim(),
          personalNote: note.trim(),
          estimatedBudget,
          currency: estimatedBudget !== null ? wish.currency ?? 'INR' : null,
          targetDate: target ? ymd(target) : '',
        });
        onSaved(next);
        return;
      }
      const mediaKeys: string[] = [];
      for (const photo of photos) {
        mediaKeys.push(
          await uploadSnapPhoto({
            fileUri: photo.uri,
            contentType: photo.contentType,
          }),
        );
      }
      const next = await createWish({
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        ownership,
        visibility,
        priority,
        location: location.trim() || undefined,
        personalNote: note.trim() || undefined,
        estimatedBudget: estimatedBudget ?? undefined,
        currency: estimatedBudget !== null ? 'INR' : undefined,
        targetDate: target ? ymd(target) : undefined,
        coverKey: mediaKeys[0],
        mediaKeys: mediaKeys.slice(1),
      });
      onSaved(next);
    } catch (error) {
      toast.show(wishlistErrorText(error, t('wishlist.networkError')));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView
        style={{ flex: 1, backgroundColor: theme.colors.background }}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: theme.spacing.xl,
              paddingTop: theme.spacing.md,
            }}
          >
            <View style={{ flex: 1, gap: 4, paddingRight: theme.spacing.md }}>
              <AppText variant="title">
                {editing
                  ? t('wishlist.editTitle')
                  : t('wishlist.composerTitle')}
              </AppText>
              <AppText color={theme.colors.textSecondary}>
                {editing
                  ? t('wishlist.editSubtitle')
                  : t('wishlist.composerSubtitle')}
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              onPress={onClose}
              style={{ padding: theme.spacing.sm }}
            >
              <AppText color={theme.colors.textSecondary}>
                {t('common.close')}
              </AppText>
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              padding: theme.spacing.xl,
              gap: theme.spacing.xl,
              paddingBottom: 120,
            }}
          >
            <Section title={t('wishlist.sectionDream')}>
              <AppInput
                label={t('common.title')}
                placeholder={t('wishlist.titlePlaceholder')}
                value={title}
                onChangeText={setTitle}
              />
              <AppTextArea
                label={t('wishlist.description')}
                placeholder={t('wishlist.descriptionPlaceholder')}
                value={description}
                onChangeText={setDescription}
              />
            </Section>

            <Section title={t('wishlist.sectionCategory')}>
              <DreamChoice
                options={WISH_CATEGORIES}
                value={category}
                labelFor={option => t(`wishlist.categories.${option}`)}
                onChange={setCategory}
              />
            </Section>

            <Section title={t('wishlist.sectionOwnership')}>
              <DreamChoice
                options={WISH_OWNERSHIPS}
                value={ownership}
                labelFor={option => t(`wishlist.ownership.${option}`)}
                hintFor={option => t(`wishlist.ownershipHint.${option}`)}
                onChange={setOwnership}
              />
            </Section>

            <Section title={t('wishlist.sectionVisibility')}>
              <DreamChoice
                options={WISH_VISIBILITIES}
                value={visibility}
                labelFor={option => t(`wishlist.visibility.${option}`)}
                hintFor={option => t(`wishlist.visibilityHint.${option}`)}
                onChange={setVisibility}
              />
            </Section>

            <Section title={t('wishlist.sectionPriority')}>
              <DreamChoice
                options={WISH_PRIORITIES}
                value={priority}
                labelFor={option => t(`wishlist.priorities.${option}`)}
                onChange={setPriority}
              />
            </Section>

            <Section title={t('wishlist.sectionWhen')}>
              <AppInput
                label={t('wishlist.location')}
                placeholder={t('wishlist.locationPlaceholder')}
                value={location}
                onChangeText={setLocation}
              />
              <AppInput
                label={t('wishlist.budget')}
                placeholder={t('wishlist.budgetPlaceholder')}
                value={budget}
                onChangeText={setBudget}
                keyboardType="number-pad"
              />
              <View style={{ gap: theme.spacing.sm }}>
                <AppText variant="label">{t('wishlist.targetDate')}</AppText>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setCalendarOpen(open => !open)}
                  style={{
                    minHeight: 48,
                    borderWidth: 1,
                    borderColor: calendarOpen
                      ? theme.colors.primary
                      : theme.colors.border,
                    borderRadius: theme.radius.md,
                    justifyContent: 'center',
                    paddingHorizontal: theme.spacing.lg,
                    backgroundColor: theme.colors.inputBackground,
                  }}
                >
                  <AppText
                    color={
                      target ? theme.colors.text : theme.colors.textSecondary
                    }
                  >
                    {target
                      ? target.toLocaleDateString(undefined, {
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : t('wishlist.chooseDate')}
                  </AppText>
                </Pressable>
                {calendarOpen ? (
                  <AppCalendar
                    value={target ?? new Date()}
                    onChange={date => {
                      setTarget(date);
                      setCalendarOpen(false);
                    }}
                  />
                ) : null}
                {target ? (
                  <AppButton
                    label={t('wishlist.clearDate')}
                    variant="ghost"
                    fullWidth={false}
                    onPress={() => {
                      setTarget(null);
                      setCalendarOpen(false);
                    }}
                  />
                ) : null}
              </View>
            </Section>

            <Section title={t('wishlist.sectionPersonal')}>
              <AppInput
                label={t('wishlist.personalNote')}
                placeholder={t('wishlist.personalNotePlaceholder')}
                value={note}
                onChangeText={setNote}
              />
              {editing ? (
                <>
                  <AppText variant="caption" color={theme.colors.textSecondary}>
                    {t('wishlist.photosLocked')}
                  </AppText>
                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      gap: theme.spacing.sm,
                    }}
                  >
                    {[wish?.coverUrl, ...(wish?.mediaUrls ?? [])]
                      .filter((url): url is string => Boolean(url))
                      .map(url => (
                        <Image
                          key={url}
                          source={{ uri: url }}
                          style={{
                            width: 88,
                            height: 88,
                            borderRadius: theme.radius.lg,
                          }}
                        />
                      ))}
                  </View>
                </>
              ) : (
                <>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: theme.spacing.sm }}
                  >
                    {photos.map(photo => (
                      <Pressable
                        key={photo.uri}
                        accessibilityRole="button"
                        accessibilityLabel={t('wishlist.removePhoto')}
                        onPress={() =>
                          setPhotos(current =>
                            current.filter(item => item.uri !== photo.uri),
                          )
                        }
                      >
                        <Image
                          source={{ uri: photo.uri }}
                          style={{
                            width: 88,
                            height: 88,
                            borderRadius: theme.radius.lg,
                          }}
                        />
                        <AppText
                          variant="caption"
                          color={theme.colors.textSecondary}
                        >
                          {t('wishlist.removePhoto')}
                        </AppText>
                      </Pressable>
                    ))}
                    {photos.length < 6 ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('wishlist.addPhoto')}
                        onPress={() => {
                          void pickPhoto()
                            .then(photo => {
                              if (photo) {
                                setPhotos(current =>
                                  [...current, photo].slice(0, 6),
                                );
                              }
                            })
                            .catch(error =>
                              toast.show(
                                wishlistErrorText(
                                  error,
                                  t('wishlist.networkError'),
                                ),
                              ),
                            );
                        }}
                        style={{
                          width: 88,
                          height: 88,
                          borderRadius: theme.radius.lg,
                          borderWidth: 1,
                          borderColor: theme.colors.border,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: theme.colors.surface,
                        }}
                      >
                        <AppText variant="title" color={theme.colors.primary}>
                          +
                        </AppText>
                      </Pressable>
                    ) : null}
                  </ScrollView>
                </>
              )}
            </Section>
          </ScrollView>
          <View
            style={{
              padding: theme.spacing.xl,
              paddingTop: theme.spacing.md,
              backgroundColor: theme.colors.background,
            }}
          >
            <AppButton
              label={saving ? t('wishlist.saving') : t('wishlist.saveDream')}
              loading={saving}
              onPress={() => {
                void save();
              }}
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.spacing.md }}>
      <AppText variant="label">{title}</AppText>
      {children}
    </View>
  );
}
