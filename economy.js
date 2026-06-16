// economy.js - Умный Модуль Экономики (Динамическая привязка скиллов)
const urlParamsEco = new URLSearchParams(window.location.search);
const cols = urlParamsEco.get('cols') || 1;

const emojiFont = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

// Временная визуальная панель (SaaS Конструктор будет использовать свои настройки позже)
function initEconomyUI() {
    const style = document.createElement('style');
    style.innerHTML = `
        #economy-panel::-webkit-scrollbar { width: 6px; }
        #economy-panel::-webkit-scrollbar-thumb { background: #ff0050; border-radius: 10px; }
        #economy-panel::-webkit-scrollbar-track { background: rgba(255,255,255,0.1); }
        .shop-grid { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 2px 15px; list-style: none; padding: 0; margin: 0; font-size: 13px; line-height: 1.4; }
        .shop-title { grid-column: 1 / -1; font-size: 12px; margin-top: 8px; margin-bottom: 4px; color: #aaa; text-transform: uppercase; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 2px; }
    `;
    document.head.appendChild(style);

    const panel = document.createElement('div');
    panel.id = 'economy-panel';
    panel.className = 'panel';
    panel.style.bottom = '15px'; 
    panel.style.left = '15px';
    panel.style.border = '2px solid #ff0050'; 
    panel.style.fontFamily = emojiFont;
    panel.style.width = cols > 1 ? (cols * 250) + 'px' : '300px'; 
    panel.style.maxHeight = '100vh'; 
    
    panel.innerHTML = `<div id="eco-handle" class="drag-handle"><h3 style="color: #00f2fe; margin:0; font-size:16px; text-align:center;">💎 Магазин (SaaS)</h3></div><ul class="shop-grid" id="dynamic-shop-list"><li>Загрузка настроек с сервера...</li></ul>`;
    document.body.appendChild(panel);
    if (typeof makeDraggable === 'function') makeDraggable('economy-panel', 'eco-handle');
}

initEconomyUI();

