(function(){

    const endpoint = "api/preferences.php";

    const mappings = {
        language: {
            key: "todje-language",
            values: {
                en: "English",
                fr: "Français",
                ar: "العربية"
            }
        },
        appearance: {
            key: "todje-appearance",
            values: {
                light: "Light",
                dark: "Dark"
            }
        },
        time_format: {
            key: "todje-time-format",
            values: {
                "12": "12-hour",
                "24": "24-hour"
            }
        },
        reminder_minutes: {
            key: "todje-reminder-minutes",
            values: {
                "0": "0",
                "5": "5",
                "10": "10",
                "15": "15",
                "30": "30",
                "60": "60",
                "300": "300",
                "480": "480",
                "600": "600",
                "1440": "1440"
            }
        }
    };

    let csrf = "";
    let previous = {};
    let ready = false;
    let busy = false;

    function readLocal(){

        const result = {};

        for(const [field,mapping] of Object.entries(mappings)){

            const value = localStorage.getItem(mapping.key);

            const entry = Object.entries(mapping.values)
                .find(([k,v]) => v === value);

            if(!entry) continue;

            result[field] =
                ["notifications","reminder_minutes"].includes(field)
                    ? Number(entry[0])
                    : entry[0];
        }

        return result;
    }

    async function savePreferences(){

        if(!ready || busy) return;

        const current = readLocal();
        const changes = {};

        for(const key of Object.keys(current)){
            if(current[key] !== previous[key]){
                changes[key] = current[key];
            }
        }

        if(!Object.keys(changes).length) return;

        busy = true;

        try{

            const response = await fetch(endpoint,{
                method:"POST",
                credentials:"same-origin",
                headers:{
                    "Content-Type":"application/json",
                    "X-CSRF-Token":csrf
                },
                body:JSON.stringify(changes)
            });

            if(!response.ok){
                throw new Error("Preferences sync failed");
            }

            Object.assign(previous,changes);

            console.log("[Todje] Preferences synchronized");

        }catch(error){
            console.error(error);
        }finally{
            busy = false;
        }
    }

    window.todjeLoadPreferences = async function(){

        const response = await fetch(endpoint,{
            credentials:"same-origin",
            cache:"no-store"
        });

        if(!response.ok){
            throw new Error("Preferences unavailable");
        }

        const result = await response.json();

        csrf = result.csrf;

        const preferences = result.preferences;

        if(!preferences){
            throw new Error("Preferences record missing");
        }

        for(const [field,mapping] of Object.entries(mappings)){

            const value = mapping.values[preferences[field]];

            if(value === undefined) continue;

            if(Number(preferences.initialized) === 1 ||
                localStorage.getItem(mapping.key) === null){

                localStorage.setItem(mapping.key,value);
            }

            previous[field] =
                ["notifications","reminder_minutes"].includes(field)
                    ? Number(preferences[field])
                    : String(preferences[field]);
        }

        ready = true;

        await savePreferences();
    };

    window.todjeSavePreferences = savePreferences;

    setInterval(savePreferences,1000);

    window.addEventListener("online",savePreferences);

})();
