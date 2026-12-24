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

        const data = await result.json();

        if (!result.ok || !data.success) {
            throw new Error(
                data.message || "Notification request failed."
            );
        }

        return data;
    }


    window.todjePushSupported = function () {
        return "PushManager" in window &&
               "Notification" in window &&
               "serviceWorker" in navigator;
    };

    window.todjePushInstalled = function () {
        return window.matchMedia(
            "(display-mode: standalone)"
        ).matches || navigator.standalone === true;
    };

    window.todjeIsIOS = function () {
        return /iPhone|iPad|iPod/.test(navigator.userAgent) ||
            (navigator.platform === "MacIntel" &&
             navigator.maxTouchPoints > 1);
    };


    window.todjeDevicePushStatus = async function () {

        if (!todjePushSupported() ||
            Notification.permission !== "granted") {
            return false;
        }

        const registration =
            await navigator.serviceWorker.getRegistration();

        const subscription =
            await registration?.pushManager.getSubscription();

        if (!subscription) return false;

        const result = await request("status", subscription);

        return result.enabled === true;
    };


    window.todjeEnablePush = async function () {

        if (todjeIsIOS() && !todjePushInstalled()) {
            throw new Error(
                "Install TODJE on your Home Screen to enable notifications."
            );
        }


        if (!("PushManager" in window) ||
            !("Notification" in window) ||
            !("serviceWorker" in navigator)) {
            throw new Error("Background notifications are not supported.");
        }

        const permission =
            Notification.permission === "granted"
                ? "granted"
                : await Notification.requestPermission();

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


    window.todjeTestPush = async function () {

        if (!("Notification" in window) ||
            Notification.permission !== "granted") {
            throw new Error(
                "Allow notifications on this device first."
            );
        }

        const registration =
            await navigator.serviceWorker.getRegistration();

        const subscription =
            await registration?.pushManager.getSubscription();

        if (!subscription) {
            throw new Error(
                "This device is not registered for notifications."
            );
        }

        await request("test", subscription);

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