// ГЛАВНАЯ ФУНКЦИЯ ОБРАБОТКИ ДОНАТОВ С УЧЕТОМ КОМБО (amount)
function processEconomyGift(scene, player, cost, amount = 1) {
    if (!player || player.isDead) return;
    if (!player.timedBuffs) { player.timedBuffs = { bonusHp: 0, bonusDmg: 0, bonusSpeed: 0, keepVamp: 0, regen: 0, resist: 0, magnet: 0, thorns: 0, poisonAura: 0, giant: 0 }; }
    
    let now = Date.now();
    let activeSkill = null;

    // 1. ИЩЕМ НАВЫК ПО ЦЕНЕ ИЗ НАСТРОЕК СТРИМЕРА (SaaS)
    if (window.streamerSettings && window.streamerSettings.skills) {
        for (let key in window.streamerSettings.skills) {
            let skillConfig = window.streamerSettings.skills[key];
            // Проверяем точное совпадение цены и чтобы скилл не был скрыт стримером
            if (parseInt(skillConfig.cost) === parseInt(cost) && skillConfig.area !== 'hide') {
                activeSkill = key;
                break;
            }
        }
    }

    // ФОЛБЭК ДЛЯ ТЕСТОВ (если настройки еще не загрузились из БД)
    if (!activeSkill) {
        if (cost === 5000) activeSkill = 's_lord';
        else if (cost === 2999) activeSkill = 's_god';
        else if (cost === 2000) activeSkill = 't_giant';
        else if (cost === 1500) activeSkill = 's_flash';
        else if (cost === 1000) activeSkill = 's_titan';
        else if (cost === 800) activeSkill = 't_poison';
        else if (cost === 700) activeSkill = 't_thorns';
        else if (cost === 600) activeSkill = 's_angel';
        else if (cost === 500) activeSkill = 't_armor';
        else if (cost === 499) activeSkill = 's_lightning';
        else if (cost === 400) activeSkill = 't_regen';
        else if (cost === 399) activeSkill = 's_steal';
        else if (cost === 350) activeSkill = 't_vamp';
        else if (cost === 299) activeSkill = 's_vamp';
        else if (cost === 250) activeSkill = 't_dmg';
        else if (cost === 200) activeSkill = 't_hp';
        else if (cost === 199) activeSkill = 's_armor';
        else if (cost === 150) activeSkill = 's_berserk';
        else if (cost === 120) activeSkill = 't_magnet';
        else if (cost === 99) activeSkill = 's_ice';
        else if (cost === 80) activeSkill = 't_speed';
        else if (cost === 50) activeSkill = 's_dmg';
        else if (cost === 30) activeSkill = 's_poison';
        else if (cost === 10) activeSkill = 's_speed';
        else if (cost === 1) activeSkill = 's_heal';
        else return; // Неизвестная цена - игнорируем
    }

    // 2. ПРИМЕНЯЕМ ЭФФЕКТЫ (ЖЕСТКО УМНОЖАЕМ НА КОМБО amount)
    switch(activeSkill) {
        case 's_heal':
            let heal = 15 * amount;
            player.hp = Phaser.Math.Clamp(player.hp + heal, 0, player.maxHp);
            showFloatingText(scene, player.x, player.y - 60, `❤️ +${heal} ХП`, '#ff0000');
            break;
        case 's_speed':
            player.speed += (50 * amount);
            showFloatingText(scene, player.x, player.y - 80, `☕ +Скорость (x${amount})`, '#aa7744');
            break;
        case 's_poison':
            player.hasPoison = true; colorWeapon(player, 0x00ff00);
            showFloatingText(scene, player.x, player.y - 80, `☠️ Яд (x${amount})!`, '#00ff00');
            break;
        case 's_dmg':
            let dmg = 15 * amount;
            player.attack += dmg;
            showFloatingText(scene, player.x, player.y - 80, `💪 +${dmg} Урон`, '#ffaa00');
            break;
        case 's_ice':
            player.hasParalysis = true; colorWeapon(player, 0x00ffff);
            showFloatingText(scene, player.x, player.y - 80, `❄️ Заморозка (x${amount})!`, '#00ffff');
            break;
        case 's_berserk':
            let bDmg = 50 * amount;
            player.attack += bDmg;
            showFloatingText(scene, player.x, player.y - 80, `🔥 БЕРСЕРК +${bDmg}`, '#ff4400');
            break;
        case 's_armor':
            let arm = 500 * amount;
            player.maxHp += arm; player.hp += arm;
            showFloatingText(scene, player.x, player.y - 80, `🛡️ +${arm} Макс ХП`, '#cccccc');
            break;
        case 's_vamp':
            player.hasVampirism = true; colorWeapon(player, 0xff4444);
            showFloatingText(scene, player.x, player.y - 80, `🦇 Вампиризм (x${amount})!`, '#ff4444');
            break;
        case 's_steal':
            player.hasGoldRush = true; colorWeapon(player, 0xff00ff);
            showFloatingText(scene, player.x, player.y - 80, `💎 Кража ХП (x${amount})!`, '#ff00ff');
            break;
        case 's_lightning':
            player.hasLightning = true; colorWeapon(player, 0xffff00);
            showFloatingText(scene, player.x, player.y - 80, `⚡ Молния (x${amount})!`, '#ffff00');
            break;
        case 's_angel':
            player.hp = player.maxHp;
            showFloatingText(scene, player.x, player.y - 80, `👼 100% ХП (x${amount})`, '#ffffff');
            break;
        case 's_titan':
            scene.cameras.main.shake(300, 0.015); player.setScale(1.8);
            let tHp = 5000 * amount; let tDmg = 30 * amount;
            player.maxHp += tHp; player.hp += tHp; player.attack += tDmg;
            showFloatingText(scene, player.x, player.y - 100, `👑 ТИТАН (x${amount})!`, '#ffcc00');
            break;
        case 's_flash':
            player.speed = 350;
            showFloatingText(scene, player.x, player.y - 80, `🌪️ СУПЕР СКОРОСТЬ (x${amount})!`, '#00ffcc');
            break;
        case 's_god':
            scene.cameras.main.shake(500, 0.02); player.setScale(2.5);
            let gHp = 10000 * amount; let gDmg = 100 * amount;
            player.maxHp += gHp; player.hp += gHp; player.attack += gDmg; colorWeapon(player, 0xffff00);
            showFloatingText(scene, player.x, player.y - 120, `⚡ БОГ АРЕНЫ (x${amount})!`, '#ffff00');
            break;
        case 's_lord':
            scene.cameras.main.shake(800, 0.03); player.setScale(3);
            let lHp = 25000 * amount; let lDmg = 300 * amount;
            player.maxHp += lHp; player.hp += lHp; player.attack += lDmg; colorWeapon(player, 0xff00ff);
            showFloatingText(scene, player.x, player.y - 150, `🌌 ВЛАСТЕЛИН (x${amount})!`, '#ff00ff');
            break;
        
        // --- НА ВРЕМЯ ---
        case 't_speed':
            player.timedBuffs.bonusSpeed = Math.max(player.timedBuffs.bonusSpeed, now) + (5 * 60 * 1000 * amount);
            player.speed += 100;
            showFloatingText(scene, player.x, player.y - 80, `⏰ +100 СКОР. (x${amount})!`, '#ffff00');
            break;
        case 't_magnet':
            player.timedBuffs.magnet = Math.max(player.timedBuffs.magnet, now) + (5 * 60 * 1000 * amount);
            showFloatingText(scene, player.x, player.y - 80, `⏰ МАГНИТ (x${amount})!`, '#00aaff');
            break;
        case 't_hp':
            let timeHp = 200 * amount;
            player.timedBuffs.bonusHp = Math.max(player.timedBuffs.bonusHp, now) + (5 * 60 * 1000); 
            player.maxHp += timeHp; player.hp += timeHp;
            showFloatingText(scene, player.x, player.y - 80, `⏰ +${timeHp} ХП (5м)!`, '#ff0000');
            break;
        case 't_dmg':
            let timeDmg = 30 * amount;
            player.timedBuffs.bonusDmg = Math.max(player.timedBuffs.bonusDmg, now) + (5 * 60 * 1000);
            player.attack += timeDmg;
            showFloatingText(scene, player.x, player.y - 80, `⏰ +${timeDmg} УРОН (5м)!`, '#ffaa00');
            break;
        case 't_vamp':
            player.timedBuffs.keepVamp = Math.max(player.timedBuffs.keepVamp, now) + (5 * 60 * 1000 * amount);
            player.hasVampirism = true;
            showFloatingText(scene, player.x, player.y - 80, `⏰ АВТО-ВАМПИР (x${amount})!`, '#ff4444');
            break;
        case 't_regen':
            player.timedBuffs.regen = Math.max(player.timedBuffs.regen, now) + (5 * 60 * 1000 * amount);
            showFloatingText(scene, player.x, player.y - 80, `⏰ РЕГЕН ХП (x${amount})!`, '#ff44aa');
            break;
        case 't_armor':
            player.timedBuffs.resist = Math.max(player.timedBuffs.resist, now) + (3 * 60 * 1000 * amount);
            showFloatingText(scene, player.x, player.y - 80, `⏰ БРОНЯ 50% (x${amount})!`, '#aaaaaa');
            break;
        case 't_thorns':
            player.timedBuffs.thorns = Math.max(player.timedBuffs.thorns, now) + (3 * 60 * 1000 * amount);
            showFloatingText(scene, player.x, player.y - 80, `⏰ ШИПЫ (x${amount})!`, '#ff0000');
            break;
        case 't_poison':
            player.timedBuffs.poisonAura = Math.max(player.timedBuffs.poisonAura, now) + (3 * 60 * 1000 * amount);
            showFloatingText(scene, player.x, player.y - 80, `⏰ ЯД АУРА (x${amount})!`, '#00ff00');
            break;
        case 't_giant':
            player.timedBuffs.giant = Math.max(player.timedBuffs.giant, now) + (5 * 60 * 1000 * amount);
            let giantHp = 1000 * amount;
            player.maxHp += giantHp; player.hp += giantHp;
            player.setScale(1.5); if (player.maskShape) player.maskShape.setScale(1.5);
            showFloatingText(scene, player.x, player.y - 80, `⏰ ГИГАНТ (x${amount})!`, '#ffaa00');
            break;
    }
}

