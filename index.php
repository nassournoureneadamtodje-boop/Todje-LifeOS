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



    <link rel="stylesheet" href="assets/css/app.css?v=<?= filemtime(__DIR__ . '/assets/css/app.css') ?>">

<link rel="manifest" href="/manifest.json?v=3">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/todje-180-v3.png">
<link rel="icon" type="image/png" href="/assets/icons/todje-192-v3.png">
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

    <script src="assets/js/i18n.js?v=<?= filemtime(__DIR__ . '/assets/js/i18n.js') ?>"></script>
    <script src="assets/js/preferences.js?v=<?= filemtime(__DIR__ . '/assets/js/preferences.js') ?>"></script>
    <script src="assets/js/push.js?v=<?= filemtime(__DIR__ . '/assets/js/push.js') ?>"></script>
    <script>
window.todjeAppVersion = <?= filemtime(__DIR__ . '/assets/js/app.js') ?>;
</script>
    <script src="assets/js/sync-client.js?v=<?= filemtime(__DIR__ . '/assets/js/sync-client.js') ?>"></script>
</body>
</html>




