// 增强模块：补充敌人、道具、投射物、粒子，以及安全覆盖函数

// 安全覆盖 EnhancedEnemy 的受伤与死亡逻辑（修复未完整的方法）
if (typeof EnhancedEnemy !== 'undefined') {
  EnhancedEnemy.prototype.takeDamage = function(damage) {
    if (!this.alive) return;
    this.health -= (damage || 1);
    for (let i = 0; i < 4; i++) {
      this.game.particles.push(new Particle(
        this.x + (this.width || 20)/2,
        this.y + (this.height || 20)/2,
        this.game,
        '#FF3B30'
      ));
    }
    if (this.health <= 0) {
      this.die();
    }
  };

  EnhancedEnemy.prototype.die = function() {
    if (!this.alive) return;
    this.alive = false;
    for (let i = 0; i < 10; i++) {
      this.game.particles.push(new Particle(
        this.x + (this.width || 20)/2,
        this.y + (this.height || 20)/2,
        this.game,
        '#FFA500'
      ));
    }
  };
}

// 粒子与得分粒子
class Particle {
  constructor(x, y, game, color = '#FFD700') {
    this.x = x; this.y = y; this.game = game;
    this.color = color; this.life = 40;
    this.vx = (Math.random() - 0.5) * 4;
    this.vy = -Math.random() * 3;
    this.gravity = 0.15;
  }
  update() {
    this.vy += this.gravity;
    this.x += this.vx;
    this.y += this.vy;
    this.life--;
  }
  render() {
    const ctx = this.game.ctx;
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, 3, 3);
  }
}

class ScoreParticle extends Particle {
  constructor(x, y, game, text = '+100') {
    super(x, y, game, '#FFD700');
    this.text = text; this.life = 50; this.vy = -1.5; this.vx = 0;
  }
  render() {
    const ctx = this.game.ctx;
    ctx.fillStyle = '#FFD700';
    ctx.font = '12px monospace';
    ctx.fillText(this.text, this.x, this.y);
  }
}

// 投射物：火球
class Fireball {
  constructor(x, y, dir, game) {
    this.x = x; this.y = y; this.game = game;
    this.width = 10; this.height = 10;
    this.speed = 8; this.dir = dir === 'left' ? -1 : 1;
    this.active = true; this.bounce = 0;
    this.vx = this.speed * this.dir; this.vy = -2;
  }
  update() {
    if (!this.active) return;
    // 重力与弹跳
    this.vy += this.game.gravity * 0.3;
    this.x += this.vx; this.y += this.vy;
    // 平台碰撞简单处理
    for (const p of this.game.platforms) {
      if (this.x < p.x + p.width && this.x + this.width > p.x &&
          this.y < p.y + p.height && this.y + this.height > p.y) {
        // 与平台顶部接触则弹跳
        if (this.y + this.height - this.vy <= p.y) {
          this.y = p.y - this.height;
          this.vy = -Math.max(3, 6 - this.bounce);
          this.bounce++;
        } else {
          // 侧面命中则失效
          this.active = false;
        }
      }
    }
    // 击中敌人
    for (const e of this.game.enemies) {
      if (!e.alive) continue;
      if (this.x < e.x + e.width && this.x + this.width > e.x &&
          this.y < e.y + e.height && this.y + this.height > e.y) {
        e.takeDamage(1);
        this.active = false;
        this.game.addScore(50, false);
        break;
      }
    }
    // 击中Boss
    for (const b of this.game.bosses) {
      if (!b.alive) continue;
      if (this.x < b.x + b.width && this.x + this.width > b.x &&
          this.y < b.y + b.height && this.y + this.height > b.y) {
        b.takeDamage(1);
        this.active = false;
        break;
      }
    }
    // 出界
    if (this.x < 0 || this.x > this.game.levelWidth || this.y > this.game.height + 200) {
      this.active = false;
    }
  }
  render() {
    const ctx = this.game.ctx;
    ctx.fillStyle = '#FFA500';
    ctx.beginPath();
    ctx.arc(this.x + this.width/2, this.y + this.height/2, 6, 0, Math.PI*2);
    ctx.fill();
  }
}

