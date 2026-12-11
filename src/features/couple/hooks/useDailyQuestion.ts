import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { answerDailyQuestion, fetchDailyQuestion } from '../api/coupleApi';

export const questionKeys = {
  daily: ['couple', 'question'] as const,
};

export function useDailyQuestion() {
  return useQuery({
    queryKey: questionKeys.daily,
    queryFn: fetchDailyQuestion,
    staleTime: 30_000,
  });
}

export function useAnswerDailyQuestion() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { answer: string }) => answerDailyQuestion(input),
    onSuccess: () => {
      client
        .invalidateQueries({ queryKey: questionKeys.daily })
        .catch(() => undefined);
      client
        .invalidateQueries({ queryKey: ['couple', 'memories'] })
        .catch(() => undefined);
    },
  });
}
