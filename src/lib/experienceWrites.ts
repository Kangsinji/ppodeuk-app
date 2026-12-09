let blocked = false;
const writes = new Set<Promise<unknown>>();

export function setExperienceWritesBlocked(value: boolean) {
  blocked = value;
}

export function trackExperienceWrite<T>(task: () => Promise<T>): Promise<T> {
  if (blocked) return Promise.reject(new Error('체험을 아직 정리하고 있어요.'));
  const write = task();
  writes.add(write);
  return write.finally(() => writes.delete(write));
}

export async function waitForExperienceWrites() {
  await Promise.allSettled(writes);
}
