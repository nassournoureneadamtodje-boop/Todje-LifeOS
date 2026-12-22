(function(){

    const originals = new WeakMap();

    function translateElement(element, attribute){

        if(!originals.has(element)){
            originals.set(element,{});
        }

        const saved = originals.get(element);
        const key = attribute || "text";

        if(!(key in saved)){
            saved[key] = attribute
                ? element.getAttribute(attribute)
                : element.textContent.trim();
        }

        if(saved[key] === null) return;

        const translated = tj(saved[key]);

        if(attribute){
            element.setAttribute(attribute,translated);
        }else{
            element.textContent = translated;
        }
    }

    function applyLanguage(){

        const lang = TodjeI18n.language();

        document.documentElement.lang = lang;
        document.documentElement.dir =
            lang === "ar" ? "rtl" : "ltr";

        document.querySelectorAll("[data-i18n]")
            .forEach(element => translateElement(element));

        document.querySelectorAll("input[placeholder]")
            .forEach(element =>
                translateElement(element,"placeholder")
            );

        document.querySelectorAll(".auth-error")
            .forEach(element => translateElement(element));

        document.title = tj(
            document.body.classList.contains("login-page")
                ? "Sign in - Todje" : "Todje"
        );
    }

    const selector = document.createElement("select");

    selector.id = "todje-auth-language";

    selector.innerHTML = `
        <option value="English">English</option>
        <option value="Français">Français</option>
        <option value="العربية">العربية</option>
    `;

    selector.value =
        localStorage.getItem("todje-language") || "English";

    selector.setAttribute("aria-label","Language");

    selector.onchange = function(){
        localStorage.setItem("todje-language",this.value);
        location.reload();
    };

    document.body.appendChild(selector);

    applyLanguage();

})();
