<?php
// save_settings.php - Обработчик сохранения настроек
require_once 'includes/db.php';
if (!isset($_SESSION['user_id'])) { header("Location: login.php"); exit; }

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $user_id = $_SESSION['user_id'];
    $layout_data = json_decode($_POST['layout_json'] ?? '{}', true);

    // ЧИТАЕМ БАЗУ ПОДАРКОВ, ЧТОБЫ УЗНАТЬ ИХ ЦЕНЫ!
    $gifts_db = json_decode(file_get_contents('gifts.json'), true);
    $costs_map = [];
    foreach($gifts_db as $g) { 
        $costs_map[$g['id']] = $g['cost']; 
    }

    $skills_keys = [
        's_heal', 's_speed', 's_poison', 's_dmg', 's_ice', 's_berserk', 's_armor', 's_vamp', 's_steal', 
        's_lightning', 's_angel', 's_titan', 's_flash', 's_god', 's_lord',
        't_speed', 't_magnet', 't_hp', 't_dmg', 't_vamp', 't_regen', 't_armor', 't_thorns', 't_poison', 't_giant'
    ];

    $skills_mapping = [];
    foreach ($skills_keys as $key) {
        $assigned_gift = $_POST['gift_' . $key] ?? 'rose';
        $assigned_area = $_POST['area_' . $key] ?? 'hide';
        
        // ВАЖНО: Достаем реальную цену подарка из базы (например, 30 для Пончика)
        $assigned_cost = $costs_map[$assigned_gift] ?? 1;

        $skills_mapping[$key] = [
            'gift_id' => $assigned_gift,
            'cost'    => $assigned_cost, // ТЕПЕРЬ ИГРА БУДЕТ ЗНАТЬ ЦЕНУ СКИЛЛА!
            'area'    => $assigned_area
        ];
    }

    $final_settings = ['updated_at' => date('Y-m-d H:i:s'), 'layout' => $layout_data, 'skills' => $skills_mapping];
    $settings_json = json_encode($final_settings, JSON_UNESCAPED_UNICODE);

    try {
        $stmt = $pdo->prepare("UPDATE users SET game_settings = ? WHERE id = ?");
        $stmt->execute([$settings_json, $user_id]);
        header("Location: dashboard.php?status=success");
        exit;
    } catch (PDOException $e) {
        die("Ошибка БД: " . $e->getMessage());
    }
}
?>