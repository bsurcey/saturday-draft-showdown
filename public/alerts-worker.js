self.addEventListener('push', event => {
  const { title, body, tag } = event.data.json().notification;
  event.waitUntil(self.registration.showNotification(title, {
    body, tag, icon: '/app-icon-lime-192.png',
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const url = new URL('/', self.location.origin).href;
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const board = clients.find(client => client.url === url);
    if (board) await board.focus();
    else await self.clients.openWindow(url);
  })());
});
