<?php
// settings.php - Профессиональный SaaS-конструктор
session_start();
require_once 'includes/db.php'; // ОБЯЗАТЕЛЬНО ПОДКЛЮЧАЕМ БАЗУ!

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}

$user_id = $_SESSION['user_id'];

// 1. ВЫТЯГИВАЕМ ТЕКУЩИЕ НАСТРОЙКИ СТРИМЕРА ИЗ БАЗЫ
$stmt = $pdo->prepare("SELECT game_settings FROM users WHERE id = ?");
$stmt->execute([$user_id]);
$row = $stmt->fetch(PDO::FETCH_ASSOC);

$user_settings = [];
if ($row && !empty($row['game_settings'])) {
    $user_settings = json_decode($row['game_settings'], true);
}

// Извлекаем сохраненные блоки и навыки для быстрого доступа
$saved_blocks = $user_settings['layout']['blocks'] ?? [];
$saved_skills = $user_settings['skills'] ?? [];

$gifts_json = @file_get_contents('gifts.json') ?: '[]';
$gifts = json_decode($gifts_json, true);

// Локальные картинки с твоего сервера
$gifts = [
    ['id' => 'rose', 'name' => 'Роза', 'cost' => 1, 'img' => 'img/gifts/rose.png'],
    ['id' => 'gg', 'name' => 'GG', 'cost' => 5, 'img' => 'img/gifts/GG.png'],
    ['id' => 'coffee', 'name' => 'Ожерелье дружб', 'cost' => 10, 'img' => 'img/gifts/Ожерелье дружб.png'],
    ['id' => 'doughnut', 'name' => 'Пончик', 'cost' => 30, 'img' => 'img/gifts/Пончик.png'],
    ['id' => 'dumbbell', 'name' => 'чай', 'cost' => 50, 'img' => 'img/gifts/чай.png'],
    ['id' => 'hat', 'name' => 'Кепка', 'cost' => 99, 'img' => 'img/gifts/Кепка.png'],
    ['id' => 'glasses', 'name' => 'Фанатка фестиваля', 'cost' => 199, 'img' => 'img/gifts/Фанатка фестива.png'],
    ['id' => 'corgi', 'name' => 'Боксерские перчатки', 'cost' => 299, 'img' => 'img/gifts/Боксерские перчатки.png'],
    ['id' => 'crown', 'name' => 'Весенний пикник', 'cost' => 999, 'img' => 'img/gifts/Весенний пикник.png'],
    ['id' => 'lion', 'name' => 'Лев', 'cost' => 29999, 'img' => 'img/gifts/Лев.png'],
    ['id' => 'universe', 'name' => 'Тюлени и киты', 'cost' => 34999, 'img' => 'img/gifts/Тюлени и киты.png']
];
$coin_img = 'img/gifts/coin.png';

// Все 25 навыков
$skills = [
    's_heal'      => ['name' => '❤️ +15 ХП', 'def' => 'rose'],
    's_speed'     => ['name' => '☕ Скорость', 'def' => 'coffee'],
    's_poison'    => ['name' => '☠️ Яд', 'def' => 'doughnut'],
    's_dmg'       => ['name' => '💪 +15 Урон', 'def' => 'dumbbell'],
    's_ice'       => ['name' => '❄️ Лед', 'def' => 'hat'],
    's_berserk'   => ['name' => '🔥 Берсерк', 'def' => 'hat'],
    's_armor'     => ['name' => '🛡️ Броня', 'def' => 'glasses'],
    's_vamp'      => ['name' => '🦇 Вампир', 'def' => 'corgi'],
    's_steal'     => ['name' => '💎 Кража ХП', 'def' => 'corgi'],
    's_lightning' => ['name' => '⚡ Молния', 'def' => 'crown'],
    's_angel'     => ['name' => '👼 Ангел', 'def' => 'crown'],
    's_titan'     => ['name' => '👑 ТИТАН', 'def' => 'lion'],
    's_flash'     => ['name' => '🌪️ ФЛЕШ', 'def' => 'lion'],
    's_god'       => ['name' => '⚡ БОГ АРЕНЫ', 'def' => 'universe'],
    's_lord'      => ['name' => '🌌 ВЛАСТЕЛИН', 'def' => 'universe'],
    't_speed'     => ['name' => '⏰ Скор(5м)', 'def' => 'hat'],
    't_magnet'    => ['name' => '🧲 Лут(5м)', 'def' => 'hat'],
    't_hp'        => ['name' => '❤️ +200(5м)', 'def' => 'glasses'],
    't_dmg'       => ['name' => '⚔️ Урон(5м)', 'def' => 'glasses'],
    't_vamp'      => ['name' => '🦇 АвтоВамп', 'def' => 'corgi'],
    't_regen'     => ['name' => '💖 Реген(5м)', 'def' => 'corgi'],
    't_armor'     => ['name' => '🛡️ Броня(3м)', 'def' => 'crown'],
    't_thorns'    => ['name' => '🌵 Шипы(3м)', 'def' => 'crown'],
    't_poison'    => ['name' => '☠️ Аура(3м)', 'def' => 'lion'],
    't_giant'     => ['name' => '👹 ГИГАНТ(5м)', 'def' => 'lion']
];

