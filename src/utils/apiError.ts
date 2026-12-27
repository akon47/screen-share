import i18n from '@/i18n';
import { HttpApiError } from '@/api/common/httpApiClient';

type Check = 'isUnauthorized' | 'isNotFound' | 'isConflict' | 'isTooManyRequests';

export function isApiError(error: unknown, check: Check): boolean {
  const apiError = error as HttpApiError | undefined;
  return typeof apiError?.[check] === 'function' && apiError[check]();
}

// The server answers with technical English; tell people what to do instead.
export function apiErrorText(error: unknown): string {
  const key = isApiError(error, 'isNotFound') ? 'join.notFound'
    : isApiError(error, 'isUnauthorized') ? 'common.expired'
      : isApiError(error, 'isTooManyRequests') ? 'join.tooManyTries'
        : 'common.requestFailed';
  return String((i18n.global as any).t(key));
}
