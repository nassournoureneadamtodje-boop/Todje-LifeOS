(function(){
    function applyAppearance(){
        const dark =
            localStorage.getItem("todje-appearance") === "Dark";

        document.documentElement.classList.toggle(
            "todje-dark", dark
        );

        document.documentElement.style.colorScheme =
            dark ? "dark" : "light";
    }

    applyAppearance();

    window.addEventListener("storage", applyAppearance);
})();
