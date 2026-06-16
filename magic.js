// magic.js - Модуль магии и AoE урона (БЕЗ ЛАГОВ)

function castFireball(scene, attacker, target) {
    if (attacker.isDead || target.isDead) return;

    // АНИМИРУЕМ ТОЛЬКО ОРУЖИЕ МАГА, А НЕ САМОГО ИГРОКА!
    if (attacker.weaponSprite) {
        let origX = attacker.weaponSprite.x;
        scene.tweens.add({ targets: attacker.weaponSprite, x: origX - 10, yoyo: true, duration: 100 });
    }

    // Фиксируем координаты цели на момент каста (чтобы фаербол не сломался, если цель умрет в полете)
    let tx = target.x;
    let ty = target.y;

    let fireball = scene.add.circle(attacker.x, attacker.y, 8, 0xff5500);
    scene.physics.add.existing(fireball);

    scene.tweens.add({
        targets: fireball, x: tx, y: ty, duration: 350,
        onComplete: () => {
            if (fireball) fireball.destroy();
            explodeFireball(scene, tx, ty, attacker);
        }
    });
}

function explodeFireball(scene, x, y, attacker) {
    let explosion = scene.add.circle(x, y, 70, 0xffaa00, 0.4);
    scene.tweens.add({
        targets: explosion, scale: 1.5, alpha: 0, duration: 300,
        onComplete: () => explosion.destroy()
    });

    if (!scene.globalExplosionEmitter) {
        let p = scene.add.particles('flare');
        scene.globalExplosionEmitter = p.createEmitter({
            speed: { min: 100, max: 250 }, scale: { start: 0.8, end: 0 },
            alpha: { start: 1, end: 0 }, lifespan: 400, tint: 0xff4400, blendMode: 'ADD', on: false
        });
    }
    scene.globalExplosionEmitter.explode(40, x, y);

    scene.sound.play('hit', { volume: 0.6, detune: -600 });

    const baseDamage = Phaser.Math.Between(20, 30) + attacker.attack;

    for (let nick in players) {
        let p = players[nick];
        if (p.isDead || p.nickname === attacker.nickname) continue; 

        const dist = Phaser.Math.Distance.Between(x, y, p.x, p.y);
        if (dist <= 70) { 
            p.hp -= baseDamage;

            if ((p.pClass === 'ranged' || p.pClass === 'mage') && !attacker.isDead) {
                p.targetObj = attacker;
            }

            let dmgText = scene.add.text(p.x, p.y, `-${baseDamage}`, {
                fontSize: '26px', fill: '#ff8800', fontStyle: 'bold', stroke: '#000', strokeThickness: 5
            }).setOrigin(0.5);
            scene.tweens.add({ targets: dmgText, y: p.y - 80, alpha: 0, duration: 900, onComplete: () => dmgText.destroy() });

            if (p.hp <= 0 && !p.isDead) {
                if(typeof killPlayer === 'function') killPlayer(scene, p, attacker);
            }
        }
    }
}