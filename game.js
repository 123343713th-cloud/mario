// 游戏主类
class MarioGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        // 游戏状态
        this.gameState = 'playing'; // playing, gameOver
        this.score = 0;
        this.lives = 3;
        this.time = 300;
        this.gameTime = 0;
        
        // 游戏对象
        this.player = null;
        this.platforms = [];
        this.enemies = [];
        this.items = [];
        this.particles = [];
        
        // 输入控制
        this.keys = {};
        this.camera = { x: 0, y: 0 };
        
        // 关卡数据
        this.levelWidth = 2400;
        this.gravity = 0.8;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.createLevel();
        this.createPlayer();
        this.gameLoop();
        this.startTimer();
    }
    
    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            if (e.key === ' ') {
                e.preventDefault();
                this.keys['space'] = true;
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
            if (e.key === ' ') {
                this.keys['space'] = false;
            }
        });
    }
    
    createLevel() {
        // 创建地面和平台
        this.platforms = [
            // 地面
            { x: 0, y: 350, width: 2400, height: 50, type: 'ground' },
            
            // 平台
            { x: 300, y: 280, width: 100, height: 20, type: 'platform' },
            { x: 500, y: 220, width: 100, height: 20, type: 'platform' },
            { x: 700, y: 280, width: 100, height: 20, type: 'platform' },
            { x: 900, y: 180, width: 150, height: 20, type: 'platform' },
            { x: 1200, y: 250, width: 100, height: 20, type: 'platform' },
            { x: 1400, y: 200, width: 100, height: 20, type: 'platform' },
            { x: 1600, y: 280, width: 100, height: 20, type: 'platform' },
            { x: 1800, y: 220, width: 150, height: 20, type: 'platform' },
            
            // 管道
            { x: 400, y: 250, width: 60, height: 100, type: 'pipe' },
            { x: 800, y: 250, width: 80, height: 100, type: 'pipe' },
            { x: 1300, y: 250, width: 60, height: 100, type: 'pipe' },
            
            // 砖块
            { x: 250, y: 300, width: 30, height: 30, type: 'brick' },
            { x: 280, y: 300, width: 30, height: 30, type: 'brick' },
            { x: 310, y: 300, width: 30, height: 30, type: 'brick' },
            { x: 600, y: 190, width: 30, height: 30, type: 'brick' },
            { x: 630, y: 190, width: 30, height: 30, type: 'brick' },
            { x: 1000, y: 150, width: 30, height: 30, type: 'brick' },
            { x: 1030, y: 150, width: 30, height: 30, type: 'brick' },
            { x: 1060, y: 150, width: 30, height: 30, type: 'brick' },
        ];
        
        // 创建敌人
        this.enemies = [
            new Goomba(450, 320, this),
            new Goomba(650, 320, this),
            new Goomba(1100, 320, this),
            new Goomba(1500, 320, this),
            new Koopa(900, 320, this),
            new Koopa(1700, 320, this),
        ];
        
        // 创建道具
        this.items = [
            new Mushroom(250, 270, this),
            new Mushroom(600, 160, this),
            new Flower(1000, 120, this),
        ];
    }
    
    createPlayer() {
        this.player = new Player(100, 300, this);
    }
    
    startTimer() {
        setInterval(() => {
            if (this.gameState === 'playing' && this.time > 0) {
                this.time--;
                document.getElementById('time').textContent = this.time;
                if (this.time <= 0) {
                    this.gameOver();
                }
            }
        }, 1000);
    }
    
    update() {
        if (this.gameState !== 'playing') return;
        
        this.gameTime++;
        
        // 更新玩家
        this.player.update();
        
        // 更新敌人
        this.enemies.forEach(enemy => enemy.update());
        
        // 更新道具
        this.items.forEach(item => item.update());
        
        // 更新粒子效果
        this.particles = this.particles.filter(particle => {
            particle.update();
            return particle.life > 0;
        });
        
        // 更新相机位置
        this.updateCamera();
        
        // 检查游戏结束条件
        if (this.player.y > this.height || this.player.x < -100) {
            this.loseLife();
        }
        
        // 检查胜利条件
        if (this.player.x > this.levelWidth - 200) {
            this.levelComplete();
        }
    }
    
    updateCamera() {
        // 相机跟随玩家
        const targetX = this.player.x - this.width / 3;
        this.camera.x = Math.max(0, Math.min(targetX, this.levelWidth - this.width));
    }
    
    render() {
        // 清空画布
        this.ctx.clearRect(0, 0, this.width, this.height);
        
        // 保存上下文状态
        this.ctx.save();
        
        // 应用相机变换
        this.ctx.translate(-this.camera.x, 0);
        
        // 绘制背景
        this.drawBackground();
        
        // 绘制平台
        this.platforms.forEach(platform => this.drawPlatform(platform));
        
        // 绘制道具
        this.items.forEach(item => item.render());
        
        // 绘制敌人
        this.enemies.forEach(enemy => enemy.render());
        
        // 绘制玩家
        this.player.render();
        
        // 绘制粒子效果
        this.particles.forEach(particle => particle.render());
        
        // 恢复上下文状态
        this.ctx.restore();
    }
    
    drawBackground() {
        // 绘制云朵
        this.drawCloud(200 - this.camera.x * 0.3, 50, 60);
        this.drawCloud(500 - this.camera.x * 0.3, 80, 80);
        this.drawCloud(800 - this.camera.x * 0.3, 40, 70);
        this.drawCloud(1200 - this.camera.x * 0.3, 60, 90);
        this.drawCloud(1600 - this.camera.x * 0.3, 70, 75);
    }
    
    drawCloud(x, y, size) {
        this.ctx.fillStyle = 'white';
        this.ctx.beginPath();
        this.ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
        this.ctx.arc(x + size * 0.3, y, size * 0.4, 0, Math.PI * 2);
        this.ctx.arc(x - size * 0.3, y, size * 0.4, 0, Math.PI * 2);
        this.ctx.arc(x + size * 0.1, y - size * 0.2, size * 0.3, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    drawPlatform(platform) {
        const { x, y, width, height, type } = platform;
        
        switch (type) {
            case 'ground':
                this.ctx.fillStyle = '#8B4513';
                this.ctx.fillRect(x, y, width, height);
                // 草地
                this.ctx.fillStyle = '#228B22';
                this.ctx.fillRect(x, y, width, 10);
                break;
                
            case 'platform':
                this.ctx.fillStyle = '#D2691E';
                this.ctx.fillRect(x, y, width, height);
                break;
                
            case 'pipe':
                this.ctx.fillStyle = '#228B22';
                this.ctx.fillRect(x, y, width, height);
                // 管道顶部
                this.ctx.fillStyle = '#32CD32';
                this.ctx.fillRect(x - 5, y, width + 10, 15);
                break;
                
            case 'brick':
                this.ctx.fillStyle = '#CD853F';
                this.ctx.fillRect(x, y, width, height);
                // 砖块纹理
                this.ctx.strokeStyle = '#8B4513';
                this.ctx.lineWidth = 2;
                this.ctx.strokeRect(x, y, width, height);
                this.ctx.beginPath();
                this.ctx.moveTo(x + width/2, y);
                this.ctx.lineTo(x + width/2, y + height);
                this.ctx.moveTo(x, y + height/2);
                this.ctx.lineTo(x + width, y + height/2);
                this.ctx.stroke();
                break;
        }
    }
    
    addScore(points) {
        this.score += points;
        document.getElementById('score').textContent = this.score;
    }
    
    loseLife() {
        this.lives--;
        document.getElementById('lives').textContent = this.lives;
        
        if (this.lives <= 0) {
            this.gameOver();
        } else {
            // 重置玩家位置
            this.player.x = 100;
            this.player.y = 300;
            this.player.velocityX = 0;
            this.player.velocityY = 0;
        }
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('gameOver').style.display = 'block';
    }
    
    levelComplete() {
        this.addScore(1000);
        this.addScore(this.time * 10); // 时间奖励
        alert('恭喜！关卡完成！');
        this.restart();
    }
    
    restart() {
        this.gameState = 'playing';
        this.score = 0;
        this.lives = 3;
        this.time = 300;
        this.gameTime = 0;
        
        document.getElementById('score').textContent = this.score;
        document.getElementById('lives').textContent = this.lives;
        document.getElementById('time').textContent = this.time;
        document.getElementById('gameOver').style.display = 'none';
        
        this.createLevel();
        this.createPlayer();
    }
    
    gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// 玩家类
class Player {
    constructor(x, y, game) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 40;
        this.velocityX = 0;
        this.velocityY = 0;
        this.speed = 5;
        this.jumpPower = 15;
        this.onGround = false;
        this.game = game;
        
        // 玩家状态
        this.state = 'small'; // small, big, fire
        this.facing = 'right';
        this.invulnerable = false;
        this.invulnerableTime = 0;
        
        // 动画
        this.animationFrame = 0;
        this.animationTimer = 0;
    }
    
    update() {
        this.handleInput();
        this.applyPhysics();
        this.checkCollisions();
        this.updateAnimation();
        this.updateInvulnerability();
    }
    
    handleInput() {
        if (this.game.keys['a'] || this.game.keys['arrowleft']) {
            this.velocityX = -this.speed;
            this.facing = 'left';
        } else if (this.game.keys['d'] || this.game.keys['arrowright']) {
            this.velocityX = this.speed;
            this.facing = 'right';
        } else {
            this.velocityX *= 0.8; // 摩擦力
        }
        
        if ((this.game.keys['w'] || this.game.keys['arrowup'] || this.game.keys['space']) && this.onGround) {
            this.velocityY = -this.jumpPower;
            this.onGround = false;
        }
    }
    
    applyPhysics() {
        // 应用重力
        this.velocityY += this.game.gravity;
        
        // 更新位置
        this.x += this.velocityX;
        this.y += this.velocityY;
        
        // 限制速度
        this.velocityY = Math.min(this.velocityY, 20);
    }
    
    checkCollisions() {
        this.onGround = false;
        
        // 检查与平台的碰撞
        this.game.platforms.forEach(platform => {
            if (this.isColliding(platform)) {
                this.resolveCollision(platform);
            }
        });
        
        // 检查与敌人的碰撞
        this.game.enemies.forEach((enemy, index) => {
            if (this.isColliding(enemy) && !this.invulnerable) {
                if (this.velocityY > 0 && this.y < enemy.y) {
                    // 踩踏敌人
                    this.velocityY = -10;
                    enemy.die();
                    this.game.enemies.splice(index, 1);
                    this.game.addScore(100);
                } else {
                    // 被敌人碰到
                    this.takeDamage();
                }
            }
        });
        
        // 检查与道具的碰撞
        this.game.items.forEach((item, index) => {
            if (this.isColliding(item)) {
                item.collect(this);
                this.game.items.splice(index, 1);
            }
        });
    }
    
    isColliding(obj) {
        return this.x < obj.x + obj.width &&
               this.x + this.width > obj.x &&
               this.y < obj.y + obj.height &&
               this.y + this.height > obj.y;
    }
    
    resolveCollision(platform) {
        const overlapX = Math.min(this.x + this.width - platform.x, platform.x + platform.width - this.x);
        const overlapY = Math.min(this.y + this.height - platform.y, platform.y + platform.height - this.y);
        
        if (overlapX < overlapY) {
            // 水平碰撞
            if (this.x < platform.x) {
                this.x = platform.x - this.width;
            } else {
                this.x = platform.x + platform.width;
            }
            this.velocityX = 0;
        } else {
            // 垂直碰撞
            if (this.y < platform.y) {
                this.y = platform.y - this.height;
                this.velocityY = 0;
                this.onGround = true;
            } else {
                this.y = platform.y + platform.height;
                this.velocityY = 0;
            }
        }
    }
    
    takeDamage() {
        if (this.invulnerable) return;
        
        if (this.state === 'big') {
            this.state = 'small';
            this.height = 40;
            this.invulnerable = true;
            this.invulnerableTime = 120;
        } else {
            this.game.loseLife();
        }
    }
    
    updateInvulnerability() {
        if (this.invulnerable) {
            this.invulnerableTime--;
            if (this.invulnerableTime <= 0) {
                this.invulnerable = false;
            }
        }
    }
    
    updateAnimation() {
        this.animationTimer++;
        if (this.animationTimer > 5) {
            this.animationTimer = 0;
            this.animationFrame = (this.animationFrame + 1) % 4;
        }
    }
    
    render() {
        const ctx = this.game.ctx;
        
        // 无敌闪烁效果
        if (this.invulnerable && Math.floor(this.invulnerableTime / 10) % 2 === 0) {
            return;
        }
        
        // 绘制马里奥
        ctx.fillStyle = this.state === 'small' ? '#FF6B6B' : '#FF4444';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 绘制帽子
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(this.x, this.y, this.width, 10);
        
        // 绘制眼睛
        ctx.fillStyle = '#000';
        if (this.facing === 'right') {
            ctx.fillRect(this.x + 20, this.y + 8, 4, 4);
        } else {
            ctx.fillRect(this.x + 6, this.y + 8, 4, 4);
        }
        
        // 绘制胡子（大马里奥）
        if (this.state === 'big') {
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(this.x + 8, this.y + 15, 14, 3);
        }
    }
}

// 敌人类（栗子怪）
class Goomba {
    constructor(x, y, game) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 30;
        this.velocityX = -1;
        this.game = game;
        this.alive = true;
        this.animationFrame = 0;
    }
    
    update() {
        if (!this.alive) return;
        
        this.x += this.velocityX;
        
        // 简单的AI：在平台边缘转向
        let onPlatform = false;
        this.game.platforms.forEach(platform => {
            if (this.x + this.width/2 > platform.x && 
                this.x + this.width/2 < platform.x + platform.width &&
                this.y + this.height >= platform.y &&
                this.y + this.height <= platform.y + platform.height + 5) {
                onPlatform = true;
            }
        });
        
        if (!onPlatform || this.x <= 0) {
            this.velocityX *= -1;
        }
        
        this.animationFrame = (this.animationFrame + 1) % 60;
    }
    
    render() {
        if (!this.alive) return;
        
        const ctx = this.game.ctx;
        
        // 绘制身体
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 绘制脚（动画）
        ctx.fillStyle = '#654321';
        const footOffset = Math.sin(this.animationFrame * 0.3) * 2;
        ctx.fillRect(this.x + 5, this.y + this.height - 5 + footOffset, 8, 5);
        ctx.fillRect(this.x + 17, this.y + this.height - 5 - footOffset, 8, 5);
        
        // 绘制眼睛
        ctx.fillStyle = '#FFF';
        ctx.fillRect(this.x + 8, this.y + 8, 6, 6);
        ctx.fillRect(this.x + 16, this.y + 8, 6, 6);
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + 10, this.y + 10, 2, 2);
        ctx.fillRect(this.x + 18, this.y + 10, 2, 2);
    }
    
    die() {
        this.alive = false;
        // 添加死亡粒子效果
        for (let i = 0; i < 5; i++) {
            this.game.particles.push(new Particle(
                this.x + this.width/2, 
                this.y + this.height/2, 
                this.game
            ));
        }
    }
}

