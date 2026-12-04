/**
 * Tensa Zangetsu: Soul Altar Defense
 * test/test-bosses.js
 * 
 * Comprehensive unit & integration test suite for Story Bosses:
 * - End-of-wave 1v1 Boss Duel scheduling in WaveManager (Waves 3, 5, 7, 10)
 * - 32x32 RotMG boss sprites & 16x16 boss projectile sprites
 * - Procedural boss intro & skill audio synthesis
 * - Byakuya Kuchiki (Wave 5): Shunpo teleport, 5-petal Senbonzakura fan, guard parry
 * - Ulquiorra Cifer (Wave 7): Sonido dash, Lanza del Relampago, Cero Oscuras deflection
 * - Sosuke Aizen (Wave 10): Phase 1 Kyoka Suigetsu mirages & Kurohitsugi, Phase 2 Hogyoku Fragor
 * - Game Boss HUD, mirage purge on boss kill, and projectile deflection scoring
 * - Slicer 2D bisection on all new boss archetypes
 * 
 * Target Environment: Node.js Native Test Runner (`node --test test/test-bosses.js`)
 * Zero external dependencies.
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');

const SpriteGen = require('../src/engine/SpriteGen.js');
const { SPRITE_DEFS, applyOutline } = SpriteGen;
const AudioSynth = require('../src/engine/AudioSynth.js').AudioSynth || require('../src/engine/AudioSynth.js');
const Enemy = require('../src/game/Enemy.js');
const {
  ENEMY_TYPES,
  PROJECTILE_CONFIGS,
  ByakuyaBoss,
  UlquiorraBoss,
  AizenBoss,
  EnemyProjectile
} = Enemy;
const WaveManager = require('../src/game/WaveManager.js').WaveManager;
const ScoreManager = require('../src/game/ScoreManager.js').ScoreManager;
const Slicer = require('../src/game/Slicer.js');
const { DebrisPiece } = Slicer;
const Game = require('../src/game/Game.js').Game;

class MockContext2D {
  constructor() {
    this.calls = [];
    this.shadowColor = '';
    this.shadowBlur = 0;
    this.strokeStyle = '';
    this.fillStyle = '';
    this.lineWidth = 1;
    this.globalAlpha = 1.0;
    this.globalCompositeOperation = 'source-over';
    this.imageSmoothingEnabled = true;
    this.font = '';
    this.textAlign = 'left';
  }
  save() { this.calls.push('save'); }
  restore() { this.calls.push('restore'); }
  translate(x, y) { this.calls.push(['translate', x, y]); }
  rotate(a) { this.calls.push(['rotate', a]); }
  scale(x, y) { this.calls.push(['scale', x, y]); }
  beginPath() { this.calls.push(['beginPath']); }
  closePath() { this.calls.push(['closePath']); }
  moveTo(x, y) { this.calls.push(['moveTo', x, y]); }
  lineTo(x, y) { this.calls.push(['lineTo', x, y]); }
  arc(x, y, r) { this.calls.push(['arc', x, y, r]); }
  rect(x, y, w, h) { this.calls.push(['rect', x, y, w, h]); }
  fillRect(x, y, w, h) { this.calls.push(['fillRect', x, y, w, h]); }
  strokeRect(x, y, w, h) { this.calls.push(['strokeRect', x, y, w, h]); }
  stroke() { this.calls.push(['stroke']); }
  fill() { this.calls.push(['fill']); }
  drawImage() { this.calls.push(['drawImage']); }
  fillText(text, x, y) { this.calls.push(['fillText', text, x, y]); }
  createLinearGradient() { return { addColorStop: () => {} }; }
}

class MockCanvas {
  constructor(width = 1280, height = 720) {
    this.width = width;
    this.height = height;
    this.style = {};
    this._ctx = new MockContext2D();
  }
  getContext(type) { return type === '2d' ? this._ctx : null; }
  getBoundingClientRect() { return { left: 0, top: 0, width: this.width, height: this.height }; }
  addEventListener() {}
  removeEventListener() {}
}

describe('Story Bosses System', () => {

  describe('1. WaveManager End-of-Wave 1v1 Boss Duels', () => {
    it('1.1 identifies Waves 3, 5, 7, 10 as boss waves with canonical boss types', () => {
      const wm = new WaveManager();
      assert.strictEqual(wm.isBossWave(3), true);
      assert.strictEqual(wm.isBossWave(5), true);
      assert.strictEqual(wm.isBossWave(7), true);
      assert.strictEqual(wm.isBossWave(10), true);
      assert.strictEqual(wm.isBossWave(4), false);
      assert.strictEqual(wm.isBossWave(6), false);

      assert.strictEqual(wm.getBossTypeForWave(3), 'menos');
      assert.strictEqual(wm.getBossTypeForWave(5), 'boss_byakuya');
      assert.strictEqual(wm.getBossTypeForWave(7), 'boss_ulquiorra');
      assert.strictEqual(wm.getBossTypeForWave(10), 'boss_aizen');
    });

    it('1.2 holds final boss spawn until all regular enemies are defeated (1v1 duel)', () => {
      const wm = new WaveManager();
      wm.currentWave = 5; // Total 27 enemies on Wave 5
      wm.spawnedInWave = 26; // 26 regular enemies spawned, 1 slot left for Byakuya

      const spawned = [];
      const aliveMinion = [{ type: 'shinigami_swordsman', isDead: false }];

      // While minion is still alive, boss must NOT spawn yet
      wm.update(2.0, aliveMinion, (type) => spawned.push(type));
      assert.strictEqual(spawned.length, 0, 'Boss waits until minions are cleared');
      assert.strictEqual(wm.bossSpawned, false);

      // Once arena is cleared (aliveEnemies = []), Byakuya enters for 1v1 duel!
      wm.update(0.016, [], (type) => spawned.push(type));
      assert.deepStrictEqual(spawned, ['boss_byakuya']);
      assert.strictEqual(wm.bossSpawned, true);
      assert.strictEqual(wm.spawnedInWave, 27);
    });
  });

  describe('2. SpriteGen Boss & Projectile Matrices', () => {
    it('2.1 defines exact 32x32 boss sprites and 16x16 projectile sprites', () => {
      const checks = [
        { name: 'boss_byakuya', size: 32 },
        { name: 'boss_ulquiorra', size: 32 },
        { name: 'boss_aizen', size: 32 },
        { name: 'proj_petal', size: 16 },
        { name: 'proj_lanza', size: 16 },
        { name: 'proj_kurohitsugi', size: 16 }
      ];
      for (const c of checks) {
        const def = SPRITE_DEFS[c.name];
        assert.ok(def, `Missing sprite ${c.name}`);
        assert.strictEqual(def.size, c.size);
        assert.strictEqual(def.rows.length, c.size, `${c.name} row count`);
        assert.ok(def.rows.every(r => r.length === c.size), `${c.name} row widths`);
        const outlined = applyOutline(def.rows, '#0a0a0c');
        assert.strictEqual(outlined.length, c.size);
        assert.ok(outlined.every(r => r.length === c.size));
      }
    });

    it('2.2 rasterizes all boss and projectile sprites cleanly', () => {
      const keys = ['boss_byakuya', 'boss_ulquiorra', 'boss_aizen', 'proj_petal', 'proj_lanza', 'proj_kurohitsugi'];
      for (const k of keys) {
        assert.ok(SpriteGen.getSprite(k));
      }
    });
  });

  describe('3. AudioSynth Boss Intros & Skills', () => {
    it('3.1 synthesizes boss intros and skills safely without throwing', () => {
      const audio = new AudioSynth();
      assert.doesNotThrow(() => {
        audio.playBossIntro('menos');
        audio.playBossIntro('boss_byakuya');
        audio.playBossIntro('boss_ulquiorra');
        audio.playBossIntro('boss_aizen');
        audio.playBossSkill('senbonzakura');
        audio.playBossSkill('lanza');
        audio.playBossSkill('kurohitsugi');
        audio.playBossSkill('fragor');
      });
    });

    it('3.2 handles null AudioContext gracefully', () => {
      const audio = new AudioSynth();
      audio.ctx = null;
      assert.doesNotThrow(() => {
        audio.playBossIntro('boss_aizen');
        audio.playBossSkill('fragor');
      });
    });
  });

  describe('4. Wave 5 Boss: Byakuya Kuchiki', () => {
    it('4.1 initializes via Enemy factory with captain stats', () => {
      const byakuya = Enemy.createByakuya(640 + 260, 360);
      assert.ok(byakuya instanceof ByakuyaBoss);
      assert.strictEqual(byakuya.type, ENEMY_TYPES.BOSS_BYAKUYA);
      assert.strictEqual(byakuya.isBoss, true);
      assert.strictEqual(byakuya.hp, 720);
      assert.strictEqual(byakuya.scoreValue, 2500);
    });

    it('4.2 fires 5-petal Senbonzakura Kageyoshi barrage and teleports with Shunpo', () => {
      const byakuya = Enemy.createByakuya(640 + 260, 360);
      byakuya.petalTimer = 0.01;
      const res = byakuya.update(0.02, { x: 640, y: 360 });
      assert.ok(res && Array.isArray(res.spawnProjectiles));
      assert.strictEqual(res.spawnProjectiles.length, 5);
      assert.strictEqual(res.spawnProjectiles[0].type, 'petal');

      const prevX = byakuya.x;
      const prevY = byakuya.y;
      byakuya.shunpoTimer = 0.01;
      byakuya.update(0.02, { x: 640, y: 360 });
      assert.ok(byakuya.x !== prevX || byakuya.y !== prevY, 'Shunpo shifts position');
    });

    it('4.3 parries slow slashes (< 620 px/s) and breaks on forced slash or fast strike', () => {
      const byakuya = Enemy.createByakuya(640 + 260, 360);
      const slowRes = byakuya.onHit(50, { x: 0, y: 1 }, 0, 400);
      assert.strictEqual(slowRes.ricochet, true);
      assert.strictEqual(byakuya.armorBroken, false);

      const fastRes = byakuya.onHit(80, { x: 0, y: 1 }, 0, 700, { isForcedSlash: true });
      assert.strictEqual(byakuya.armorBroken, true);
      assert.ok(!fastRes.ricochet);
    });
  });

  describe('5. Wave 7 Boss: Ulquiorra Cifer', () => {
    it('5.1 initializes via Enemy factory with Espada #4 stats', () => {
      const ulq = Enemy.createUlquiorra(640 + 270, 360);
      assert.ok(ulq instanceof UlquiorraBoss);
      assert.strictEqual(ulq.type, ENEMY_TYPES.BOSS_ULQUIORRA);
      assert.strictEqual(ulq.hp, 920);
      assert.strictEqual(ulq.scoreValue, 3500);
    });

    it('5.2 throws Lanza del Relampago javelin and charges/deflects Cero Oscuras', () => {
      const ulq = Enemy.createUlquiorra(640 + 270, 360);
      ulq.lanzaTimer = 0.01;
      const res = ulq.update(0.02, { x: 640, y: 360 });
      assert.ok(res && res.spawnProjectile);
      assert.strictEqual(res.spawnProjectile.type, 'lanza');

      // Charge & fire Cero Oscuras
      ulq.ceroOscurasTimer = 0.01;
      ulq.update(0.02, { x: 640, y: 360 });
      assert.strictEqual(ulq.isChargingCero(), true);

      ulq.update(2.0, { x: 640, y: 360 });
      assert.strictEqual(ulq.isCeroActive(), true);

      ulq.deflectCero();
      assert.strictEqual(ulq.isDeflected, true);
      assert.strictEqual(ulq.getCeroDamage(), 0);
      assert.ok(ulq.stunTimer >= 1.5);
    });
  });

  describe('6. Wave 10 Final Boss: Sosuke Aizen (2 Phases)', () => {
    it('6.1 spawns Kyoka Suigetsu mirage and Kurohitsugi spheres in Phase 1', () => {
      const aizen = Enemy.createAizen(640 + 270, 360);
      assert.ok(aizen instanceof AizenBoss);
      assert.strictEqual(aizen.phase, 1);
      assert.strictEqual(aizen.hp, 1400);

      aizen.illusionTimer = 0.01;
      const resMirage = aizen.update(0.02, { x: 640, y: 360 });
      assert.ok(resMirage && Array.isArray(resMirage.spawnEnemies));
      assert.strictEqual(resMirage.spawnEnemies[0].isMirage, true);
      assert.strictEqual(resMirage.spawnEnemies[0].isBoss, false);

      aizen.kurohitsugiTimer = 0.01;
      const resOrb = aizen.update(0.02, { x: 640, y: 360 });
      assert.ok(resOrb && Array.isArray(resOrb.spawnProjectiles));
      assert.strictEqual(resOrb.spawnProjectiles[0].type, 'kurohitsugi');
    });

    it('6.2 awakens Phase 2 Hogyoku form below 50% HP and charges Fragor beam', () => {
      const aizen = Enemy.createAizen(640 + 270, 360);
      aizen.onHit(750, { x: 0, y: 1 }, 0, 900, { isGetsugaWave: true });
      assert.strictEqual(aizen.phase, 2);
      assert.strictEqual(aizen.speed, 125);
      assert.ok(aizen.bossTitle.includes('PHASE II'));

      aizen.stunTimer = 0;
      aizen.fragorTimer = 0.01;
      aizen.update(0.02, { x: 640, y: 360 });
      assert.strictEqual(aizen.isChargingCero(), true);
    });
  });

  describe('7. Boss Projectiles, Slicer, ScoreManager & Game HUD', () => {
    it('7.1 initializes petal, lanza, and kurohitsugi projectiles with spread', () => {
      assert.ok(PROJECTILE_CONFIGS.petal);
      assert.ok(PROJECTILE_CONFIGS.lanza);
      assert.ok(PROJECTILE_CONFIGS.kurohitsugi);

      const lanza = new EnemyProjectile(200, 360, 640, 360, 'lanza');
      assert.strictEqual(lanza.damage, 22);
      assert.strictEqual(lanza.scoreValue, 250);

      const pLeft = new EnemyProjectile(200, 360, 640, 360, 'petal', { angleOffset: -0.14 });
      const pRight = new EnemyProjectile(200, 360, 640, 360, 'petal', { angleOffset: 0.14 });
      assert.ok(pLeft.vy < 0 && pRight.vy > 0, 'angleOffset produces symmetric spread');
    });

    it('7.2 Slicer cleanly bisects all new bosses into two DebrisPiece halves', () => {
      const bosses = [
        Enemy.createByakuya(300, 300),
        Enemy.createUlquiorra(300, 300),
        Enemy.createAizen(300, 300)
      ];
      for (const b of bosses) {
        const halves = Slicer.sliceEnemy(b, { x: 300, y: 300 }, Math.PI / 3, 750);
        assert.strictEqual(halves.length, 2);
        assert.ok(halves[0] instanceof DebrisPiece);
        assert.ok(halves[1] instanceof DebrisPiece);
      }
    });

    it('7.3 ScoreManager awards boss points and Game renders Boss HUD + purges mirages', () => {
      const sm = new ScoreManager();
      assert.strictEqual(sm.getBasePoints('boss_byakuya'), 2500);
      assert.strictEqual(sm.getBasePoints('boss_ulquiorra'), 3500);
      assert.strictEqual(sm.getBasePoints('boss_aizen'), 6000);

      const canvas = new MockCanvas();
      const game = new Game(canvas);
      game.startGame();
      game.spawnEnemy('boss_aizen');

      const boss = game.enemies.find(e => e.type === 'boss_aizen');
      assert.ok(boss, 'Aizen spawned into game.enemies');
      assert.ok(game.floatingTexts.some(ft => ft.text.includes('SOSUKE AIZEN')));

      // Add mirage and verify render draws Boss HUD bar
      const mirage = boss.createMirage();
      game.enemies.push(mirage);
      game.render(1.0);
      const ctxCalls = canvas.getContext('2d').calls;
      assert.ok(ctxCalls.some(c => c[0] === 'fillText' && String(c[1]).includes('SOSUKE AIZEN')));

      // Purge mirages cleans up illusions when boss dies
      game._purgeMirages();
      assert.strictEqual(game.enemies.some(e => e.isMirage), false);
    });
  });

});
