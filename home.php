<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#f8faff">
<title>Todje</title>


<style>
*{
    box-sizing:border-box;
}

body{
    margin:0;
    background:#f8faff;
    color:#0f172a;
    font-family:Inter,-apple-system,BlinkMacSystemFont,
        "Segoe UI",sans-serif;
}

.home{
    position:relative;
    min-height:100dvh;
    overflow:hidden;
    display:flex;
    flex-direction:column;
}

header{
    position:relative;
    z-index:2;
    display:flex;
    align-items:center;
    justify-content:space-between;
    padding:28px 6%;
}

.brand{
    display:flex;
    align-items:center;
    gap:12px;
    font-size:28px;
    font-weight:750;
    letter-spacing:-1px;
}

.brand img{
    width:40px;
    height:40px;
    border-radius:10px;
}

.signin{
    color:#0f172a;
    font-size:14px;
    font-weight:600;
    text-decoration:none;
}

.hero{
    position:relative;
    z-index:2;
    flex:1;
    display:flex;
    flex-direction:column;
    align-items:center;
    justify-content:center;
    text-align:center;
    padding:40px 24px 200px;
}

.hero h1{
    font-size:clamp(48px,7vw,100px);
    letter-spacing:-.055em;
    line-height:1.06;
    margin:0;
    font-weight:750;
}

.hero h1 span{
    color:#2563eb;
}

.hero p{
    color:#64748b;
    font-size:17px;
    margin:25px 0 35px;
}

.get-started{
    display:inline-flex;
    align-items:center;
    gap:25px;
    padding:16px 30px;
    border-radius:40px;
    background:#163dba;
    color:white;
    text-decoration:none;
    font-size:15px;
    font-weight:600;
    transition:transform .2s,background .2s;
}

.get-started:hover{
    background:#2563eb;
    transform:translateY(-3px);
}

.wave{
    position:absolute;
    bottom:-40px;
    left:-50%;
    width:200%;
    height:32vh;
    pointer-events:none;
    animation:flow 9s ease-in-out infinite alternate;
}

.wave.second{
    bottom:-75px;
    opacity:.45;
    animation-duration:14s;
    animation-direction:alternate-reverse;
}

@keyframes flow{
    from{
        transform:translateX(-12%) translateY(15px);
    }
    to{
        transform:translateX(12%) translateY(-12px);
    }
}

@media(max-width:600px){
    header{
        padding:22px;
    }

    .brand{
        font-size:24px;
    }

    .brand img{
        width:34px;
        height:34px;
    }

    .hero{
        padding-bottom:150px;
    }

    .hero p{
        font-size:15px;
    }

    .wave{
        height:25vh;
    }
}

@media(prefers-reduced-motion:reduce){
    .wave{
        animation:none;
    }
}
</style>
<style>
.wave{
    animation: continuousWave 5s ease-in-out infinite alternate !important;
    animation-play-state: running !important;
    will-change: transform;
}

.wave.second{
    animation: continuousWave 8s ease-in-out infinite alternate-reverse !important;
}

@keyframes continuousWave{
    0%{
        transform: translateX(-18%) translateY(25px);
    }
    100%{
        transform: translateX(18%) translateY(-30px);
    }
}
</style>
<link rel="stylesheet" href="assets/css/auth.css?v=8"><script src="assets/js/auth-appearance.js?v=1"></script>
<link rel="manifest" href="/manifest.json?v=3">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/todje-180-v3.png">
<link rel="icon" type="image/png" href="/assets/icons/todje-192-v3.png">
</head>

<body>

<div class="home">

    <header>
        <div class="brand">
            <img src="assets/icons/icon-192.png" alt="">
            Todje
        </div>

        <a class="signin" href="login.php">
            <span data-i18n>Sign in</span> &#8599;
        </a>
    </header>

    <section class="hero">

        <h1>
            <span data-i18n style="color:inherit">Small steps.</span><br>
            <span data-i18n>Great things.</span>
        </h1>

        <p data-i18n>Make every day count.</p>

        <a class="get-started" href="login.php">
            <span data-i18n>Get started</span> <span>&#8594;</span>
        </a>

    </section>

    <svg class="wave second"
        viewBox="0 0 1000 220"
        preserveAspectRatio="none"
        aria-hidden="true">

        <path d="M0 100 Q125 0 250 100
            T500 100 T750 100 T1000 100
            V220 H0Z"
            fill="#93c5fd"/>
    </svg>

    <svg class="wave"
        viewBox="0 0 1000 220"
        preserveAspectRatio="none"
        aria-hidden="true">

        <defs>
            <linearGradient id="blue">
                <stop stop-color="#dbeafe"/>
                <stop offset=".5" stop-color="#2563eb"/>
                <stop offset="1" stop-color="#93c5fd"/>
            </linearGradient>
        </defs>

        <path d="M0 130 Q125 30 250 130
            T500 130 T750 130 T1000 130
            V220 H0Z"
            fill="url(#blue)" opacity=".65"/>

    </svg>

</div>

<script src="assets/js/i18n.js?v=4"></script>
<script src="assets/js/auth-language.js?v=1"></script>
</body>
</html>