// 敌人类（乌龟）
class Koopa {
    constructor(x, y, game) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 40;
        this.velocityX = -1.5;
        this.game = game;
        this.alive = true;
        this.shellMode = false;
        this.animationFrame = 0;
    }
    
    update() {
        if (!this.alive) return;
        
        this.x += this.velocityX;
        
        // 简单的AI：在平台边缘转向
        let onPlatform = false;
        this.game.platforms.forEach(platform => {
            if (this.x + this.width/2 > platform.x && 
                this.x + this.width/2 < platform.x + platform.width &&
                this.y + this.height >= platform.y &&
                this.y + this.height <= platform.y + platform.height + 5) {
                onPlatform = true;
            }
        });
        
        if (!onPlatform || this.x <= 0) {
            this.velocityX *= -1;
        }
        
        this.animationFrame = (this.animationFrame + 1) % 60;
    }
    
    render() {
        if (!this.alive) return;
        
        const ctx = this.game.ctx;
        
        // 绘制壳
        ctx.fillStyle = '#228B22';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 壳的纹理
        ctx.strokeStyle = '#006400';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.x, this.y, this.width, this.height);
        ctx.beginPath();
        ctx.moveTo(this.x + this.width/2, this.y);
        ctx.lineTo(this.x + this.width/2, this.y + this.height);
        ctx.moveTo(this.x, this.y + this.height/2);
        ctx.lineTo(this.x + this.width, this.y + this.height/2);
        ctx.stroke();
        
        // 绘制头部
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(this.x + 5, this.y + 5, 20, 15);
        
        // 绘制眼睛
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + 8, this.y + 8, 3, 3);
        ctx.fillRect(this.x + 19, this.y + 8, 3, 3);
    }
    
    die() {
        this.alive = false;
        // 添加死亡粒子效果
        for (let i = 0; i < 8; i++) {
            this.game.particles.push(new Particle(
                this.x + this.width/2, 
                this.y + this.height/2, 
                this.game
            ));
        }
    }
}

