// visuals.js - Модуль графики арены и визуальных эффектов

let dustEmitter;

function initVisuals(scene) {
    // 1. Создаем текстуру каменного пола (темные плиты) программно, чтобы не качать картинки
    const bgGraphics = scene.make.graphics({x: 0, y: 0, add: false});
    
    // Основной фон (плита 1)
    bgGraphics.fillStyle(0x2a2a2a);
    bgGraphics.fillRect(0, 0, 100, 100);
    
    // Шахматный узор (плита 2)
    bgGraphics.fillStyle(0x202020);
    bgGraphics.fillRect(0, 0, 50, 50);
    bgGraphics.fillRect(50, 50, 50, 50);
    
    // Добавляем детали (мелкие трещины/камни)
    bgGraphics.fillStyle(0x151515);
    bgGraphics.fillRect(10, 10, 6, 6);
    bgGraphics.fillRect(75, 25, 4, 4);
    bgGraphics.fillRect(20, 80, 8, 5);
    
    // Генерируем текстуру из этого рисунка
    bgGraphics.generateTexture('stone_bg', 100, 100);
    bgGraphics.destroy();

    // Заливаем фон игры этой каменной текстурой
    let arenaBg = scene.add.tileSprite(window.innerWidth / 2, window.innerHeight / 2, window.innerWidth, window.innerHeight, 'stone_bg');
    arenaBg.setScrollFactor(0);
    arenaBg.setDepth(-10); // Убираем фон на самый задний план

    // 2. Создаем текстуру для частиц пыли
    const dustGraphics = scene.make.graphics({x: 0, y: 0, add: false});
    dustGraphics.fillStyle(0x888888, 0.4); // Полупрозрачный серый цвет
    dustGraphics.fillCircle(4, 4, 4);
    dustGraphics.generateTexture('dust', 8, 8);
    dustGraphics.destroy();

    // 3. Создаем глобальный эмиттер пыли (выключен по умолчанию, будем вызывать его вручную)
    const dustParticles = scene.add.particles('dust');
    dustParticles.setDepth(-1); // Пыль должна быть под игроками, но над полом
    
    dustEmitter = dustParticles.createEmitter({
        speed: { min: 5, max: 20 },
        angle: { min: -180, max: 0 }, // Пыль слегка поднимается вверх
        scale: { start: 1, end: 0 },
        alpha: { start: 0.5, end: 0 },
        lifespan: 400,
        on: false // Не спавнит сама по себе
    });

    // 4. РЕКЛАМНЫЙ ВОДЯНОЙ ЗНАК TIKGAMES.XYZ
    const promoText = scene.add.text(
        window.innerWidth / 2, 
        window.innerHeight - 30, 
        '🔥 Запусти свою игру для стрима на tiktokgames.xyz', 
        { 
            fontSize: '22px', 
            fill: '#ffffff', 
            fontStyle: 'bold', 
            stroke: '#ff0050', 
            strokeThickness: 5,
            fontFamily: 'sans-serif'
        }
    ).setOrigin(0.5);
    promoText.setDepth(9999); // Поверх всего

    // Анимация пульсации водяного знака
    scene.tweens.add({
        targets: promoText,
        scaleX: 1.05,
        scaleY: 1.05,
        yoyo: true,
        repeat: -1,
        duration: 1500,
        ease: 'Sine.easeInOut'
    });
}

// 5. Функция для вызова в цикле update (анимация бега)
function processPlayerMovementVisuals(scene, player) {
    if (player.isDead) return;

    // Проверяем, движется ли игрок
    if (Math.abs(player.body.velocity.x) > 0 || Math.abs(player.body.velocity.y) > 0) {
        // Спавним пыль из-под ног с небольшим шансом каждый кадр, чтобы не лагало
        if (Math.random() > 0.6) {
            let yOffset = 25 * player.scaleX; // Смещаем точку спавна к ногам
            dustEmitter.emitParticleAt(player.x, player.y + yOffset);
        }
    }
}