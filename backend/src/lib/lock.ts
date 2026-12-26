const chains = new Map<string, Promise<unknown>>();

/** Serialises async work per key inside this process (e.g. per-user rate limits). */
export function withKeyLock<T>(key: string, task: () => Promise<T>): Promise<T> {
  const previous = chains.get(key) ?? Promise.resolve();
  const next = previous.then(task, task);
  chains.set(
    key,
    next.then(
      () => undefined,
      () => undefined,
    ),
  );
  return next;
}

/** Serialises ball writes for one match inside this process. The database unique sequence is the second guard. */
export function withMatchLock<T>(matchId: string, task: () => Promise<T>): Promise<T> {
  const previous = chains.get(matchId) ?? Promise.resolve();
  const next = previous.then(task, task);
  chains.set(
    matchId,
    next.then(
      () => undefined,
      () => undefined,
    ),
  );
  return next;
}
