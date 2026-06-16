<?php
// Здесь должен быть твой PHP-код сессий и подключения к БД (если он у тебя есть в оригинале)
// session_start();
?>
<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>TikGames - Панель</title>
    <style>
        body { margin: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #0d0d12; color: #fff; display: flex; height: 100vh; overflow: hidden; }
        
        /* Боковая панель */
        .sidebar { width: 250px; background-color: #121218; border-right: 1px solid #222; display: flex; flex-direction: column; padding: 20px 0; }
        .logo { font-size: 26px; font-weight: bold; text-align: center; margin-bottom: 40px; background: linear-gradient(45deg, #ff0050, #00f2fe); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .nav-link { display: flex; align-items: center; padding: 15px 25px; color: #aaa; text-decoration: none; font-size: 15px; font-weight: 500; transition: 0.3s; margin: 5px 10px; border-radius: 8px; }
        .nav-link:hover, .nav-link.active { color: #fff; background-color: rgba(255, 0, 80, 0.15); border-left: 4px solid #ff0050; }
        .logout { margin-top: auto; color: #ff4444; }
        .logout:hover { background-color: rgba(255, 68, 68, 0.1); border-left: 4px solid #ff4444; }
        
        /* Главная часть */
        .main-content { flex-grow: 1; padding: 40px 60px; overflow-y: auto; }
        .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 40px; }
        .header h1 { margin: 0; font-size: 28px; }
        .user-info { display: flex; align-items: center; gap: 15px; font-size: 14px; color: #ccc; }
        .avatar { width: 45px; height: 45px; border-radius: 50%; background: linear-gradient(45deg, #00f2fe, #ff0050); }
        
        /* Карточка игры */
        .card { background-color: #15151a; border: 1px solid #2a2a35; border-radius: 12px; padding: 30px; max-width: 800px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
        .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 25px; }
        .card-title { font-size: 22px; font-weight: bold; margin: 0; display: flex; align-items: center; gap: 10px; }
        
        /* Кнопки и статусы */
        .badge-active { background-color: rgba(0, 255, 100, 0.1); color: #00ff66; padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: bold; border: 1px solid rgba(0, 255, 100, 0.3); text-transform: uppercase; }
        
        /* НОВАЯ КНОПКА НАСТРОЕК */
        .btn-settings { background: #ff0050; color: white; padding: 8px 18px; border-radius: 6px; text-decoration: none; font-size: 14px; font-weight: bold; transition: 0.3s; display: inline-block; margin-left: 15px; border: none; cursor: pointer; box-shadow: 0 4px 15px rgba(255, 0, 80, 0.4); }
        .btn-settings:hover { background: #e00045; transform: translateY(-2px); }
        
        /* Ссылки */
        .links-group p { color: #aaa; font-size: 14px; margin-bottom: 25px; }
        .link-box { margin-bottom: 30px; }
        .link-title { font-size: 15px; font-weight: bold; margin-bottom: 12px; color: #fff; display: flex; align-items: center; }
        .link-title span { font-size: 12px; color: #666; font-weight: normal; margin-left: 15px; }
        .link-url { background: #0f0f13; border: 1px dashed #444; border-radius: 8px; padding: 18px; font-family: monospace; font-size: 14px; word-break: break-all; margin-top: 5px; text-align: center; }
        
        /* Выпадающий список (Донаты) */
        .settings-row { background: #1a1a22; padding: 15px; border-radius: 8px; margin-bottom: 15px; border: 1px solid #333; }
        .settings-row label { display: block; font-size: 13px; color: #aaa; margin-bottom: 10px; }
        .settings-row select { width: 100%; background: #0f0f13; color: white; border: 1px solid #444; padding: 10px; border-radius: 5px; outline: none; font-size: 14px; }
        
        /* Футер токена */
        .token-footer { text-align: center; margin-top: 40px; font-size: 14px; color: #666; border-top: 1px solid #222; padding-top: 25px; }
        .token-footer span { color: #ccc; font-family: monospace; font-weight: bold; }
    </style>
</head>
<body>

    <div class="sidebar">
        <div>
            <div class="logo">TikGames</div>
            <a href="#" class="nav-link active">🎮 Мои игры</a>
            <a href="#" class="nav-link">💳 Подписка (PRO)</a>
        </div>
        <a href="#" class="nav-link logout">🚪 Выйти</a>
    </div>

    <div class="main-content">
        <div class="header">
            <h1>Добро пожаловать, @onyxcsgo! 👋</h1>
            <div class="user-info">
                <span>Подписка до: 14.06.2030</span>
                <div class="avatar"></div>
            </div>
        </div>

        <div class="card">
            <div class="card-header">
                <h2 class="card-title">🔥 RPG Арена</h2>
                <div>
                    <span class="badge-active">Активно</span>
                    <a href="settings.php?game=arena" class="btn-settings">⚙️ Настроить</a>
                </div>
            </div>

            <div class="links-group">
                <p>Скопируй эти 3 ссылки в TikTok Studio как отдельные источники "Ссылка":</p>

                <div class="link-box">
                    <div class="link-title">🎮 1. Арена (Фон) <span>Разрешение: 1080 x 1920</span></div>
                    <div class="link-url" style="border-color: #00f2fe; color: #00f2fe;">http://76.13.131.20:3000/game.html?token=85dd1cd1cd2d8dab&nick=onyxcsgo&view=arena</div>
                </div>

                <div class="link-box">
                    <div class="link-title">💎 2. Магазин Богов (Донаты)</div>
                    <div class="settings-row">
                        <label>Настроить отображение магазина (в столбик или в ряд):</label>
                        <select>
                            <option>1 столбик (Узкий)</option>
                            <option>2 столбика</option>
                            <option selected>3 столбика в ряд (Широкий)</option>
                        </select>
                    </div>
                    <div class="link-title" style="margin-top: 15px;"><span>Разрешение: 750 x 300 (Включить прозрачность)</span></div>
                    <div class="link-url" style="border-color: #ff0050; color: #ff0050;">http://76.13.131.20:3000/game.html?token=85dd1cd1cd2d8dab&nick=onyxcsgo&view=shop&cols=3</div>
                </div>

                <div class="link-box">
                    <div class="link-title">🏆 3. Топ-5 Убийц (Рейтинг) <span>Разрешение: 250 x 300 (Включить прозрачность)</span></div>
                    <div class="link-url" style="border-color: #ffaa00; color: #ffaa00;">http://76.13.131.20:3000/game.html?token=85dd1cd1cd2d8dab&nick=onyxcsgo&view=top</div>
                </div>
            </div>
            
            <div class="token-footer">
                Твой секретный токен: <span>85dd1cd1cd2d8dab</span>
            </div>
        </div>
    </div>

</body>
</html>