// 道具类（蘑菇）
class Mushroom {
    constructor(x, y, game) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 30;
        this.velocityX = 1;
        this.game = game;
        this.alive = true;
    }
    
    update() {
        if (!this.alive) return;
        
        this.x += this.velocityX;
        
        // 简单的移动逻辑
        if (this.x <= 0 || this.x >= this.game.levelWidth - this.width) {
            this.velocityX *= -1;
        }
    }
    
    render() {
        if (!this.alive) return;
        
        const ctx = this.game.ctx;
        
        // 绘制蘑菇
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 蘑菇顶部
        ctx.fillStyle = '#FF4444';
        ctx.beginPath();
        ctx.arc(this.x + this.width/2, this.y + this.height/3, this.width/2, 0, Math.PI * 2);
        ctx.fill();
        
        // 蘑菇点
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(this.x + this.width/3, this.y + this.height/4, 3, 0, Math.PI * 2);
        ctx.arc(this.x + this.width*2/3, this.y + this.height/4, 3, 0, Math.PI * 2);
        ctx.fill();
    }
    
    collect(player) {
        this.alive = false;
        player.state = 'big';
        player.height = 50;
        this.game.addScore(1000);
        
        // 添加收集粒子效果
        for (let i = 0; i < 10; i++) {
            this.game.particles.push(new Particle(
                this.x + this.width/2, 
                this.y + this.height/2, 
                this.game,
                '#FFD700'
            ));
        }
    }
}

