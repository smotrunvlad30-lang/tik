<?php
// fix_db.php - Добавляем колонку для SaaS настроек
require_once 'includes/db.php'; // Убедись, что путь к твоему файлу БД правильный

try {
    // Добавляем новую колонку типа LONGTEXT (чтобы влез любой огромный JSON)
    $sql = "ALTER TABLE users ADD COLUMN game_settings LONGTEXT NULL";
    $pdo->exec($sql);
    
    echo "<h2 style='color: green;'>✅ ГОТОВО! Колонка game_settings успешно добавлена в таблицу users!</h2>";
    echo "<p>Теперь возвращайся в конструктор и нажимай 'Сохранить'.</p>";
} catch (PDOException $e) {
    echo "<h2 style='color: red;'>❌ Ошибка (возможно колонка уже существует):</h2>" . $e->getMessage();
}
?>