(async function () {
    const endpoint = "api/sync.php";
    let version = 0;
    let csrf = "";
    let key = "";
    let pending = null;
    let busy = false;
    let conflict = false;
    let timer;

    function status(message) {
        console.log("[Todje Sync]", message);
    }

    async function flush() {
        if (busy || !pending || conflict) return;

        busy = true;
        const snapshot = pending;

        try {
            const response = await fetch(endpoint, {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrf
                },
                body: JSON.stringify({
                    version: version,
                    data: snapshot
                })
            });

            if (response.status === 409) {
                conflict = true;
                alert("Sync conflict. Your local changes are preserved.");
                return;
            }

            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }

            const result = await response.json();
            version = result.version;

            if (pending === snapshot) {
                pending = null;
            }

            localStorage.setItem(key, JSON.stringify({
                version: version,
                data: pending || snapshot,
                pending: !!pending
            }));

            status("Saved to database");

        } catch (error) {
            status(error.message);
        } finally {
            busy = false;

            if (pending && !conflict) {
                clearTimeout(timer);
                timer = setTimeout(flush, 5000);
            }
        }
    }

    try {
        const response = await fetch(endpoint, {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.status === 401) {
            location.replace("login.php");
            return;
        }

        if (!response.ok) {
            throw new Error("Database unavailable");
        }

        const result = await response.json();

        csrf = result.csrf;
        version = result.version;
        key = "todje-data:" + result.user_id;
        window.todjeCurrentUserId = result.user_id;
        window.todjeCurrentDataKey = key;

        const cached = JSON.parse(
            localStorage.getItem(key) || "null"
        );

        let initial = result.data || {
            journal: [],
            tasks: [],
            study: [],
            events: [],
            goals: []
        };

        if (cached && cached.pending) {
            initial = cached.data;
            pending = initial;

            if (cached.version !== version) {
                conflict = true;
                alert("Local changes conflict with server data. Your records are preserved.");
            }
        } else if (!result.exists && result.user_id === 1) {
            const legacy = localStorage.getItem("progressos");

            if (legacy && confirm("Import your existing Todje records into your account?")) {
                initial = JSON.parse(legacy);
                pending = initial;
            }
        }

        await window.todjeLoadPreferences();

        window.todjeInitialData = initial;

        window.todjeSyncSave = function (value) {
            pending = JSON.parse(JSON.stringify(value));

            localStorage.setItem(key, JSON.stringify({
                version: version,
                data: pending,
                pending: true
            }));

            clearTimeout(timer);
            timer = setTimeout(flush, 700);
        };

        if (pending && !conflict) {
            window.todjeSyncSave(initial);
        }

        const script = document.createElement("script");
        script.src = "assets/js/app.js?v=" + window.todjeAppVersion;
        document.body.appendChild(script);

        window.addEventListener("online", flush);

        status("Connected to database");

    } catch (error) {
        console.error(error);
        document.getElementById("content").textContent =
            "Unable to connect to Todje. Please reload.";
    }
})();