// === ВСПОМОГАТЕЛЬНЫЕ ЭФФЕКТЫ И ЛУТ ===
function colorWeapon(player, colorHex) { if (player.weaponSprite) { if (player.weaponSprite.type === 'Text') player.weaponSprite.setTint(colorHex); else if (player.weaponSprite.list) player.weaponSprite.list.forEach(item => item.setFillStyle(colorHex)); else player.weaponSprite.setFillStyle(colorHex); player.weaponSprite.setVisible(true); } }
function setPlayerTint(player, color) { if (player.list) player.list.forEach(child => { if (child.setTint) child.setTint(color); }); }
function clearPlayerTint(player) { if (player.list) player.list.forEach(child => { if (child.clearTint) child.clearTint(); }); }

function applySpecialEffects(scene, attacker, target) {
    if (attacker.hasVampirism) { attacker.hp = Phaser.Math.Clamp(attacker.hp + 30, 0, attacker.maxHp); showFloatingText(scene, attacker.x, attacker.y - 40, "+30 ХП", '#00ff00'); }
    if (attacker.hasGoldRush) { attacker.maxHp += 35; attacker.hp += 35; showFloatingText(scene, attacker.x + 20, attacker.y - 40, "+35 💎", '#ff00ff'); }
    if (attacker.hasLightning) { target.hp -= 100; showFloatingText(scene, target.x, target.y - 20, "-100 ⚡", '#ffff00'); }
    if (attacker.hasParalysis && !target.isFrozen) { target.isFrozen = true; let oldSpeed = target.speed; target.speed = 0; setPlayerTint(target, 0x00ffff); setTimeout(() => { if (!target.isDead) { target.speed = oldSpeed; target.isFrozen = false; clearPlayerTint(target); } }, 2000); }
    if (attacker.hasPoison && !target.isPoisoned) { target.isPoisoned = true; setPlayerTint(target, 0x00ff00); let ticks = 4; let timer = setInterval(() => { if (target.isDead || ticks <= 0) { clearInterval(timer); if (!target.isDead) { target.isPoisoned = false; if(!target.isFrozen) clearPlayerTint(target); } return; } target.hp -= 20; showFloatingText(scene, target.x, target.y, "-20", '#00ff00'); if (target.hp <= 0 && !target.isDead) { clearInterval(timer); if(typeof killPlayer === 'function') killPlayer(scene, target, attacker); } ticks--; }, 1000); }
}

