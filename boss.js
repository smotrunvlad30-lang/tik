// boss.js - Умный ИИ для Зомби-Босса

function processBossLogic(scene, boss) {
    if (!boss || boss.isDead) return;

    // 1. Инициализация переменных босса (если их еще нет)
    if (boss.isEnraged === undefined) {
        boss.isEnraged = false;
        boss.lastAoeTime = 0;
    }

    // 2. Переход в Фазу Ярости (ХП меньше 50%)
    if (!boss.isEnraged && boss.hp <= boss.maxHp / 2) {
        boss.isEnraged = true;
        boss.speed = 240; // Босс сильно ускоряется
        
        // Визуальные изменения: Босс краснеет
        if (boss.list && boss.list[0]) {
            boss.list[0].setTint(0xff0000); // Красим аватарку
        } else {
            boss.setTint(0xff0000);
        }
        
        // Эпичная тряска экрана от рева босса
        scene.cameras.main.shake(500, 0.02); 
        showFloatingText(scene, boss.x, boss.y - 80, "🔥 ЯРОСТЬ!", '#ff0000');
    }

    // 3. Логика АОЕ-атаки (Крутилка) - происходит только в фазе ярости каждые 4 секунды
    if (boss.isEnraged && scene.time.now > boss.lastAoeTime + 4000) {
        boss.lastAoeTime = scene.time.now;
        
        // Босс останавливается на долю секунды для замаха
        boss.body.setVelocity(0, 0);
        
        // Анимация вращения босса вокруг своей оси
        scene.tweens.add({
            targets: boss,
            angle: 360,
            duration: 400,
            onComplete: () => {
                boss.angle = 0;
                executeBossAoe(scene, boss);
            }
        });
    }
}

function executeBossAoe(scene, boss) {
    // Визуальная волна от кругового удара
    let slash = scene.add.circle(boss.x, boss.y, 120, 0xff0000, 0.4);
    scene.tweens.add({
        targets: slash,
        scale: 1.2,
        alpha: 0,
        duration: 300,
        onComplete: () => slash.destroy()
    });

    // Тяжелый звук удара
    if (scene.sound.get('hit')) {
        scene.sound.play('hit', { volume: 0.8, detune: -500 });
    }

    // Урон и отбрасывание (Knockback) всем в радиусе 120 пикселей
    const aoeDamage = 35 + boss.attack;
    
    for (let nick in players) {
        let p = players[nick];
        if (p.isDead || p.nickname === "zombie_boss") continue;

        const dist = Phaser.Math.Distance.Between(boss.x, boss.y, p.x, p.y);
        if (dist <= 120) {
            p.hp -= aoeDamage;
            showFloatingText(scene, p.x, p.y, `-${aoeDamage}`, '#ff0000');
            
            // Физика отбрасывания: раскидываем игроков в стороны от босса
            let angle = Phaser.Math.Angle.Between(boss.x, boss.y, p.x, p.y);
            p.body.setVelocity(Math.cos(angle) * 500, Math.sin(angle) * 500);
            
            // Добавляем микро-стан (запрет на атаку на 1 секунду)
            p.lastAttackTime = scene.time.now + 1000;
            
            if (p.hp <= 0) {
                if(typeof killPlayer === 'function') killPlayer(scene, p, boss);
            }
        }
    }
}