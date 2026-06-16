<?php
// Подключаем базу данных (если нужно будет выводить динамическую стату на главную)
require_once 'includes/db.php';
?>
<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>TikGames | Интерактивные игры для TikTok Live</title>
    <!-- ПОДКЛЮЧАЕМ ВНЕШНИЕ СТИЛИ -->
    <link rel="stylesheet" href="css/global.css">
    <style>
        /* Стили специфичные ТОЛЬКО для главной страницы можно оставить тут или вынести в landing.css */
        header { display: flex; justify-content: space-between; align-items: center; padding: 20px 5%; background: rgba(9, 9, 11, 0.8); backdrop-filter: blur(10px); border-bottom: 1px solid var(--glass-border); position: sticky; top: 0; z-index: 100; }
        .hero { text-align: center; padding: 120px 20px; max-width: 900px; margin: 0 auto; }
        .hero h1 { font-size: 64px; font-weight: 900; margin-bottom: 20px; }
        .hero h1 span { background: linear-gradient(90deg, var(--tiktok-cyan), var(--tiktok-pink)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .hero p { font-size: 20px; color: var(--text-muted); margin-bottom: 40px; }
    </style>
</head>
<body>

    <div class="glow-circle glow-cyan"></div>
    <div class="glow-circle glow-pink"></div>

    <header>
        <a href="index.php" class="logo">TikGames</a>
        <a href="login.php" class="btn-login">Войти в панель</a>
    </header>

    <section class="hero">
        <h1>Взорви свой TikTok Live и <span>умножь донаты x5</span></h1>
        <p>Готовые интерактивные игры для твоих стримов. Зрители управляют игрой через лайки, комменты и подарки. Подключается к OBS за 1 минуту.</p>
        <a href="login.php" class="btn-primary">Попробовать бесплатно</a>
    </section>

    <!-- Подключаем внешние скрипты -->
    <script src="js/main.js"></script>
</body>
</html>