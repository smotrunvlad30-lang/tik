const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mysql = require('mysql2');
const { WebcastPushConnection } = require('tiktok-live-connector');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// --- 1. ПОДКЛЮЧЕНИЕ К БАЗЕ ДАННЫХ HOSTINGER (ПУЛ СОЕДИНЕНИЙ) ---
const db = mysql.createPool({
    host: '72.60.86.49', 
    user: 'u497619782_tiktokgames',
    password: 'Callofdragons123@',
    database: 'u497619782_tiktokgames',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
});

db.getConnection((err, connection) => {
    if (err) console.error('❌ Ошибка MySQL:', err.message);
    else {
        console.log('✅ База данных Hostinger подключена (Пул активен)!');
        connection.release();
    }
});

// Глобальная переменная для хранения настроек текущего стримера
let currentStreamerSettings = null;

// --- 2. ЗАЩИТА ПЛАТФОРМЫ И ЗАГРУЗКА НАСТРОЕК ---
app.get('/game.html', (req, res, next) => {
    const token = req.query.token;
    
    if (!token) {
        return res.send('<h1 style="color:red; text-align:center; margin-top:50px;">ОШИБКА: Токен не указан!</h1>');
    }

    db.query('SELECT * FROM users WHERE token = ?', [token], (err, results) => {
        if (err || results.length === 0) {
            return res.send('<h1 style="color:red; text-align:center; margin-top:50px;">ОШИБКА: Доступ закрыт. Зарегистрируйтесь на tiktokgames.xyz</h1>');
        }
        
        if (new Date() > new Date(results[0].subscription_end)) {
            return res.send('<h1 style="color:red; text-align:center; margin-top:50px;">ОШИБКА: Ваша подписка истекла! Продлите на сайте.</h1>');
        }
        
        // Читаем настройки из базы и сохраняем в память сервера
        if (results[0].game_settings) {
            try {
                currentStreamerSettings = JSON.parse(results[0].game_settings);
                console.log('⚙️ Настройки игры успешно загружены из БД');
            } catch (e) {
                console.error("❌ Ошибка чтения настроек:", e);
            }
        }

        const tiktokNick = results[0].tiktok_nick;
        startTikTokConnection(tiktokNick);

        next();
    });
});

app.use(express.static(__dirname));

// --- 3. ЛОГИКА TIKTOK (С ЗАЩИТОЙ ОТ КРАША И ОБРАБОТКОЙ ИГРОКОВ) ---
let tiktokLiveConnection = null;

function startTikTokConnection(username) {
    if (tiktokLiveConnection) {
        tiktokLiveConnection.disconnect(); 
    }

    console.log(`Подключаемся к стриму: @${username}...`);
    
    tiktokLiveConnection = new WebcastPushConnection(username);

    tiktokLiveConnection.connect().then(state => {
        console.log(`✅ Успешно подключено к стриму @${username} (Room ID: ${state.roomId})`);
    }).catch(err => {
        console.error(`❌ Стрим @${username} сейчас выключен. Ошибка:`, err.message);
    });

    // ==========================================
    // ФИКС: УБРАЛИ СПАВН ПРИ ВХОДЕ НА СТРИМ!
    // Теперь молчуны не появляются в игре.
    // ==========================================
    tiktokLiveConnection.on('member', data => {
        // Мы просто игнорируем это событие. Никакого io.emit('spawn') здесь больше нет!
    });

    // Игрок появляется ТОЛЬКО если написал сообщение
    tiktokLiveConnection.on('chat', data => {
        io.emit('spawn', { 
            nickname: data.uniqueId, 
            comment: data.comment,
            avatarBase64: data.profilePictureUrl
        });
    });

    // Игрок кинул подарок (заодно воскрешается или спавнится)
    tiktokLiveConnection.on('gift', data => {
        // Если это комбо (например, Розы) и зритель еще тыкает — ЖДЕМ КОНЦА!
        if (data.giftType === 1 && !data.repeatEnd) return; 

        io.emit('gift', {
            nickname: data.uniqueId,
            giftName: data.giftName,
            cost: data.diamondCount, 
            amount: data.repeatCount || 1 
        });
    });

    // Игрок тыкает лайки (спавнится/лечится)
    tiktokLiveConnection.on('like', data => {
        io.emit('spawn', { 
            nickname: data.uniqueId, 
            avatarBase64: data.profilePictureUrl
        });
        io.emit('like', {
            nickname: data.uniqueId,
            likeCount: data.likeCount
        });
    });
}

// Слушаем подключение браузера
io.on('connection', (socket) => {
    console.log('🎮 Браузер подключился к сокету!');
    
    // Как только игра загрузилась в браузере, сервер пушит туда настройки
    if (currentStreamerSettings) {
        socket.emit('apply_settings', currentStreamerSettings);
    }
});

// --- 4. ЗАПУСК СЕРВЕРА ---
server.listen(3000, () => {
    console.log('🚀 Сервер игры запущен на порту 3000');
});