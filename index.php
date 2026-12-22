<?php
require __DIR__.'/config/auth.php';

if (empty($_SESSION['authenticated'])) {
    header('Location: home.php');
    exit;
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#ffffff">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <title>Todje</title>
    <link rel="manifest" href="manifest.json">
    <link rel="apple-touch-icon" href="assets/icons/icon-180.png">
    <link rel="icon" href="assets/icons/icon-192.png">
    <link rel="stylesheet" href="assets/css/app.css?v=dark2027">
</head>
<body>
    <aside class="sidebar" id="sidebar">
        <div class="brand">Progress<span>OS</span></div>
        <div class="nav-label"></div>
        <nav id="navigation"></nav>
        <div class="sidebar-footer">Personal Workspace</div>
    </aside>

    <main>
        <header>
            <div class="header-left">
                <button class="menu-toggle" onclick="toggleMenu()">&#9776;</button>
                <h2 id="page-title">Dashboard</h2>
            </div>
            <div id="today"></div>
        </header>
        <section id="content"></section>
    </main>

    <script src="assets/js/i18n.js?v=14"></script>
    <script src="assets/js/preferences.js?v=1"></script>
    <script src="assets/js/push.js?v=1"></script>
    <script src="assets/js/sync-client.js?v=16"></script>
</body>
</html>




