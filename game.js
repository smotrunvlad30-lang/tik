// game.js - Основной игровой цикл и обработчик событий (SaaS Edition + БЕЗ БОССА)
const config = {
    type: Phaser.AUTO,
    width: window.innerWidth,
    height: window.innerHeight,
    physics: { default: 'arcade', arcade: { debug: false } },
    fps: { target: 60, forceSetTimeOut: true }, 
    scene: { preload: preload, create: create, update: update }
};

const game = new Phaser.Game(config);
let players = {}; 
let eventLog;
let bloodParticles; 
let playerGroup;

// Глобальная переменная для хранения настроек
window.streamerSettings = null; 

function preload() {
    this.load.audio('hit', 'hit.mp3');
    this.load.audio('death', 'death.mp3');
    this.load.audio('coin', 'coin.mp3');
}

function create() {
    this.game.events.removeAllListeners('blur');
    this.game.events.removeAllListeners('hidden');

    eventLog = document.getElementById('event-log');
    const socket = io('http://76.13.131.20:3000');

    socket.on('apply_settings', (settings) => {
        window.streamerSettings = settings;
        console.log('⚙️ Настройки стримера применены:', settings);
    });

    if (typeof initVisuals === 'function') initVisuals(this);

    playerGroup = this.physics.add.group();
    this.physics.add.collider(playerGroup, playerGroup);

    const flareGraphics = this.make.graphics({x: 0, y: 0, add: false});
    flareGraphics.fillStyle(0xffffff); flareGraphics.fillCircle(5, 5, 5);
    flareGraphics.generateTexture('flare', 10, 10); flareGraphics.destroy();

    bloodParticles = this.add.particles('flare');
    this.globalBloodEmitter = bloodParticles.createEmitter({
        speed: { min: 50, max: 150 }, scale: { start: 0.5, end: 0 },
        alpha: { start: 1, end: 0 }, lifespan: 400, tint: 0xff0000, blendMode: 'ADD', on: false
    });

    this.input.on('pointerdown', () => {
        if (this.sound.context.state === 'suspended') this.sound.context.resume();
    });

    socket.on('init_state', (state) => {
        for (let nick in state) spawnOrRevivePlayer(this, nick, state[nick].color, state[nick].avatarBase64);
    });
    
    socket.on('spawn', (data) => spawnOrRevivePlayer(this, data.nickname, data.color, data.avatarBase64));
    
    socket.on('attack_command', (data) => {
        const attacker = players[data.attacker]; const target = players[data.target];
        if (attacker && target && attacker !== target && !attacker.isDead && !target.isDead) attacker.targetObj = target;
    });

    socket.on('like', (data) => {
        spawnOrRevivePlayer(this, data.nickname, null, data.avatarBase64);
        let p = players[data.nickname];
        
        if (p && !p.isDead) {
            p.maxHp += data.likeCount; 
            p.hp += data.likeCount;    
            
            let t = this.add.text(p.x, p.y - 30, `+${data.likeCount} ❤️`, { 
                fontSize: '22px', fill: '#ff0050', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 3 
            }).setOrigin(0.5);
            
            this.tweens.add({targets: t, y: p.y - 70, alpha: 0, duration: 1000, onComplete: ()=>t.destroy()});
        }
    });

    socket.on('gift', (data) => {
        spawnOrRevivePlayer(this, data.nickname, null, null);
        let p = players[data.nickname];
        if (p) {
            if (typeof processEconomyGift === 'function') processEconomyGift(this, p, data.cost, data.amount);
            eventLog.innerText = `🎁 ${data.nickname}: ${data.giftName} (x${data.amount})!`;
            
            let now = Date.now();
            if (!this.lastCoinSound || now > this.lastCoinSound + 200) {
                if (this.sound.get('coin')) this.sound.play('coin', { volume: 0.5 });
                this.lastCoinSound = now;
            }
        }
    });

    this.time.addEvent({ delay: 1000, callback: updateLeaderboard, callbackScope: this, loop: true });
}

