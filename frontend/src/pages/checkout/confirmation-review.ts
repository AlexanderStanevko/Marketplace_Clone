const reviewKey = (owner: string) => 'marketplace-checkout-review:' + owner;

export function requiresConfirmationReview(owner: string) {
  try {
    return sessionStorage.getItem(reviewKey(owner)) !== null;
  } catch {
    return true;
  }
}

export function recordConfirmationReview(owner: string, required: boolean) {
  try {
    if (required) {
      sessionStorage.setItem(reviewKey(owner), '1');
    } else {
      sessionStorage.removeItem(reviewKey(owner));
    }
  } catch {
    // When storage is unavailable, the next entry always requires review.
  }
}
