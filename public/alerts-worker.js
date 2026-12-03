self.addEventListener('push', event => {
  const { title, body, tag, navigate } = event.data.json().notification;
  event.waitUntil(self.registration.showNotification(title, {
    body, tag, data: { navigate }, icon: '/app-icon-lime-192.png',
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const url = new URL(event.notification.data?.navigate ?? '/', self.location.origin);
    if (url.origin !== self.location.origin) return;
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const board = clients.find(client => new URL(client.url).pathname === url.pathname);
    if (board) {
      if (url.hash && board.url !== url.href) await board.navigate(url.href);
      await board.focus();
    } else {
      await self.clients.openWindow(url.href);
    }
  })());
});