// 道具类（花朵）
class Flower {
    constructor(x, y, game) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 30;
        this.game = game;
        this.alive = true;
        this.animationFrame = 0;
    }
    
    update() {
        if (!this.alive) return;
        this.animationFrame = (this.animationFrame + 1) % 60;
    }
    
    render() {
        if (!this.alive) return;
        
        const ctx = this.game.ctx;
        const bounce = Math.sin(this.animationFrame * 0.2) * 3;
        
        // 绘制花茎
        ctx.fillStyle = '#228B22';
        ctx.fillRect(this.x + this.width/2 - 2, this.y + this.height/2, 4, this.height/2);
        
        // 绘制花朵
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(this.x + this.width/2, this.y + this.height/3 + bounce, this.width/3, 0, Math.PI * 2);
        ctx.fill();
        
        // 花瓣
        const colors = ['#FF69B4', '#FF1493', '#DC143C', '#B22222'];
        for (let i = 0; i < 4; i++) {
            ctx.fillStyle = colors[i];
            const angle = (i * Math.PI / 2) + (this.animationFrame * 0.05);
            const petalX = this.x + this.width/2 + Math.cos(angle) * 8;
            const petalY = this.y + this.height/3 + Math.sin(angle) * 8 + bounce;
            ctx.beginPath();
            ctx.arc(petalX, petalY, 6, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    collect(player) {
        this.alive = false;
        this.game.addScore(500);
        
        // 添加收集粒子效果
        for (let i = 0; i < 15; i++) {
            this.game.particles.push(new Particle(
                this.x + this.width/2, 
                this.y + this.height/2, 
                this.game,
                '#FF69B4'
            ));
        }
    }
}

// 粒子效果类
class Particle {
    constructor(x, y, game, color = '#FFD700') {
        this.x = x;
        this.y = y;
        this.velocityX = (Math.random() - 0.5) * 8;
        this.velocityY = (Math.random() - 0.5) * 8;
        this.life = 30;
        this.maxLife = 30;
        this.game = game;
        this.color = color;
        this.size = Math.random() * 4 + 2;
    }
    
    update() {
        this.x += this.velocityX;
        this.y += this.velocityY;
        this.velocityY += 0.2; // 重力
        this.life--;
    }
    
    render() {
        const ctx = this.game.ctx;
        const alpha = this.life / this.maxLife;
        
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// 全局函数
function restartGame() {
    if (window.game) {
        window.game.restart();
    }
}

// 初始化游戏
window.addEventListener('load', () => {
    window.game = new MarioGame();
});