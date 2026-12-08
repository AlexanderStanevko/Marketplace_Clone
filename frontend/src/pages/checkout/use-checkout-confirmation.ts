import {
  skipToken,
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useNavigate } from 'react-router';

import { purchaseSuccessPath } from '@/entities/order';
import { reconcilePurchase } from '@/features/cart';
import { ApiError, publicErrorCodes } from '@/shared/api';

import { confirmQuote } from './checkout-api';
import { checkoutAttemptKey, checkoutMutationPolicy, quoteRenewalErrors } from './checkout-policy';
import type { CheckoutAttempt, PaymentSimulation } from './checkout.types';
import { recordConfirmationReview } from './confirmation-review';

export function useCheckoutConfirmation(owner: string, resetQuote: () => void) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const key = checkoutAttemptKey(owner);
  const mutating = { mutationKey: key, exact: true } as const;
  const { data: attempt } = useQuery<CheckoutAttempt | null>({
    queryKey: key,
    queryFn: skipToken,
    gcTime: Infinity,
  });
  const isPending = useIsMutating(mutating) > 0;
  const mutation = useMutation({
    ...checkoutMutationPolicy,
    mutationKey: key,
    mutationFn: (input: CheckoutAttempt) => confirmQuote(client, owner, input),
    onSuccess: (_, input) => clearAttempt(input),
    onError(error, input) {
      if (error instanceof ApiError && error.code === publicErrorCodes.paymentDeclined) {
        clearAttempt(input);
      } else if (error instanceof ApiError && quoteRenewalErrors.has(error.code)) {
        clearAttempt(input);
        resetQuote();
      } else {
        reconcilePurchase(client, owner);
      }
    },
  });

  function clearAttempt(input: CheckoutAttempt) {
    if (client.getQueryData<CheckoutAttempt | null>(key)?.key === input.key) {
      recordConfirmationReview(owner, false);
    }
    client.setQueryData<CheckoutAttempt | null>(key, (current) =>
      current?.key === input.key ? null : current,
    );
  }

  function submit(quoteToken: string | undefined, paymentSimulation: PaymentSimulation) {
    const current = client.getQueryData<CheckoutAttempt | null>(key);
    if (client.isMutating(mutating) || (!current && !quoteToken)) {
      return;
    }
    const input =
      current ?? (quoteToken && { key: crypto.randomUUID(), quoteToken, paymentSimulation });
    if (input) {
      recordConfirmationReview(owner, true);
      client.setQueryData<CheckoutAttempt>(key, input);
      mutation.mutate(input, {
        onSuccess: (receipt) => void navigate(purchaseSuccessPath(receipt.id), { replace: true }),
      });
    }
  }

  return {
    attempt,
    isPending,
    submit,
    error: mutation.error,
    isError: mutation.isError,
    reset: mutation.reset,
  };
}
