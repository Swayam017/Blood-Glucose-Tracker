import { useState } from 'react';

/**
 * Small async-action helper used by pages that load API data.
 * Returns the current loading/error state plus a reusable loader function.
 */
export function useAsyncAction() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function run(action) {
    setLoading(true);
    setError('');

    try {
      return await action();
    } catch (requestError) {
      const message =
        requestError.response?.data?.message ||
        'Something went wrong. Please try again.';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { loading, error, setError, run };
}
