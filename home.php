<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#ffffff">
<title>Todje</title>

<link rel="stylesheet" href="assets/css/auth.css?v=8">
<script src="assets/js/auth-appearance.js?v=1"></script>
<link rel="manifest" href="/manifest.json?v=3">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/todje-180-v3.png">
<link rel="icon" type="image/png" href="/assets/icons/todje-192-v3.png">

<style>
* {
    box-sizing: border-box;
}

body.todje-welcome {
    margin: 0;
    background: #ffffff;
    color: #0f172a;
    font-family: Inter, -apple-system,
        BlinkMacSystemFont, "Segoe UI", sans-serif;
}

.welcome-screen {
    width: 100%;
    max-width: 440px;
    min-height: 100vh;
    min-height: 100dvh;
    margin: auto;
    display: flex;
    flex-direction: column;
    padding: 28px;
    padding-top: max(28px, env(safe-area-inset-top));
    padding-bottom: max(28px, env(safe-area-inset-bottom));
}

.welcome-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 40px 0;
}

.logo-container {
    position: relative;
    width: 108px;
    height: 108px;
    margin-bottom: 38px;
}

.logo-container img {
    position: relative;
    width: 100%;
    height: 100%;
    object-fit: contain;
    animation: logoFloat 4s ease-in-out infinite;
}

.logo-shadow {
    position: absolute;
    bottom: -16px;
    left: 24%;
    width: 52%;
    height: 10px;
    background: rgba(37,99,235,.16);
    filter: blur(7px);
    border-radius: 50%;
    animation: shadowMove 4s ease-in-out infinite;
}

.welcome-content h1 {
    margin: 0;
    font-size: clamp(30px, 8vw, 40px);
    font-weight: 750;
    letter-spacing: -.055em;
    line-height: 1.15;
}

.welcome-content h1 span {
    display: block;
    animation: reveal .9s ease both;
}

.welcome-content h1 .accent {
    color: #2563eb;
    animation-delay: .2s;
}

.welcome-content p {
    margin: 20px 0 0;
    color: #64748b;
    font-size: 15px;
    animation: reveal .9s .4s both;
}

.welcome-actions {
    display: flex;
    flex-direction: column;
    gap: 8px;
    animation: reveal .9s .6s both;
}

.welcome-actions a {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 56px;
    text-decoration: none;
    font-size: 15px;
    font-weight: 600;
    border-radius: 16px;
    transition: transform .2s, background .2s;
}

.welcome-primary {
    background: #2563eb;
    color: #ffffff;
}

.welcome-primary:hover {
    background: #1d4ed8;
}

.welcome-secondary {
    color: #2563eb;
}

.welcome-actions a:active {
    transform: scale(.97);
}

.welcome-actions a:focus-visible {
    outline: 3px solid #93c5fd;
    outline-offset: 4px;
}

@keyframes logoFloat {
    0%, 100% {
        transform: translateY(0) scale(1);
    }
    50% {
        transform: translateY(-12px) scale(1.035);
    }
}

@keyframes shadowMove {
    0%, 100% {
        transform: scale(1);
        opacity: .7;
    }
    50% {
        transform: scale(.75);
        opacity: .3;
    }
}

@keyframes reveal {
    from {
        opacity: 0;
        transform: translateY(16px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

@media (prefers-reduced-motion: reduce) {
    .welcome-screen * {
        animation: none !important;
        transition: none !important;
    }
}
</style>




<style id="todje-progress-motion">

body.todje-welcome .logo-container img {
    animation: todjeProgress 4s infinite !important;
    animation-play-state: running !important;
    transform-origin: center;
    will-change: transform;
}

@keyframes todjeProgress {
    0%, 100% {
        transform: rotate(-15deg);
    }
    50% {
        transform: rotate(15deg);
    }
}

body.todje-welcome .logo-shadow {
    animation: progressShadow 4s infinite !important;
}

@keyframes progressShadow {
    0%, 100% {
        opacity: .6;
        transform: scale(1);
    }
    50%, 75% {
        opacity: .2;
        transform: scale(.65);
    }
}

</style>


<style id="todje-logo-shadow">
body.todje-welcome .logo-container {
    width: 160px;
    height: 160px;
    margin-bottom: 28px;
}

body.todje-welcome .logo-container img {
    background: transparent !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    filter: drop-shadow(4px 12px 9px rgba(15,23,42,.30));
}

body.todje-welcome .logo-shadow {
    display: none;
}
</style>

</head>

<body class="todje-welcome">

<main class="welcome-screen">

    <section class="welcome-content">

        <div class="logo-container">
            <div class="logo-shadow" aria-hidden="true"></div>
            <img src="assets/icons/todje-transparent.png"
                 alt="Todje"
                 width="108"
                 height="108">
        </div>

        <h1>
            <span data-i18n>Master your time</span>
            <span class="accent" data-i18n>Transform your life</span>
        </h1>

        <p data-i18n>Organize your days, build lasting habits and turn your ambitions into achievements.</p>

    </section>

    <div class="welcome-actions">

        <a class="welcome-primary" href="register.php">
            <span data-i18n>Get started</span>
        </a>

        <a class="welcome-secondary" href="login.php">
            <span data-i18n>Sign in</span>
        </a>

    </div>

</main>

<script src="assets/js/i18n.js?v=4"></script>
<script src="assets/js/auth-language.js?v=1"></script>

</body>
</html>
