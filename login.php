<?php
// Подключаем базу данных
require_once 'includes/db.php';

// Если юзер уже вошел в аккаунт, сразу кидаем его в Дашборд
if (isset($_SESSION['user_id'])) {
    header("Location: dashboard.php");
    exit;
}

$error = '';

// Обработка данных, когда человек нажимает кнопку "Войти" или "Зарегистрироваться"
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';
    $email = trim($_POST['email'] ?? '');
    $password = $_POST['password'] ?? '';

    // === РЕГИСТРАЦИЯ ===
    if ($action === 'register') {
        $tiktok = trim($_POST['tiktok_nick'] ?? '');
        
        if ($email && $password && $tiktok) {
            // Надежно шифруем пароль
            $hash = password_hash($password, PASSWORD_DEFAULT);
            // Генерируем уникальный токен из 16 символов для OBS ссылки
            $token = bin2hex(random_bytes(8)); 
            
            try {
                $stmt = $pdo->prepare("INSERT INTO users (tiktok_nick, email, password_hash, token) VALUES (?, ?, ?, ?)");
                $stmt->execute([$tiktok, $email, $hash, $token]);
                
                // Успешная рега! Сразу записываем в сессию и пускаем в кабинет
                $_SESSION['user_id'] = $pdo->lastInsertId();
                $_SESSION['tiktok'] = $tiktok;
                header("Location: dashboard.php");
                exit;
            } catch (PDOException $e) {
                $error = "Этот Email или TikTok ник уже занят!";
            }
        } else {
            $error = "Заполните все поля!";
        }
    } 
    
    // === ВХОД В АККАУНТ ===
    elseif ($action === 'login') {
        if ($email && $password) {
            $stmt = $pdo->prepare("SELECT * FROM users WHERE email = ?");
            $stmt->execute([$email]);
            $user = $stmt->fetch(PDO::FETCH_ASSOC);

            // Проверяем, есть ли юзер и совпадает ли зашифрованный пароль
            if ($user && password_verify($password, $user['password_hash'])) {
                $_SESSION['user_id'] = $user['id'];
                $_SESSION['tiktok'] = $user['tiktok_nick'];
                header("Location: dashboard.php");
                exit;
            } else {
                $error = "Неверный Email или пароль!";
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Вход | TikGames SaaS</title>
    <link rel="stylesheet" href="css/global.css">
    <link rel="stylesheet" href="css/auth.css">
</head>
<body>

    <div class="glow-circle glow-cyan"></div>
    <div class="glow-circle glow-pink"></div>

    <a href="index.php" class="back-home">← На главную</a>

    <div class="auth-wrapper">
        <div class="auth-container">
            <div class="logo" style="text-align: center; margin-bottom: 5px;">TikGames</div>
            
            <?php if ($error): ?>
                <div class="error-msg"><?= htmlspecialchars($error) ?></div>
            <?php endif; ?>

            <div id="login-box">
                <div class="subtitle">Вход в панель стримера</div>
                <form method="POST" action="login.php">
                    <input type="hidden" name="action" value="login">
                    <div class="form-group">
                        <label>Email</label>
                        <input type="email" name="email" placeholder="streamer@mail.com" required>
                    </div>
                    <div class="form-group">
                        <label>Пароль</label>
                        <input type="password" name="password" placeholder="••••••••" required>
                    </div>
                    <button type="submit" class="btn-submit">Войти</button>
                </form>
                <div class="toggle-text">
                    Нет аккаунта? <span onclick="toggleAuth('register')">Создать →</span>
                </div>
            </div>

            <div id="register-box">
                <div class="subtitle">Начни зарабатывать больше</div>
                <form method="POST" action="login.php">
                    <input type="hidden" name="action" value="register">
                    <div class="form-group">
                        <label>TikTok Ник (без @)</label>
                        <input type="text" name="tiktok_nick" placeholder="reznikbtw_" required>
                    </div>
                    <div class="form-group">
                        <label>Email</label>
                        <input type="email" name="email" placeholder="streamer@mail.com" required>
                    </div>
                    <div class="form-group">
                        <label>Придумайте пароль</label>
                        <input type="password" name="password" placeholder="••••••••" required>
                    </div>
                    <button type="submit" class="btn-submit">Начать 3 дня бесплатно</button>
                </form>
                <div class="toggle-text">
                    Уже есть аккаунт? <span onclick="toggleAuth('login')">← Войти</span>
                </div>
            </div>

        </div>
    </div>

    <script>
        function toggleAuth(type) {
            if (type === 'register') {
                document.getElementById('login-box').style.display = 'none';
                document.getElementById('register-box').style.display = 'block';
            } else {
                document.getElementById('login-box').style.display = 'block';
                document.getElementById('register-box').style.display = 'none';
            }
        }
    </script>
</body>
</html>