function update() {
    for (let nick in players) {
        try {
            let p = players[nick];
            if (p.isDead) continue; 

            p.setDepth(p.y);
            if (p.maskShape) { p.maskShape.x = p.x; p.maskShape.y = p.y; }

            if (typeof processPlayerMovementVisuals === 'function') processPlayerMovementVisuals(this, p);
            if (typeof checkLootCollisions === 'function') checkLootCollisions(this, p);

            if (this.time.now > p.lastTickTime + 1000) {
                p.lastTickTime = this.time.now;
                let now = Date.now();
                if (p.timedBuffs) {
                    if (p.timedBuffs.regen > now && p.hp < p.maxHp) {
                        p.hp = Phaser.Math.Clamp(p.hp + 10, 0, p.maxHp);
                        let t = this.add.text(p.x, p.y - 30, "+10 💖", { fontSize: '18px', fill: '#00ff00', fontStyle: 'bold', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
                        this.tweens.add({targets: t, y: p.y - 60, alpha: 0, duration: 800, onComplete: ()=>t.destroy()});
                    }
                    if (p.timedBuffs.poisonAura > now) {
                        let aura = this.add.circle(p.x, p.y, 80, 0x00ff00, 0.15);
                        this.tweens.add({targets: aura, alpha: 0, duration: 500, onComplete: ()=>aura.destroy()});
                        for (let otherNick in players) {
                            let other = players[otherNick];
                            if (!other.isDead && other.nickname !== p.nickname && Phaser.Math.Distance.Between(p.x, p.y, other.x, other.y) < 80) {
                                other.hp -= 15;
                                let t = this.add.text(other.x, other.y, "-15 ☠️", { fontSize: '18px', fill: '#00ff00', fontStyle: 'bold', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
                                this.tweens.add({targets: t, y: other.y - 60, alpha: 0, duration: 800, onComplete: ()=>t.destroy()});
                                if (other.hp <= 0) killPlayer(this, other, p);
                            }
                        }
                    }
                }
            }

            if (!p.targetObj || p.targetObj.isDead) {
                p.targetObj = null;
                let enemies = [];
                for (let otherNick in players) {
                    let other = players[otherNick];
                    if (!other.isDead && other.nickname !== p.nickname) enemies.push(other);
                }
                if (enemies.length > 0) p.targetObj = Phaser.Utils.Array.GetRandom(enemies);
            }

            if (p.targetObj) {
                const distance = Phaser.Math.Distance.Between(p.x, p.y, p.targetObj.x, p.targetObj.y);
                let angle = Phaser.Math.Angle.Between(p.x, p.y, p.targetObj.x, p.targetObj.y);
                p.rotation = angle; 

                let canAttack = false;

                if (p.pClass === 'ranged' || p.pClass === 'mage') {
                    const optimalMax = 250 * p.scaleX; const optimalMin = 150 * p.scaleX;
                    if (distance > optimalMax && distance > 5) {
                        this.physics.moveToObject(p, p.targetObj, p.speed);
                    } else if (distance < optimalMin && distance > 5) {
                        const fleeAngle = angle + Math.PI; 
                        p.body.setVelocity(Math.cos(fleeAngle) * p.speed, Math.sin(fleeAngle) * p.speed);
                        canAttack = true; 
                    } else {
                        p.body.setVelocity(0, 0); canAttack = true;
                    }
                } else {
                    const attackRange = 60 * p.scaleX;
                    if (distance > attackRange && distance > 5) {
                        this.physics.moveToObject(p, p.targetObj, p.speed);
                    } else {
                        p.body.setVelocity(0, 0); canAttack = true;
                    }
                }

                if (canAttack && this.time.now > p.lastAttackTime + 1000) {
                    p.lastAttackTime = this.time.now;
                    
                    if (p.pClass === 'mage') {
                        if (typeof castFireball === 'function') castFireball(this, p, p.targetObj);
                    } else if (p.pClass === 'ranged') {
                        if (p.weaponSprite) {
                            let origX = p.weaponSprite.x;
                            this.tweens.add({ targets: p.weaponSprite, x: origX + 10, yoyo: true, duration: 100 });
                        }
                        let tx = p.targetObj.x; let ty = p.targetObj.y;
                        let arrow = this.add.rectangle(p.x, p.y, 20, 3, 0xffffff); arrow.rotation = angle;
                        this.tweens.add({
                            targets: arrow, x: tx, y: ty, duration: 250,
                            onComplete: () => {
                                if (arrow) arrow.destroy();
                                if (p.targetObj && !p.targetObj.isDead) dealDamage(this, p, p.targetObj);
                            }
                        });
                    } else {
                        if (p.weaponSprite) {
                            let origX = p.weaponSprite.x;
                            this.tweens.add({ targets: p.weaponSprite, x: origX + 15, yoyo: true, duration: 100 });
                        }
                        dealDamage(this, p, p.targetObj);
                    }
                }
            } else {
                // Если нет цели (например, один игрок на арене), он блуждает, а не стоит на месте
                if (this.time.now > p.ai.nextMoveTime) {
                    p.body.setVelocity(Phaser.Math.Between(-p.speed, p.speed), Phaser.Math.Between(-p.speed, p.speed));
                    p.ai.nextMoveTime = this.time.now + Phaser.Math.Between(1000, 3000);
                }
            }

            // --- ЛОГИКА АНТИ-УГОЛ (ЗАЩИТА ОТ ЗАСТРЕВАНИЯ) ---
            const margin = 60; // Отступ от края экрана
            const gameWidth = this.scale.width;
            const gameHeight = this.scale.height;

            // Если игрок подошел слишком близко к левому или правому краю - толкаем обратно
            if (p.x < margin) {
                p.body.setVelocityX(Math.abs(p.body.velocity.x) || p.speed); 
            } else if (p.x > gameWidth - margin) {
                p.body.setVelocityX(-Math.abs(p.body.velocity.x) || -p.speed); 
            }

            // Если игрок подошел слишком близко к верхнему или нижнему краю - толкаем обратно
            if (p.y < margin) {
                p.body.setVelocityY(Math.abs(p.body.velocity.y) || p.speed); 
            } else if (p.y > gameHeight - margin) {
                p.body.setVelocityY(-Math.abs(p.body.velocity.y) || -p.speed); 
            }
            
            // Защита от кучи-малы (если толкается в толпе и скорость почти нулевая)
            if (Math.abs(p.body.velocity.x) < 10 && Math.abs(p.body.velocity.y) < 10 && p.targetObj) {
                if (this.time.now > p.ai.nextMoveTime) {
                    p.body.setVelocity(Phaser.Math.Between(-70, 70), Phaser.Math.Between(-70, 70));
                    p.ai.nextMoveTime = this.time.now + 500;
                }
            }

            // Рендер UI игрока
            if (p.nameTag) {
                p.nameTag.x = p.x; p.nameTag.y = p.y - 45 * p.scaleX;
                drawHpBar(p.hpBar, p.x, p.y - 60 * p.scaleX, p.hp, p.maxHp, p.scaleX);
            }
            if (p.crown && p.crown.visible) {
                p.crown.x = p.x; p.crown.y = p.y - 85 * p.scaleX + Math.sin(this.time.now / 150) * 5; p.crown.setDepth(p.y + 10); 
            }
        } catch (err) {
            console.error("Player Error:", nick, err);
        }
    }
}

function dealDamage(scene, attacker, target) {
    try {
        if (target.isDead) return;

        let damage = Phaser.Math.Between(15, 25) + attacker.attack;
        
        if (target.timedBuffs && target.timedBuffs.resist > Date.now()) {
            damage = Math.floor(damage * 0.5);
        }
        
        target.hp -= damage;
        
        if (target.timedBuffs && target.timedBuffs.thorns > Date.now() && attacker && !attacker.isDead && attacker.nickname !== target.nickname) {
            let reflect = Math.floor(damage * 0.3);
            attacker.hp -= reflect;
            let refText = scene.add.text(attacker.x, attacker.y, `-${reflect} 🌵`, { fontSize: '20px', fill: '#ff0000', fontStyle: 'bold', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
            scene.tweens.add({ targets: refText, y: attacker.y - 60, alpha: 0, duration: 800, onComplete: () => refText.destroy() });
            if (attacker.hp <= 0 && !attacker.isDead) killPlayer(scene, attacker, target); 
        }

        if (typeof applySpecialEffects === 'function') applySpecialEffects(scene, attacker, target);
        
        if ((target.pClass === 'ranged' || target.pClass === 'mage') && attacker && !attacker.isDead && target.nickname !== attacker.nickname) {
            target.targetObj = attacker;
        }
        
        let dmgText = scene.add.text(target.x, target.y, `-${damage}`, {
            fontSize: '24px', fill: '#ff4444', fontStyle: 'bold', stroke: '#000', strokeThickness: 5
        }).setOrigin(0.5);
        scene.tweens.add({ targets: dmgText, y: target.y - 80, alpha: 0, duration: 900, onComplete: () => dmgText.destroy() });

        if (scene.globalBloodEmitter) scene.globalBloodEmitter.explode(15, target.x, target.y);
        
        let now = Date.now();
        if (!scene.lastHitSoundTime || now > scene.lastHitSoundTime + 150) {
            if (scene.sound.get('hit')) scene.sound.play('hit', { volume: 0.2 }); 
            scene.lastHitSoundTime = now;
        }

        if (target.hp <= 0 && !target.isDead) killPlayer(scene, target, attacker);
    } catch (err) {
        console.error("Damage Error:", err);
    }
}

function killPlayer(scene, target, attacker) {
    try {
        if (target.isDead) return;
        target.isDead = true; 
        
        if (target.regenTimer) { clearInterval(target.regenTimer); target.regenTimer = null; }
        
        target.setVisible(false); target.body.enable = false;
        target.nameTag.setVisible(false); target.hpBar.setVisible(false);
        if (target.maskShape) target.maskShape.setVisible(false);
        if (target.crown) target.crown.setVisible(false); 

        if (typeof spawnDeathLoot === 'function') spawnDeathLoot(scene, target);
        
        let now = Date.now();
        if (!scene.lastDeathSound || now > scene.lastDeathSound + 500) {
            if (scene.sound.get('death')) scene.sound.play('death', { volume: 0.5 });
            scene.lastDeathSound = now;
        }

        if (attacker) {
            attacker.kills += 1; attacker.streak += 1; 
            if (typeof checkEvolution === 'function') checkEvolution(scene, attacker);
        }
    } catch (err) {
        console.error("Kill Error:", err);
    }
}

function updateLeaderboard() {
    let pArray = [];
    for (let nick in players) pArray.push({ nickname: nick, kills: players[nick].kills });
    pArray.sort((a, b) => b.kills - a.kills);
    
    let currentKing = (pArray.length > 0 && pArray[0].kills > 0) ? pArray[0].nickname : null;
    
    for (let nick in players) {
        if (players[nick].crown && !players[nick].isDead) players[nick].crown.setVisible(nick === currentKing);
    }

    let listHtml = '';
    let top5 = pArray.slice(0, 5);
    if (top5.length === 0) listHtml = '<li>Ожидание героев...</li>';
    else top5.forEach((p, index) => {
        let medal = index === 0 ? '👑 ' : index === 1 ? '🥈 ' : index === 2 ? '🥉 ' : `${index + 1}. `;
        let liClass = index === 0 && p.kills > 0 ? 'class="king"' : ''; 
        listHtml += `<li ${liClass}><span>${medal}${p.nickname}</span> <span class="kills">${p.kills} ⚔️</span></li>`;
    });
    
    const topListEl = document.getElementById('top-list');
    if (topListEl) topListEl.innerHTML = listHtml;
}

function drawHpBar(graphics, x, y, hp, maxHp, scale) {
    graphics.clear();
    const width = 50 * scale; graphics.fillStyle(0xff0000, 1); graphics.fillRect(x - width/2, y, width, 6);
    const hpWidth = Math.max(0, (hp / maxHp) * width);
    graphics.fillStyle(0x00ff00, 1); graphics.fillRect(x - width/2, y, hpWidth, 6);
}

function spawnOrRevivePlayer(scene, nickname, color, avatarBase64) {
    let player = players[nickname];

    if (!player) {
        const classes = ['melee', 'ranged', 'mage'];
        const randomClass = classes[Math.floor(Math.random() * classes.length)];
        spawnPlayerEntity(scene, nickname, color, avatarBase64, randomClass);
        return;
    }

    if (player && player.isDead) {
        player.isDead = false;
        player.x = Phaser.Math.Between(150, window.innerWidth - 150); 
        player.y = Phaser.Math.Between(150, window.innerHeight - 150);

        const classes = ['melee', 'ranged', 'mage'];
        const newClass = classes[Math.floor(Math.random() * classes.length)];
        player.pClass = newClass;

        if (player.weaponSprite) {
            if (player.weaponSprite.clearTint) player.weaponSprite.clearTint();
            if (player.weaponSprite.type === 'Text') player.weaponSprite.setTint(0xffffff);

            if (newClass === 'ranged') {
                player.weaponSprite.setText('🏹');
                player.weaponSprite.setFontSize('30px');
                player.weaponSprite.setPosition(25, 0);
                player.weaponSprite.setOrigin(0.5, 0.5);
                player.weaponSprite.angle = 0;
            } else if (newClass === 'mage') {
                player.weaponSprite.setText('🔮');
                player.weaponSprite.setFontSize('28px');
                player.weaponSprite.setPosition(20, 5);
                player.weaponSprite.setOrigin(0.1, 0.9);
                player.weaponSprite.angle = 45;
            } else {
                player.weaponSprite.setText('🗡️');
                player.weaponSprite.setFontSize('32px');
                player.weaponSprite.setPosition(15, 10);
                player.weaponSprite.setOrigin(0.1, 0.9);
                player.weaponSprite.angle = 45;
            }
        }

        player.setScale(1); if (player.maskShape) player.maskShape.setScale(1); 
        player.streak = 0; player.hasEvolved1 = false; player.hasEvolved2 = false;
        if (player.evoEmitter) player.evoEmitter.stop();
        
        player.speed = 180; player.attack = 0; player.hasVampirism = false; 
        player.hasParalysis = false; player.hasPoison = false; player.hasLightning = false; player.hasGoldRush = false;  
        player.isFrozen = false; player.isPoisoned = false;
        if (typeof clearPlayerTint === 'function') clearPlayerTint(player);
        
        player.maxHp = (newClass === 'ranged' || newClass === 'mage') ? 250 : 500; 

        let now = Date.now();
        if (player.timedBuffs) {
            if (player.timedBuffs.giant > now) { player.maxHp += 1000; player.setScale(1.5); if (player.maskShape) player.maskShape.setScale(1.5); }
            if (player.timedBuffs.bonusHp > now) player.maxHp += 200;
            if (player.timedBuffs.bonusDmg > now) player.attack += 30;
            if (player.timedBuffs.bonusSpeed > now) player.speed += 100;
            if (player.timedBuffs.keepVamp > now) player.hasVampirism = true;
        }

        player.hp = player.maxHp; 

        player.setVisible(true); player.body.enable = true;
        player.nameTag.setVisible(true); player.hpBar.setVisible(true);
        if (player.maskShape) player.maskShape.setVisible(true);

        if (player.pendingGifts && player.pendingGifts.length > 0) {
            player.pendingGifts.forEach(gift => {
                if (typeof processEconomyGift === 'function') processEconomyGift(scene, player, gift.cost, gift.amount);
            });
            player.pendingGifts = []; 
        }
        
        let t = scene.add.text(player.x, player.y - 30, "ВЕРНУЛСЯ!", { fontSize: '20px', fill: '#00ff00', fontStyle: 'bold', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
        scene.tweens.add({targets: t, y: player.y - 60, alpha: 0, duration: 1000, onComplete: ()=>t.destroy()});
    }
}

function spawnPlayerEntity(scene, nickname, color, avatarBase64, pClass) {
    if (players[nickname]) return; 

    const x = Phaser.Math.Between(150, window.innerWidth - 150);
    const y = Phaser.Math.Between(150, window.innerHeight - 150);

    color = color || Phaser.Math.Between(0x333333, 0xffffff);
    pClass = pClass || 'melee';

    const avatarKey = `avatar_${nickname}`;
    if (avatarBase64 && !scene.textures.exists(avatarKey)) {
        let img = new Image();
        img.crossOrigin = "Anonymous"; 
        img.onload = () => { scene.textures.addImage(avatarKey, img); createPlayerContainer(scene, nickname, color, avatarKey, x, y, pClass); };
        img.onerror = () => { createPlayerContainer(scene, nickname, color, null, x, y, pClass); }; 
        img.src = avatarBase64;
    } else {
        createPlayerContainer(scene, nickname, color, null, x, y, pClass);
    }
}

function createPlayerContainer(scene, nickname, color, avatarKey, x, y, pClass) {
    if (players[nickname]) return;

    const playerContainer = scene.add.container(x, y);
    scene.physics.add.existing(playerContainer); 
    playerGroup.add(playerContainer); 
    
    playerContainer.body.setCollideWorldBounds(true); 
    playerContainer.body.setCircle(20, -20, -20); 
    playerContainer.body.setBounce(1); 
    playerContainer.body.setDrag(1);

    let avatarSprite; let maskShape = null;

    if (avatarKey && scene.textures.exists(avatarKey)) {
        avatarSprite = scene.add.sprite(0, 0, avatarKey); avatarSprite.setDisplaySize(50, 50);
        maskShape = scene.make.graphics({ x: 0, y: 0, add: false });
        maskShape.fillStyle(0xffffff, 1); maskShape.fillCircle(0, 0, 25);
        avatarSprite.setMask(maskShape.createGeometryMask());
    } else {
        avatarSprite = scene.add.circle(0, 0, 25, color);
    }

    let weaponSprite; const emojiFont = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

    if (pClass === 'ranged') {
        weaponSprite = scene.add.text(25, 0, '🏹', { fontSize: '30px', fontFamily: emojiFont }).setOrigin(0.5, 0.5); 
    } else if (pClass === 'mage') {
        weaponSprite = scene.add.text(20, 5, '🔮', { fontSize: '28px', fontFamily: emojiFont }).setOrigin(0.1, 0.9); weaponSprite.angle = 45;
    } else {
        weaponSprite = scene.add.text(15, 10, '🗡️', { fontSize: '32px', fontFamily: emojiFont }).setOrigin(0.1, 0.9); weaponSprite.angle = 45; 
    }

    playerContainer.add([avatarSprite, weaponSprite]);
    playerContainer.weaponSprite = weaponSprite; playerContainer.maskShape = maskShape; 

    playerContainer.nickname = nickname; playerContainer.pClass = pClass; 
    playerContainer.targetObj = null; playerContainer.isDead = false;
    playerContainer.lastAttackTime = 0; playerContainer.lastTickTime = 0; 
    
    playerContainer.kills = 0; playerContainer.streak = 0; 
    playerContainer.pendingGifts = [];
    
    playerContainer.timedBuffs = { bonusHp: 0, bonusDmg: 0, bonusSpeed: 0, keepVamp: 0, regen: 0, resist: 0, magnet: 0, thorns: 0, poisonAura: 0, giant: 0 };
    
    // Инициализация ИИ (таймер движения)
    playerContainer.ai = { nextMoveTime: 0 };

    playerContainer.hasGoldenWeapon = false; playerContainer.hasEvolved1 = false; playerContainer.hasEvolved2 = false;
    playerContainer.isFrozen = false; playerContainer.isPoisoned = false;
    playerContainer.hasLightning = false; playerContainer.hasGoldRush = false;  
    
    if (pClass === 'ranged' || pClass === 'mage') {
        playerContainer.maxHp = 250; 
    } else {
        playerContainer.maxHp = 500; 
    }

    playerContainer.hp = playerContainer.maxHp; playerContainer.attack = 0; playerContainer.speed = 180; 

    playerContainer.nameTag = scene.add.text(x, y - 45, nickname, { fontSize: '18px', fill: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
    playerContainer.hpBar = scene.add.graphics();
    playerContainer.crown = scene.add.text(x, y - 85, '👑', { fontSize: '32px', fontFamily: emojiFont }).setOrigin(0.5);
    playerContainer.crown.setVisible(false);
    
    players[nickname] = playerContainer;
    updateLeaderboard();
}
