self.addEventListener('push', event => {
  event.waitUntil(self.registration.showNotification('Fripp Offshore', {
    body: 'Your private test alert made it.',
    icon: '/app-icon-lime-192.png',
    tag: 'fripp-alert-pilot',
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/alerts-pilot/'));
});
