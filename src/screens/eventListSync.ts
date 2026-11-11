type Listener = () => void;

const listeners = new Set<Listener>();

/** Detail deletes tell the mounted events list to reload. */
export function notifyEventsChanged(): void {
  for (const listener of listeners) listener();
}

export function subscribeEventList(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
