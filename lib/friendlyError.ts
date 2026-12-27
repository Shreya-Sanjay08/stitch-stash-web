// Turns raw errors (e.g. "Failed to fetch") into plain sentences for the admin.
export function friendlyError(action: string, error: unknown): string {
  const message =
    error && typeof error === 'object' && 'message' in error
      ? String((error as { message: unknown }).message)
      : '';
  if (/failed to fetch|networkerror|network request failed|load failed/i.test(message)) {
    return `Couldn't ${action}. Please check your internet connection and try again.`;
  }
  return `Couldn't ${action}. Please try again.`;
}