// Функция рендера выпадающего списка с учетом сохраненного подарка
function renderGiftSelect($inputName, $defaultId, $gifts, $saved_skills) {
    // Если в БД есть сохранение для этого навыка — берем его, иначе дефолт
    $selectedId = isset($saved_skills[$inputName]['gift_id']) ? $saved_skills[$inputName]['gift_id'] : $defaultId;
    
    $defaultGift = $gifts[0];
    foreach($gifts as $g) { if($g['id'] == $selectedId) { $defaultGift = $g; break; } }
    
    echo '<div class="custom-select">';
    echo '  <div class="select-selected"><div class="g-info"><img src="'.$defaultGift['img'].'"><span>'.$defaultGift['name'].'</span></div><div class="g-cost">'.$defaultGift['cost'].'</div></div>';
    echo '  <div class="select-items select-hide">';
    foreach($gifts as $g) { echo '<div class="select-item" data-val="'.$g['id'].'"><div class="g-info"><img src="'.$g['img'].'"><span>'.$g['name'].'</span></div><div class="g-cost">'.$g['cost'].'</div></div>'; }
    echo '  </div><input type="hidden" name="gift_'.$inputName.'" value="'.$selectedId.'" class="gift-input"></div>';
}
?>
<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>TikGames Конструктор</title>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>
    <style>
        :root { --bg: #09090b; --panel: #141417; --border: #27272a; --accent: #00f2fe; --tiktok: #ff0050; }
        * { box-sizing: border-box; font-family: 'Segoe UI', sans-serif; }
        body { background: var(--bg); color: #fff; margin: 0; padding: 20px; }
        
        .layout { display: flex; gap: 30px; max-width: 1700px; margin: 0 auto; align-items: flex-start; }
        .controls-col { flex: 1; min-width: 0; }
        .preview-col { width: 450px; position: sticky; top: 20px; }

        .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        .btn-back { background: #27272a; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: bold;}
        
        .section { background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 20px; margin-bottom: 20px; }
        .s-title { font-size: 18px; color: var(--accent); margin-top: 0; border-bottom: 1px solid var(--border); padding-bottom: 10px; margin-bottom: 15px; display: flex; justify-content: space-between; align-items: center;}
        
        /* БАЗОВЫЕ ССЫЛКИ (АРЕНА И ТОП) */
        .static-links { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px; }
        .sl-card { background: #000; border: 1px solid #333; padding: 15px; border-radius: 8px; }
        .sl-header { display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 10px; font-size: 14px;}
        .url-box { background: #111; padding: 10px; border-radius: 6px; font-family: monospace; color: #aaa; font-size: 11px; word-break: break-all; border: 1px solid #222; margin-bottom: 10px;}
        .copy-btn { background: #27272a; color: #fff; border: none; padding: 8px; border-radius: 6px; width: 100%; cursor: pointer; font-weight: bold; transition: 0.2s; }
        .copy-btn:hover { background: var(--tiktok); }

        /* ДИНАМИЧЕСКИЕ БЛОКИ */
        .dynamic-list { display: flex; flex-direction: column; gap: 15px; margin-bottom: 15px; }
        .d-block { background: #000; border: 1px dashed var(--tiktok); padding: 15px; border-radius: 8px; position: relative;}
        .d-header { display: flex; gap: 10px; margin-bottom: 10px; align-items: center;}
        .d-header input[type="text"] { flex: 1; background: #111; color: var(--tiktok); border: 1px solid #444; padding: 8px; border-radius: 4px; font-weight: bold; font-size: 14px; outline: none; }
        .d-header select { width: 120px; background: #111; color: #fff; border: 1px solid #444; padding: 8px; border-radius: 4px; outline: none; }
        .btn-del { background: #ff4444; color: #fff; border: none; padding: 8px 12px; border-radius: 4px; cursor: pointer; font-weight: bold; }
        
        .btn-add { background: rgba(255,0,80,0.1); border: 1px dashed var(--tiktok); color: var(--tiktok); padding: 15px; width: 100%; border-radius: 8px; font-size: 16px; font-weight: bold; cursor: pointer; transition: 0.2s; }
        .btn-add:hover { background: var(--tiktok); color: #fff; }

        /* НАВЫКИ */
        .skills-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
        .skill-card { background: #000; border: 1px solid #333; border-radius: 10px; padding: 12px; display: flex; flex-direction: column; gap: 8px;}
        .sc-header { display: flex; justify-content: space-between; align-items: center; font-weight: bold; font-size: 13px;}
        .area-select { width: 100%; background: #18181b; color: #fff; border: 1px solid var(--accent); padding: 8px; border-radius: 6px; font-size: 12px; outline: none; cursor: pointer;}
        
        /* КАСТОМНЫЙ СЕЛЕКТ (ДЛЯ ПОДАРКОВ) */
        .custom-select { position: relative; width: 100%; user-select: none; }
        .select-selected { background: #18181b; padding: 6px 10px; border-radius: 6px; border: 1px solid #333; cursor: pointer; display: flex; align-items: center; justify-content: space-between; }
        .select-items { position: absolute; background: #000; top: 100%; left: 0; right: 0; z-index: 99; border-radius: 6px; border: 1px solid #333; max-height: 180px; overflow-y: auto; margin-top: 4px; }
        .select-hide { display: none; }
        .select-item { padding: 6px 10px; cursor: pointer; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #222; }
        .select-item:hover { background: #222; }
        .g-info { display: flex; align-items: center; font-size: 12px; }
        .g-info img { width: 20px; height: 20px; margin-right: 8px; }
        .g-cost { font-size: 11px; color: #ffcc00; font-weight: bold; }

        .save-btn { background: var(--tiktok); border: none; color: white; padding: 18px; font-size: 18px; font-weight: bold; border-radius: 12px; cursor: pointer; width: 100%; text-transform: uppercase; margin-top: 20px; transition: 0.2s;}
        .save-btn:hover { background: #e00045; }

        /* ЭМУЛЯТОР ТЕЛЕФОНА */
        .phone-wrapper { width: 100%; aspect-ratio: 9/16; background: #050505; border: 16px solid #1a1a1a; border-radius: 40px; position: relative; box-shadow: 0 20px 50px rgba(0,0,0,0.8); overflow: hidden; }
        .phone-notch { position: absolute; top: 0; left: 50%; transform: translateX(-50%); width: 140px; height: 30px; background: #1a1a1a; border-bottom-left-radius: 15px; border-bottom-right-radius: 15px; z-index: 999;}
        
        .canvas { width: 100%; height: 100%; position: relative; }

        /* ВИДЖЕТЫ (БЛОКИ В ТЕЛЕФОНЕ) */
        .widget { position: absolute; background: rgba(0,0,0,0.85); border: 2px solid; border-radius: 8px; display: flex; flex-direction: column; overflow: hidden; resize: both; min-width: 100px; min-height: 60px;}
        .w-header { background: rgba(255,255,255,0.1); padding: 6px; font-size: 11px; font-weight: bold; text-align: center; cursor: grab; display: flex; justify-content: space-between; align-items: center; user-select: none; }
        .w-header:active { cursor: grabbing; }
        
        .w-ctrls { display: flex; gap: 2px; }
        .w-btn { background: #333; border: none; color: #fff; width: 18px; height: 18px; border-radius: 3px; cursor: pointer; font-size: 10px;}
        .w-btn:hover { background: var(--tiktok); }

        .w-content { padding: 8px; flex: 1; overflow: hidden; }
        .w-grid { display: grid; grid-template-columns: repeat(var(--cols, 2), 1fr); gap: 4px; align-content: start; }
        .w-item { display: flex; align-items: center; gap: 4px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); padding: 4px; border-radius: 4px; color: #fff; font-size: var(--fsize, 10px); white-space: nowrap; overflow: hidden; }
        .w-item img { width: 1.2em; height: 1.2em; object-fit: contain; }

        /* Специфичные виджеты */
        #w-arena { border-color: var(--accent); background: repeating-linear-gradient(45deg, #151515, #151515 15px, #1a1a1a 15px, #1a1a1a 30px); }
        .arena-player { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; }
        .a-name { font-size: var(--fsize, 14px); font-weight: bold; background: rgba(0,0,0,0.5); padding: 2px 6px; border-radius: 4px; margin-bottom: 4px; color: #fff;}
        .a-avatar { width: 3em; height: 3em; border-radius: 50%; background: var(--tiktok); border: 2px solid #fff; margin: 0 auto; }
        
        #w-top { border-color: #ffaa00; }
        .w-top-list { font-size: var(--fsize, 10px); color: #fff; display: flex; flex-direction: column; gap: 4px; }
        
        .widget-dynamic { border-color: var(--tiktok); }
    </style>
</head>
<body>

<script> 
    const giftsData = <?php echo json_encode(array_column($gifts, null, 'id')); ?>; 
    
    // Передаем сохраненные настройки из PHP в JavaScript
    const savedLayout = <?php echo json_encode($user_settings['layout'] ?? null); ?>;
    const savedSkills = <?php echo json_encode($saved_skills); ?>;

    const baseUrl = "http://76.13.131.20:3000/game.html?token=85dd1cd1cd2d8dab&nick=onyxcsgo";
</script>

<div class="layout">
    <div class="controls-col">
        <div class="header">
            <h1>⚙️ SaaS Конструктор Игры</h1>
            <a href="dashboard.php" class="btn-back">← Назад</a>
        </div>

        <?php if(isset($_GET['status']) && $_GET['status'] == 'success'): ?>
            <div style="background: rgba(0,255,0,0.1); color: #00ff00; padding: 15px; border-radius: 8px; margin-bottom: 20px; border: 1px solid #00ff00;">✅ Настройки успешно сохранены!</div>
        <?php endif; ?>

        <form action="save_settings.php" method="POST" id="config-form">
            <input type="hidden" name="layout_json" id="layout_json">

            <div class="section">
                <h2 class="s-title">🔗 1. Базовые окна (Арена и Рейтинг)</h2>
                <div class="static-links">
                    <div class="sl-card" style="border-top: 3px solid var(--accent);">
                        <div class="sl-header"><span style="color:var(--accent);">🎮 Игровая Арена (Фон)</span></div>
                        <div class="url-box" id="url-arena"></div>
                        <button type="button" class="copy-btn" onclick="copyUrl('url-arena')">📋 Копировать ссылку</button>
                    </div>
                    <div class="sl-card" style="border-top: 3px solid #ffaa00;">
                        <div class="sl-header"><span style="color:#ffaa00;">🏆 Топ Убийц (Поверх)</span></div>
                        <div class="url-box" id="url-top"></div>
                        <button type="button" class="copy-btn" onclick="copyUrl('url-top')">📋 Копировать ссылку</button>
                    </div>
                </div>
            </div>

            <div class="section">
                <h2 class="s-title">📦 2. Блоки Магазина (Создавай сколько хочешь)</h2>
                <p style="font-size:12px; color:#aaa; margin-top:0;">Нажми <b>+ Создать блок</b>. Для каждого блока можно скачать PNG скриншот без фона!</p>
                
                <div class="dynamic-list" id="dynamic-list">
                    <!-- Сюда JS будет добавлять контролы новых блоков -->
                </div>

                <button type="button" class="btn-add" onclick="createShopBlock()">➕ СОЗДАТЬ БЛОК МАГАЗИНА</button>
            </div>

            <div class="section">
                <h2 class="s-title">🎁 3. Распределение Навыков</h2>
                <p style="font-size:12px; color:#aaa; margin-top:0;">Выбери, в какой из созданных блоков закинуть каждый навык.</p>
                
                <div class="skills-grid">
                    <?php foreach($skills as $key => $s): ?>
                        <div class="skill-card">
                            <div class="sc-header"><?php echo $s['name']; ?></div>
                            <?php renderGiftSelect($key, $s['def'], $gifts, $saved_skills); ?>
                            
                            <!-- ВЫБОР БЛОКА (Значение восстановится через JS) -->
                            <select name="area_<?php echo $key; ?>" id="area_<?php echo $key; ?>" class="area-select" onchange="renderDynamicShop()">
                                <option value="hide">❌ Скрыть с экрана</option>
                            </select>
                        </div>
                    <?php endforeach; ?>
                </div>
            </div>

            <button type="button" class="save-btn" onclick="saveAndSubmit()">💾 СОХРАНИТЬ В БАЗУ</button>
        </form>
    </div>

    <!-- ПРАВАЯ КОЛОНКА (ЭМУЛЯТОР) -->
    <div class="preview-col">
        <div class="phone-wrapper">
            <div class="phone-notch"></div>
            <div class="canvas" id="canvas">

                <!-- 1. АРЕНА КАК БЛОК -->
                <div class="widget" id="w-arena" style="width: 100%; height: 50%; top: 50%; left: 0%; --fsize: 14px;">
                    <div class="w-header">
                        <span style="color:var(--accent);">🎮 АРЕНА</span>
                        <div class="w-ctrls">
                            <button type="button" class="w-btn" onclick="changeFontSize('w-arena', -1)">A-</button>
                            <button type="button" class="w-btn" onclick="changeFontSize('w-arena', 1)">A+</button>
                        </div>
                    </div>
                    <div class="w-content" style="position:relative;">
                        <div class="arena-player">
                            <div class="a-name">OnyxCSGO</div>
                            <div class="a-avatar"></div>
                        </div>
                    </div>
                </div>

                <!-- 2. ТОП 5 -->
                <div class="widget" id="w-top" style="width: 30%; height: 15%; top: 10%; left: 65%; --fsize: 10px;">
                    <div class="w-header">
                        <span style="color:#ffaa00;">🏆 ТОП-5</span>
                        <div class="w-ctrls">
                            <button type="button" class="w-btn" onclick="changeFontSize('w-top', -1)">A-</button>
                            <button type="button" class="w-btn" onclick="changeFontSize('w-top', 1)">A+</button>
                        </div>
                    </div>
                    <div class="w-content">
                        <div class="w-top-list">
                            <div>1. onyx - 15 ⚔️</div>
                            <div>2. user - 5 ⚔️</div>
                        </div>
                    </div>
                </div>

                <!-- ДИНАМИЧЕСКИЕ БЛОКИ БУДУТ ДОБАВЛЯТЬСЯ СЮДА ЧЕРЕЗ JS -->

            </div>
        </div>
    </div>
</div>

<script>
// === ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ ===
let blockCounter = 0;
let activeBlocks = []; 

// === ИНИЦИАЛИЗАЦИЯ И ВОССТАНОВЛЕНИЕ ДАННЫХ ===
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('url-arena').innerText = `${baseUrl}&view=arena`;
    document.getElementById('url-top').innerText = `${baseUrl}&view=top`;
    
    makeDraggable('w-arena');
    makeDraggable('w-top');
    initCustomSelects();

    // ВОССТАНОВЛЕНИЕ СОХРАНЕННЫХ НАСТРОЕК
    if (savedLayout && savedLayout.blocks && Object.keys(savedLayout.blocks).length > 0) {
        // Восстанавливаем блоки магазина
        for (let blockId in savedLayout.blocks) {
            let bConfig = savedLayout.blocks[blockId];
            
            // Если ID блока имеет вид 'block_5', обновляем глобальный счетчик, чтобы не было дублей
            let num = parseInt(blockId.replace('block_', ''));
            if (num > blockCounter) blockCounter = num;

            createShopBlock(bConfig.title, blockId, bConfig);
        }

        // Восстанавливаем позицию Арены и Топа
        if (savedLayout.arena) applyWidgetGeometry('w-arena', savedLayout.arena);
        if (savedLayout.top) applyWidgetGeometry('w-top', savedLayout.top);

        // Восстанавливаем выбор навыков в селектах (В какой блок они назначены)
        setTimeout(() => {
            for (let skillKey in savedSkills) {
                let sel = document.getElementById('area_' + skillKey);
                if (sel && savedSkills[skillKey].area) {
                    sel.value = savedSkills[skillKey].area;
                }
            }
            renderDynamicShop();
        }, 100);

    } else {
        // Если база пустая (первый заход), создаем дефолтный блок
        createShopBlock("🔥 МАГАЗИН (ВСЕ)");
    }
});

// === СОЗДАНИЕ ДИНАМИЧЕСКОГО БЛОКА (С ПОДДЕРЖКОЙ ВОССТАНОВЛЕНИЯ) ===
function createShopBlock(defaultName = null, forceId = null, savedGeom = null) {
    if (!forceId) blockCounter++;
    const blockId = forceId || ('block_' + blockCounter);
    const widgetId = 'w-' + blockId;
    const blockName = defaultName || `Блок ${blockCounter}`;
    
    activeBlocks.push(blockId);

    // Восстанавливаем количество колонок, если они были сохранены
    let cols1 = (savedGeom && savedGeom.cols == 1) ? 'selected' : '';
    let cols2 = (!savedGeom || savedGeom.cols == 2) ? 'selected' : '';
    let cols3 = (savedGeom && savedGeom.cols == 3) ? 'selected' : '';

    const ctrlHtml = `
        <div class="d-block" id="ctrl-${blockId}">
            <div class="d-header">
                <input type="text" id="title-${blockId}" value="${blockName}" oninput="updateBlockTitle('${blockId}')">
                <select id="cols-${blockId}" onchange="updateCols('${widgetId}', this.value)">
                    <option value="1" ${cols1}>1 Столбец</option>
                    <option value="2" ${cols2}>2 Столбца</option>
                    <option value="3" ${cols3}>3 Столбца</option>
                </select>
                <button type="button" class="btn-del" onclick="deleteShopBlock('${blockId}')">🗑️</button>
            </div>
            <button type="button" class="copy-btn" onclick="takeScreenshot('${widgetId}', '${blockId}')" style="margin-top:5px; background: linear-gradient(90deg, #ff0844, #ffb199); color: #fff; font-size: 14px; border: none; padding: 10px; border-radius: 4px; cursor: pointer; font-weight: bold; width: 100%;">📸 Скачать PNG (Без фона)</button>
        </div>
    `;
    document.getElementById('dynamic-list').insertAdjacentHTML('beforeend', ctrlHtml);

    // Вставляем дефолтную геометрию, если нет сохраненной
    let top = savedGeom ? savedGeom.y : `${10 + (blockCounter*5)}%`;
    let left = savedGeom ? savedGeom.x : `5%`;
    let width = savedGeom ? savedGeom.w : `50%`;
    let height = savedGeom ? savedGeom.h : `30%`;
    let fsize = savedGeom ? savedGeom.fs : `10px`;
    let cols = savedGeom ? savedGeom.cols : 2;

    const widgetHtml = `
        <div class="widget widget-dynamic" id="${widgetId}" style="width: ${width}; height: ${height}; top: ${top}; left: ${left}; --cols: ${cols}; --fsize: ${fsize};">
            <div class="w-header">
                <span style="color:var(--tiktok);" id="disp-title-${blockId}">${blockName}</span>
                <div class="w-ctrls">
                    <button type="button" class="w-btn" onclick="changeFontSize('${widgetId}', -1)">A-</button>
                    <button type="button" class="w-btn" onclick="changeFontSize('${widgetId}', 1)">A+</button>
                </div>
            </div>
            <div class="w-content"><div class="w-grid" id="grid-${blockId}"></div></div>
        </div>
    `;
    document.getElementById('canvas').insertAdjacentHTML('beforeend', widgetHtml);

    makeDraggable(widgetId);
    updateSkillSelectOptions();
}

function applyWidgetGeometry(id, geom) {
    const w = document.getElementById(id);
    if (!w || !geom) return;
    w.style.left = geom.x;
    w.style.top = geom.y;
    w.style.width = geom.w;
    w.style.height = geom.h;
    w.style.setProperty('--fsize', geom.fs);
}

// === УДАЛЕНИЕ БЛОКА ===
function deleteShopBlock(blockId) {
    activeBlocks = activeBlocks.filter(id => id !== blockId);
    document.getElementById('ctrl-' + blockId).remove();
    document.getElementById('w-' + blockId).remove();
    updateSkillSelectOptions();
}

// === ОБНОВЛЕНИЕ SELECT-ОВ ДЛЯ НАВЫКОВ ===
function updateSkillSelectOptions() {
    let optionsHtml = `<option value="hide">❌ Скрыть с экрана</option>`;
    
    activeBlocks.forEach(id => {
        const title = document.getElementById('title-' + id).value;
        optionsHtml += `<option value="${id}">🔲 В "${title}"</option>`;
    });

    document.querySelectorAll('.area-select').forEach(sel => {
        const currentVal = sel.value;
        sel.innerHTML = optionsHtml;
        if(activeBlocks.includes(currentVal)) {
            sel.value = currentVal;
        } else {
            sel.value = activeBlocks.length > 0 ? activeBlocks[0] : 'hide';
        }
    });
    renderDynamicShop();
}

function updateBlockTitle(blockId) {
    const newVal = document.getElementById('title-' + blockId).value;
    document.getElementById('disp-title-' + blockId).innerText = newVal;
    updateSkillSelectOptions(); 
}

function updateCols(widgetId, val) { document.getElementById(widgetId).style.setProperty('--cols', val); }

function changeFontSize(widgetId, delta) {
    const widget = document.getElementById(widgetId);
    let currentSize = parseInt(getComputedStyle(widget).getPropertyValue('--fsize')) || 10;
    let newSize = currentSize + delta;
    if(newSize >= 8 && newSize <= 28) widget.style.setProperty('--fsize', newSize + 'px');
}

// === DRAG AND DROP ===
function makeDraggable(widgetId) {
    const widget = document.getElementById(widgetId);
    const header = widget.querySelector('.w-header');
    let isDragging = false; let startX, startY, initialLeft, initialTop;

    header.addEventListener('mousedown', (e) => {
        if (e.target.tagName === 'BUTTON') return;
        isDragging = true;
        startX = e.clientX; startY = e.clientY;
        initialLeft = widget.offsetLeft; initialTop = widget.offsetTop;
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    });

    function onMouseMove(e) {
        if (!isDragging) return;
        const dx = e.clientX - startX; const dy = e.clientY - startY;
        let parent = widget.parentElement;
        let newLeft = ((initialLeft + dx) / parent.clientWidth) * 100;
        let newTop = ((initialTop + dy) / parent.clientHeight) * 100;
        if(newLeft < 0) newLeft = 0; if(newTop < 0) newTop = 0;
        if(newLeft > 95) newLeft = 95; if(newTop > 95) newTop = 95;
        widget.style.left = newLeft + '%'; widget.style.top = newTop + '%';
    }

    function onMouseUp() {
        isDragging = false;
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
    }
}

// === РАСКИДЫВАЕМ НАВЫКИ ПО БЛОКАМ В ТЕЛЕФОНЕ ===
function renderDynamicShop() {
    activeBlocks.forEach(id => {
        const grid = document.getElementById('grid-' + id);
        if(grid) grid.innerHTML = '';
    });

    document.querySelectorAll('.skill-card').forEach(card => {
        const selectArea = card.querySelector('.area-select').value;
        if(selectArea === 'hide') return;

        const giftInput = card.querySelector('.gift-input').value;
        const gift = giftsData[giftInput];
        const skillName = card.querySelector('.sc-header').innerText;

        if(gift) {
            const html = `<div class="w-item"><img src="${gift.img}"> <span>${skillName}</span></div>`;
            const targetGrid = document.getElementById('grid-' + selectArea);
            if(targetGrid) targetGrid.innerHTML += html;
        }
    });
}

function initCustomSelects() {
    document.querySelectorAll('.custom-select').forEach(sel => {
        const selected = sel.querySelector('.select-selected');
        const items = sel.querySelector('.select-items');
        const input = sel.querySelector('input[type="hidden"]');

        selected.addEventListener('click', (e) => {
            e.stopPropagation();
            closeAllSelect(this);
            items.classList.toggle('select-hide');
        });

        items.querySelectorAll('.select-item').forEach(item => {
            item.addEventListener('click', function() {
                selected.innerHTML = this.innerHTML;
                input.value = this.getAttribute('data-val');
                renderDynamicShop(); 
                selected.click();
            });
        });
    });

    function closeAllSelect(elmnt) {
        document.querySelectorAll('.select-items').forEach(items => {
            if (elmnt !== items.previousElementSibling) items.classList.add('select-hide');
        });
    }
    document.addEventListener('click', closeAllSelect);
}

function copyUrl(elementId) {
    navigator.clipboard.writeText(document.getElementById(elementId).innerText).then(() => alert("✅ Ссылка скопирована!"));
}

function takeScreenshot(widgetId, blockId) {
    const widget = document.getElementById(widgetId);
    const titleInput = document.getElementById('title-' + blockId);
    let fileName = titleInput ? titleInput.value.replace(/[^a-zа-яё0-9]/gi, '_') : 'Shop_Block';
    if (!fileName) fileName = 'Shop_Block';

    const ctrls = widget.querySelector('.w-ctrls');
    if(ctrls) ctrls.style.display = 'none';

    const originalResize = widget.style.resize;
    widget.style.resize = 'none';

    html2canvas(widget, {
        backgroundColor: null, 
        scale: 3, 
        useCORS: true 
    }).then(canvas => {
        if(ctrls) ctrls.style.display = 'flex';
        widget.style.resize = originalResize;

        let link = document.createElement('a');
        link.download = `TikGames_${fileName}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    });
}

// === СОХРАНЕНИЕ ДАННЫХ В БАЗУ ===
function saveAndSubmit() {
    const layout = {};
    const getGeom = (id) => {
        const w = document.getElementById(id);
        return {
            x: w.style.left || '0%',
            y: w.style.top || '0%',
            w: w.style.width || 'auto',
            h: w.style.height || 'auto',
            fs: getComputedStyle(w).getPropertyValue('--fsize').trim(),
            cols: getComputedStyle(w).getPropertyValue('--cols') ? getComputedStyle(w).getPropertyValue('--cols').trim() : 1,
            title: document.getElementById('title-' + id.replace('w-','')) ? document.getElementById('title-' + id.replace('w-','')).value : ''
        };
    };

    layout.arena = getGeom('w-arena');
    layout.top = getGeom('w-top');
    layout.blocks = {};
    activeBlocks.forEach(id => { layout.blocks[id] = getGeom('w-' + id); });

    document.getElementById('layout_json').value = JSON.stringify(layout);
    document.getElementById('config-form').submit();
}
</script>

</body>
</html>