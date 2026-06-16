// evolution.js - Система Эволюции Игроков за убийства и Навыки

function checkEvolution(scene, player) {
    if (!player || player.isDead || player.nickname === "zombie_boss") return;

    // Эволюция 1: 3 убийства (СТАТУС: ВАМПИР)
    if (player.streak === 3 && !player.hasEvolved1) {
        player.hasEvolved1 = true;
        
        const newScale = 1.5;
        
        let targetsToScale = [player];
        if (player.maskShape) targetsToScale.push(player.maskShape);
        scene.tweens.add({ targets: targetsToScale, scaleX: newScale, scaleY: newScale, duration: 500 });
        
        // Навык и статы: Вампиризм + ХП (Увеличено в 5 раз)
        player.attack += 15;
        player.maxHp += 750; 
        player.hp = player.maxHp; 
        player.hasVampirism = true; 
        
        showFloatingText(scene, player.x, player.y - 80, "🧬 ЭВОЛЮЦИЯ I: ВАМПИР!", '#00ffff');
        addEvolutionAura(scene, player, 0x00ffff); 
        
        if (scene.sound.get('coin')) scene.sound.play('coin', { volume: 0.8, detune: 300 });
    }

    // Эволюция 2: 7 убийств (СТАТУС: ТИТАН)
    if (player.streak === 7 && !player.hasEvolved2) {
        player.hasEvolved2 = true;
        
        const newScale = 2.2;
        
        let targetsToScale = [player];
        if (player.maskShape) targetsToScale.push(player.maskShape);
        scene.tweens.add({ targets: targetsToScale, scaleX: newScale, scaleY: newScale, duration: 500 });
        
        // Навык и статы: Регенерация + ХП (Увеличено в 5 раз)
        player.attack += 25;
        player.maxHp += 1500; 
        player.hp = player.maxHp; 
        
        // Уникальный навык Титана: Мощная пассивная регенерация (каждые 2 секунды)
        player.regenTimer = setInterval(() => {
            if (!player || player.isDead) {
                clearInterval(player.regenTimer);
                return;
            }
            if (player.hp < player.maxHp) {
                // Подняли реген до 50 ХП
                player.hp = Phaser.Math.Clamp(player.hp + 50, 0, player.maxHp);
                showFloatingText(scene, player.x, player.y - 40, "+50", '#00ff00');
            }
        }, 2000);
        
        showFloatingText(scene, player.x, player.y - 100, "🔥 МЕГА ЭВОЛЮЦИЯ: ТИТАН!", '#ff00ff');
        addEvolutionAura(scene, player, 0xff00ff); 
        
        scene.cameras.main.shake(300, 0.015);
        if (scene.sound.get('hit')) scene.sound.play('hit', { volume: 0.8, detune: -400 });
    }
}

function addEvolutionAura(scene, player, colorHex) {
    if (player.evoEmitter) {
        player.evoEmitter.stop();
    }
    
    let auraParticles = scene.add.particles('flare');
    player.evoEmitter = auraParticles.createEmitter({
        speed: 25,
        scale: { start: 1 * player.scaleX, end: 0 },
        alpha: { start: 0.6, end: 0 },
        blendMode: 'ADD',
        lifespan: 800,
        quantity: 1,
        frequency: 150,
        tint: colorHex
    });
    player.evoEmitter.startFollow(player);
}