/* global self */
// Push and notification clicks only. There is no fetch handler.
// Subscription registration stays in the page so it can send the bearer token.

self.addEventListener('push', (event) => {
  const payload = readPayload(event);
  const title = typeof payload.title === 'string' && payload.title ? payload.title : 'Catstream';
  const body = typeof payload.body === 'string' ? payload.body : '';
  const url = notificationPath(payload.url);
  const options = {
    body,
    data: { url },
  };
  if (typeof payload.tag === 'string' && payload.tag) {
    options.tag = payload.tag;
  }
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = notificationPath(event.notification && event.notification.data && event.notification.data.url);
  event.waitUntil(focusOrOpen(url));
});

function readPayload(event) {
  if (!event.data) return {};
  try {
    const parsed = event.data.json();
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function notificationPath(value) {
  if (typeof value !== 'string' || value.charAt(0) !== '/' || value.charAt(1) === '/' || value.charAt(1) === '\\') {
    return '/events';
  }
  if (value.indexOf('://') !== -1) return '/events';
  return value;
}

function focusOrOpen(url) {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
    for (const client of clients) {
      if (typeof client.focus === 'function') {
        return client.focus().then((focused) => {
          const target = focused || client;
          if (typeof target.navigate === 'function') {
            return target.navigate(url);
          }
          if (typeof target.postMessage === 'function') {
            target.postMessage({ type: 'web-push-open', url });
          }
          return target;
        });
      }
    }
    if (typeof self.clients.openWindow === 'function') {
      return self.clients.openWindow(url);
    }
    return undefined;
  });
}