function showFloatingText(scene, x, y, text, color) { let t = scene.add.text(x, y, text, { fontSize: '22px', fill: color, fontStyle: 'bold', stroke: '#000', strokeThickness: 4, fontFamily: emojiFont }).setOrigin(0.5); scene.tweens.add({ targets: t, y: y - 50, alpha: 0, duration: 800, onComplete: () => t.destroy() }); }

let activeLoots = [];
function spawnDeathLoot(scene, deadPlayer) {
    let amount = deadPlayer.nickname === "zombie_boss" ? 10 : Phaser.Math.Between(1, 2);
    for (let i = 0; i < amount; i++) {
        let offsetX = Phaser.Math.Between(-40, 40); let offsetY = Phaser.Math.Between(-40, 40);
        let type = Math.random() > 0.5 ? 'heal' : 'coin'; let emoji = type === 'heal' ? '❤️' : '💎';
        let lootItem = scene.add.text(deadPlayer.x + offsetX, deadPlayer.y + offsetY, emoji, { fontSize: '24px', fontFamily: emojiFont }).setOrigin(0.5);
        scene.physics.add.existing(lootItem); lootItem.lootType = type; activeLoots.push(lootItem);
        scene.tweens.add({ targets: lootItem, y: lootItem.y - 15, yoyo: true, repeat: -1, duration: 500 + Phaser.Math.Between(0, 200) });
        setTimeout(() => { if (lootItem && lootItem.active) { scene.tweens.add({ targets: lootItem, alpha: 0, duration: 500, onComplete: () => { let index = activeLoots.indexOf(lootItem); if (index > -1) activeLoots.splice(index, 1); lootItem.destroy(); } }); } }, 4500);
    }
}

function checkLootCollisions(scene, player) {
    if (player.isDead) return;
    let pickupRadius = (player.timedBuffs && player.timedBuffs.magnet > Date.now()) ? 150 : 30;
    for (let i = activeLoots.length - 1; i >= 0; i--) {
        let loot = activeLoots[i];
        if (!loot || !loot.active) { activeLoots.splice(i, 1); continue; }
        if (Phaser.Math.Distance.Between(player.x, player.y, loot.x, loot.y) < pickupRadius) {
            if (loot.lootType === 'heal') { player.hp = Phaser.Math.Clamp(player.hp + 50, 0, player.maxHp); showFloatingText(scene, player.x, player.y, "+50 ХП", '#00ff00'); }
            else if (loot.lootType === 'coin') { player.attack += 5; showFloatingText(scene, player.x, player.y, "+5 Урон", '#ffcc00'); }
            if(scene.sound.get('coin')) scene.sound.play('coin', { volume: 0.4 });
            let index = activeLoots.indexOf(loot); if (index > -1) activeLoots.splice(index, 1); loot.destroy();
        }
    }
}