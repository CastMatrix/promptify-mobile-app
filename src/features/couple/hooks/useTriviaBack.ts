import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { CoupleStackParamList } from '../../../app/navigation/CoupleNavigator';

type TriviaBackTarget = 'home' | 'play';

/**
 * Inner trivia screens return to trivia home. Trivia home itself returns
 * to the Play tab. `popTo` avoids stacking another copy of the destination.
 */
export function useTriviaBack(target: TriviaBackTarget): () => void {
  const navigation =
    useNavigation<NativeStackNavigationProp<CoupleStackParamList>>();

  const leave = useCallback(() => {
    if (target === 'play') {
      navigation.popToTop();
      return;
    }
    navigation.popTo('TriviaHome');
  }, [navigation, target]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          leave();
          return true;
        },
      );
      return () => subscription.remove();
    }, [leave]),
  );

  return leave;
}
