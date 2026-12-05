// Service worker for push notifications.
// The browser runs this file in the background, even when TedBus is closed,
// so it can show a notification the moment the server sends one.

self.addEventListener('push', function (event) {
  var data = { title: 'TedBus', body: '', url: '/notifications' };
  try {
    if (event.data) data = Object.assign(data, event.data.json());
  } catch (e) {
    if (event.data) data.body = event.data.text();
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/favicon.ico',
      data: { url: data.url },
    })
  );
});

// Clicking the notification opens (or focuses) the notifications page
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var target = (event.notification.data && event.notification.data.url) || '/notifications';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (windows) {
      for (var i = 0; i < windows.length; i++) {
        if ('focus' in windows[i]) {
          windows[i].navigate(target);
          return windows[i].focus();
        }
      }
      return clients.openWindow(target);
    })
  );
});
