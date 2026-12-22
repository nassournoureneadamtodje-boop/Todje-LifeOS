(function () {

    function decodeKey(value) {
        const padded = value + "=".repeat(
            (4-value.length%4)%4
        );

        return Uint8Array.from(
            atob(padded.replace(/-/g,"+").replace(/_/g,"/")),
            c=>c.charCodeAt(0)
        );
    }

    async function request(action, subscription) {

        const response = await fetch("api/push.php", {
            cache:"no-store",
            credentials:"same-origin"
        });

        if (!response.ok) {
            throw new Error("Notification service unavailable.");
        }

        const config = await response.json();

        if (config.user_id !== Number(window.todjeCurrentUserId)) {
            throw new Error("Your session has changed. Reload Todje.");
        }

        if (!action) return config;

        const result = await fetch("api/push.php", {
            method:"POST",
            credentials:"same-origin",
            headers:{
                "Content-Type":"application/json",
                "X-CSRF-Token":config.csrf
            },
            body:JSON.stringify({
                ...subscription.toJSON(),
                action,
                user_id:config.user_id
            })
        });

        if (!result.ok) {
            throw new Error("Unable to update notification subscription.");
        }

        return result.json();
    }

    window.todjeEnablePush = async function () {

        if (!("PushManager" in window) ||
            !("Notification" in window) ||
            !("serviceWorker" in navigator)) {
            throw new Error("Background notifications are not supported.");
        }

        const permission = await Notification.requestPermission();

        if (permission !== "granted") {
            throw new Error("Notification permission was not granted.");
        }

        await navigator.serviceWorker.register("./sw.js");

        const registration = await navigator.serviceWorker.ready;
        const config = await request();

        let subscription =
            await registration.pushManager.getSubscription();

        if (!subscription) {

            subscription =
                await registration.pushManager.subscribe({
                    userVisibleOnly:true,
                    applicationServerKey:decodeKey(config.publicKey)
                });
        }

        await request("subscribe",subscription);

        localStorage.setItem(
            "todje-push-owner",
            String(config.user_id)
        );

        localStorage.setItem("todje-reminders","on");

        return true;
    };

    window.todjeDisablePush = async function () {

        const registration =
            await navigator.serviceWorker.getRegistration();

        const subscription =
            await registration?.pushManager.getSubscription();

        if (subscription) {
            await request("unsubscribe",subscription);
            await subscription.unsubscribe();
        }

        localStorage.removeItem("todje-push-owner");
        localStorage.setItem("todje-reminders","off");
    };

})();