// 简易敌人基类（用于本模块定义的新敌人）
class SimpleEnemy {
  constructor(x, y, game) {
    this.x = x; this.y = y; this.game = game;
    this.width = 28; this.height = 28; this.speed = 1.5;
    this.alive = true; this.health = 1; this.maxHealth = 1; this.scoreValue = 100;
    this.vx = 0; this.vy = 0;
  }
  update() { this.x += this.vx; this.y += this.vy; }
  render() { const c = this.game.ctx; c.fillStyle = '#999'; c.fillRect(this.x, this.y, this.width, this.height); }
  takeDamage(d=1){ this.health -= d; if(this.health<=0) this.die(); }
  die(){ this.alive=false; this.game.particles.push(new Particle(this.x,this.y,this.game,'#FF0000')); }
}

class Paratroopa extends SimpleEnemy {
  constructor(x,y,game){ super(x,y,game); this.width=30; this.height=30; this.speed=1.2; this.phase=0; }
  update(){ this.phase += 0.05; this.vy = Math.sin(this.phase)*0.8; this.vx = 0.8; super.update(); }
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#00BFFF'; ctx.fillRect(this.x,this.y,this.width,this.height); }
}

class Lakitu extends SimpleEnemy {
  constructor(x,y,game){ super(x,y,game); this.width=28; this.height=28; this.speed=1; }
  update(){ // 悬浮追踪
    const dir = this.game.player.x > this.x ? 1 : -1; this.vx = dir * 0.8; this.vy = Math.sin(this.game.gameTime*0.05)*0.5; super.update(); }
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#FFFF00'; ctx.fillRect(this.x,this.y,this.width,this.height); }
}

class BulletBill extends SimpleEnemy {
  constructor(x,y,game){ super(x,y,game); this.width=36; this.height=18; this.speed=4; this.vx = -this.speed; }
  update(){ super.update(); }
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#333'; ctx.fillRect(this.x,this.y,this.width,this.height); ctx.fillStyle='#fff'; ctx.fillRect(this.x+4,this.y+4,6,6); }
}

class HammerBro extends SimpleEnemy {
  constructor(x,y,game){ super(x,y,game); this.width=32; this.height=32; this.speed=1.0; this.throwCooldown=0; }
  update(){ const dir = this.game.player.x > this.x ? 1 : -1; this.vx = dir * 0.6; if(this.throwCooldown>0) this.throwCooldown--; else { this.throwCooldown=90; // 模拟投掷火球
      const fb = new Fireball(this.x + (dir>0?this.width:0), this.y, dir>0?'right':'left', this.game); this.game.projectiles.push(fb);
    } super.update(); }
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#8B4513'; ctx.fillRect(this.x,this.y,this.width,this.height); }
}

class DryBones extends SimpleEnemy {
  constructor(x,y,game){ super(x,y,game); this.width=28; this.height=32; this.resurrectTimer=0; }
  die(){ super.die(); this.resurrectTimer=180; }
  update(){ if(!this.alive){ if(this.resurrectTimer>0){ this.resurrectTimer--; if(this.resurrectTimer===0){ this.alive=true; this.health=this.maxHealth; } } return; } super.update(); }
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#CCCCCC'; ctx.fillRect(this.x,this.y,this.width,this.height); }
}

class Boo extends SimpleEnemy {
  constructor(x,y,game){ super(x,y,game); this.width=30; this.height=30; }
  update(){ // 简化：缓慢跟随
    const dir = this.game.player.x > this.x ? 1 : -1; this.vx = dir * 0.5; super.update(); }
  render(){ const ctx=this.game.ctx; ctx.fillStyle='rgba(255,255,255,0.7)'; ctx.fillRect(this.x,this.y,this.width,this.height); }
}

class PiranhaPlant extends SimpleEnemy {
  constructor(x,y,game){ super(x,y,game); this.width=28; this.height=40; this.baseY=y; this.timer=0; this.vx=0; this.vy=0; }
  update(){ this.timer++; this.y = this.baseY - Math.abs(Math.sin(this.timer*0.05))*20; }
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#32CD32'; ctx.fillRect(this.x,this.y,this.width,this.height); ctx.fillStyle='#FF0000'; ctx.fillRect(this.x+4,this.y,20,16); }
}

// 兼容增强版中引用的基础敌人：Goomba 与 Koopa
class Goomba extends SimpleEnemy {
  constructor(x,y,game,variant='basic'){ super(x,y,game); this.width=28; this.height=28; this.speed = variant==='giant'?1.0:1.5; this.vx = -this.speed; }
  update(){ super.update(); }
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#A0522D'; ctx.fillRect(this.x,this.y,this.width,this.height); }
}

