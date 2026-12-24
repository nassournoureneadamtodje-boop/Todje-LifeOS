self.addEventListener("install", () => {
    self.skipWaiting();
});

self.addEventListener("activate", event => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener("push", event => {

    let payload = {};

    try {
        payload = event.data ? event.data.json() : {};
    } catch (error) {}

    event.waitUntil(
        self.registration.showNotification(
            payload.title || "Todje",
            {
                body: payload.body || "You have an upcoming activity.",
                icon: "/assets/icons/todje-192-v3.png",
                badge: "/assets/icons/todje-192-v3.png",
                tag: payload.tag || "todje-reminder",
                renotify: false
            }
        )
    );
});

self.addEventListener("notificationclick", event => {

    event.notification.close();

    event.waitUntil((async () => {

        const windows = await self.clients.matchAll({
            type: "window",
            includeUncontrolled: true
        });

        for (const client of windows) {
            if (client.url.startsWith(self.registration.scope)) {
                return client.focus();
            }
        }

        return self.clients.openWindow(
            new URL("index.php", self.registration.scope).href
        );

    })());
});