class Koopa extends SimpleEnemy {
  constructor(x,y,game,variant='green'){ super(x,y,game); this.width=28; this.height=32; this.speed = variant==='red'?1.6:1.4; this.vx = -this.speed; }
  update(){ super.update(); }
  render(){ const ctx=this.game.ctx; ctx.fillStyle= (this.speed>1.5?'#FF0000':'#2E8B57'); ctx.fillRect(this.x,this.y,this.width,this.height); }
}

// Boss：库巴
class Bowser {
  constructor(x,y,game){ this.x=x; this.y=y; this.game=game; this.width=64; this.height=64; this.alive=true; this.health=50; this.maxHealth=50; this.name='库巴'; this.speed=1.2; this.vx=-this.speed; this.vy=0; }
  update(){ if(!this.alive) return; // 简单巡逻与喷火
    if (Math.random() < 0.02) { const dir = this.game.player.x > this.x ? 'right' : 'left'; const fb = new Fireball(this.x + (dir==='right'?this.width:0), this.y+20, dir, this.game); this.game.projectiles.push(fb); }
    this.x += this.vx; if(this.x < this.game.levelWidth - 300) this.vx = this.speed; if(this.x > this.game.levelWidth - 100) this.vx = -this.speed; }
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#8B0000'; ctx.fillRect(this.x,this.y,this.width,this.height); }
  takeDamage(d=1){ this.health -= d; if(this.health<=0){ this.alive=false; } }
}

// 道具
class Coin {
  constructor(x,y,game){ this.x=x; this.y=y; this.game=game; this.width=16; this.height=16; this.alive=true; this.scoreValue=20; }
  update(){}
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#FFD700'; ctx.beginPath(); ctx.arc(this.x+8,this.y+8,8,0,Math.PI*2); ctx.fill(); }
  collect(player){ this.alive=false; player.exp += 5; }
}

class Mushroom {
  constructor(x,y,game){ this.x=x; this.y=y; this.game=game; this.width=20; this.height=20; this.alive=true; this.scoreValue=100; }
  update(){ }
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#FF0000'; ctx.fillRect(this.x,this.y,this.width,this.height); }
  collect(player){ this.alive=false; player.state = 'big'; player.height = 48; }
}

class FireFlower {
  constructor(x,y,game){ this.x=x; this.y=y; this.game=game; this.width=20; this.height=20; this.alive=true; this.scoreValue=150; }
  update(){}
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#FFA500'; ctx.fillRect(this.x,this.y,this.width,this.height); }
  collect(player){ this.alive=false; player.state='fire'; player.effects.fireResist=600; }
}

class SuperStar {
  constructor(x,y,game){ this.x=x; this.y=y; this.game=game; this.width=18; this.height=18; this.alive=true; this.scoreValue=300; }
  update(){}
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#FFFF00'; ctx.fillRect(this.x,this.y,this.width,this.height); }
  collect(player){ this.alive=false; player.invulnerable=true; player.invulnerableTime=300; }
}

class OneUpMushroom {
  constructor(x,y,game){ this.x=x; this.y=y; this.game=game; this.width=20; this.height=20; this.alive=true; this.scoreValue=500; }
  update(){}
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#32CD32'; ctx.fillRect(this.x,this.y,this.width,this.height); }
  collect(player){ this.alive=false; player.game.lives++; document.getElementById('lives').textContent = player.game.lives; }
}

class CapeFeather {
  constructor(x,y,game){ this.x=x; this.y=y; this.game=game; this.width=20; this.height=14; this.alive=true; this.scoreValue=200; }
  update(){}
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#9370DB'; ctx.fillRect(this.x,this.y,this.width,this.height); }
  collect(player){ this.alive=false; player.state='cape'; player.effects.jumpBoost=600; }
}

class Hammer {
  constructor(x,y,game){ this.x=x; this.y=y; this.game=game; this.width=16; this.height=16; this.alive=true; this.scoreValue=150; }
  update(){}
  render(){ const ctx=this.game.ctx; ctx.fillStyle='#8B4513'; ctx.fillRect(this.x,this.y,this.width,this.height); }
  collect(player){ this.alive=false; player.state='hammer'; }
}

// 安全初始化（若未在 HTML 中设置）
if (typeof EnhancedMarioGame !== 'undefined') {
  if (!window.enhancedGame) {
    try { window.enhancedGame = new EnhancedMarioGame(); } catch(e){ console.error(e); }
  }
}