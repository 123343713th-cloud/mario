// 游戏主类 - 增强版
class EnhancedMarioGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        // 游戏状态
        this.gameState = 'loading'; // loading, playing, paused, gameOver, levelComplete
        this.score = 0;
        this.lives = 3;
        this.time = 400;
        this.level = '1-1';
        this.combo = 0;
        this.maxCombo = 0;
        this.enemiesDefeated = 0;
        this.gameTime = 0;
        this.loadingProgress = 0;

        // Supabase 会话标识与玩家名（可按需修改存储策略）
        try {
            this.sessionId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : (Math.random().toString(36).slice(2) + Date.now());
        } catch(_) {
            this.sessionId = Math.random().toString(36).slice(2) + Date.now();
        }
        this.playerName = (typeof localStorage !== 'undefined' && localStorage.getItem('playerName')) || '123343713th-cloud';
        
        // 游戏对象
        this.player = null;
        this.platforms = [];
        this.enemies = [];
        this.items = [];
        this.particles = [];
        this.projectiles = [];
        this.decorations = [];
        this.checkpoints = [];
        this.bosses = [];
        
        // 输入控制
        this.keys = {};
        this.camera = { x: 0, y: 0 };
        this.minimap = { x: 0, y: 0, width: 150, height: 40 };
        
        // 关卡数据
        this.levelWidth = 4800; // 大幅增加关卡长度
        this.levelHeight = 600;
        this.gravity = 0.8;
        
        // 音效系统
        this.sounds = {};
        this.musicVolume = 0.3;
        this.soundVolume = 0.5;
        
        // 成就系统
        this.achievements = {
            firstKill: false,
            comboMaster: false,
            speedRunner: false,
            collector: false,
            survivor: false
        };
        
        // 性能优化
        this.frameRate = 60;
        this.lastFrameTime = 0;
        this.deltaTime = 0;
        
        // 精灵加载器（若未引入模块则为 null）
        this.spriteLoader = (typeof window !== 'undefined' && window.SpriteLoader) ? new window.SpriteLoader() : null;

        this.init();
    }
    
    async init() {
        this.setupEventListeners();
        await this.loadAssets();
        // 加载用户提供的正版马里奥素材（若不存在将自动回退）
        if (this.spriteLoader && this.spriteLoader.loadAll) {
            await this.spriteLoader.loadAll({
                mario: 'assets/mario.png',
                mario_big: 'assets/mario_big.png',
                mario_fire: 'assets/mario_fire.png',
                mario_cape: 'assets/mario_cape.png',
                mario_hammer: 'assets/mario_hammer.png'
            });
        }
        this.createWorld();
        this.createPlayer();
        this.startLoading();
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
            if (e.key === 'Shift') {
                this.keys['shift'] = true;
            }
            
            // 技能快捷键
            if (this.gameState === 'playing') {
                switch(e.key.toLowerCase()) {
                    case 'q': this.player.useSkill('fireball'); break;
                    case 'e': this.player.useSkill('dash'); break;
                    case 'r': this.player.useSkill('superJump'); break;
                    case 'f': this.player.useSkill('shield'); break;
                }
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
            if (e.key === ' ') {
                this.keys['space'] = false;
            }
            if (e.key === 'Shift') {
                this.keys['shift'] = false;
            }
        });
        
        // 技能面板点击事件
        document.getElementById('skill1').addEventListener('click', () => {
            if (this.gameState === 'playing') this.player.useSkill('fireball');
        });
        document.getElementById('skill2').addEventListener('click', () => {
            if (this.gameState === 'playing') this.player.useSkill('dash');
        });
        document.getElementById('skill3').addEventListener('click', () => {
            if (this.gameState === 'playing') this.player.useSkill('superJump');
        });
        document.getElementById('skill4').addEventListener('click', () => {
            if (this.gameState === 'playing') this.player.useSkill('shield');
        });
    }
    
    async loadAssets() {
        // 模拟加载资源
        for (let i = 0; i <= 100; i += 5) {
            this.loadingProgress = i;
            document.getElementById('loadingProgress').style.width = i + '%';
            await new Promise(resolve => setTimeout(resolve, 50));
        }
    }
    
    startLoading() {
        setTimeout(() => {
            this.gameState = 'playing';
            document.getElementById('loadingScreen').style.display = 'none';
            this.showAchievement('🍄 冒险开始！', '欢迎来到超级马里奥世界！');
        }, 3000);
    }
    
    createWorld() {
        this.createPlatforms();
        this.createEnemies();
        this.createItems();
        this.createDecorations();
        this.createCheckpoints();
        this.createBosses();
    }
    
    createPlatforms() {
        this.platforms = [
            // 地面 - 大幅延长
            { x: 0, y: 550, width: 4800, height: 50, type: 'ground', theme: 'grassland' },
            
            // 第一区域 - 新手教学
            { x: 200, y: 450, width: 120, height: 20, type: 'platform', theme: 'grassland' },
            { x: 400, y: 380, width: 100, height: 20, type: 'platform', theme: 'grassland' },
            { x: 600, y: 320, width: 150, height: 20, type: 'platform', theme: 'grassland' },
            
            // 第二区域 - 中等难度
            { x: 800, y: 480, width: 80, height: 20, type: 'platform', theme: 'grassland' },
            { x: 950, y: 400, width: 100, height: 20, type: 'platform', theme: 'grassland' },
            { x: 1100, y: 330, width: 120, height: 20, type: 'platform', theme: 'grassland' },
            { x: 1280, y: 260, width: 100, height: 20, type: 'platform', theme: 'grassland' },
            
            // 第三区域 - 高难度跳跃
            { x: 1500, y: 500, width: 60, height: 20, type: 'platform', theme: 'sky' },
            { x: 1650, y: 420, width: 60, height: 20, type: 'platform', theme: 'sky' },
            { x: 1800, y: 340, width: 60, height: 20, type: 'platform', theme: 'sky' },
            { x: 1950, y: 260, width: 60, height: 20, type: 'platform', theme: 'sky' },
            { x: 2100, y: 180, width: 80, height: 20, type: 'platform', theme: 'sky' },
            
            // 第四区域 - 城堡主题
            { x: 2300, y: 480, width: 100, height: 20, type: 'platform', theme: 'castle' },
            { x: 2500, y: 400, width: 100, height: 20, type: 'platform', theme: 'castle' },
            { x: 2700, y: 320, width: 120, height: 20, type: 'platform', theme: 'castle' },
            { x: 2950, y: 240, width: 100, height: 20, type: 'platform', theme: 'castle' },
            
            // 第五区域 - 地下主题
            { x: 3200, y: 520, width: 80, height: 20, type: 'platform', theme: 'underground' },
            { x: 3400, y: 450, width: 80, height: 20, type: 'platform', theme: 'underground' },
            { x: 3600, y: 380, width: 100, height: 20, type: 'platform', theme: 'underground' },
            { x: 3800, y: 310, width: 80, height: 20, type: 'platform', theme: 'underground' },
            
            // 第六区域 - 天空主题
            { x: 4000, y: 500, width: 60, height: 20, type: 'platform', theme: 'sky' },
            { x: 4150, y: 420, width: 60, height: 20, type: 'platform', theme: 'sky' },
            { x: 4300, y: 340, width: 60, height: 20, type: 'platform', theme: 'sky' },
            { x: 4450, y: 260, width: 80, height: 20, type: 'platform', theme: 'sky' },
            
            // Boss区域
            { x: 4600, y: 480, width: 200, height: 20, type: 'platform', theme: 'boss' },
            
            // 管道系统
            { x: 350, y: 450, width: 80, height: 100, type: 'pipe', theme: 'grassland' },
            { x: 750, y: 450, width: 100, height: 100, type: 'pipe', theme: 'grassland' },
            { x: 1400, y: 450, width: 80, height: 100, type: 'pipe', theme: 'grassland' },
            { x: 3200, y: 450, width: 120, height: 100, type: 'pipe', theme: 'underground' },
            
            // 砖块系统
            { x: 250, y: 400, width: 30, height: 30, type: 'brick', theme: 'grassland', item: 'coin' },
            { x: 280, y: 400, width: 30, height: 30, type: 'brick', theme: 'grassland', item: 'mushroom' },
            { x: 310, y: 400, width: 30, height: 30, type: 'brick', theme: 'grassland' },
            { x: 850, y: 350, width: 30, height: 30, type: 'brick', theme: 'grassland', item: 'fireflower' },
            { x: 880, y: 350, width: 30, height: 30, type: 'brick', theme: 'grassland' },
            { x: 910, y: 350, width: 30, height: 30, type: 'brick', theme: 'grassland', item: 'star' },
            
            // 移动平台
            { x: 1600, y: 200, width: 100, height: 20, type: 'movingPlatform', theme: 'sky', moveSpeed: 1, moveRange: 200 },
            { x: 2400, y: 300, width: 80, height: 20, type: 'movingPlatform', theme: 'castle', moveSpeed: 1.5, moveRange: 150 },
            
            // 隐藏区域
            { x: 3700, y: 400, width: 200, height: 20, type: 'hiddenPlatform', theme: 'secret' },
        ];
    }
    
    createEnemies() {
        this.enemies = [
            // 第一区域 - 简单敌人
            new Goomba(300, 520, this, 'basic'),
            new Goomba(500, 520, this, 'basic'),
            new Koopa(700, 520, this, 'basic'),
            
            // 第二区域 - 混合敌人
            new Goomba(900, 520, this, 'winged'),
            new Koopa(1100, 520, this, 'red'),
            new Paratroopa(1200, 300, this),
            new Lakitu(1300, 200, this),
            
            // 第三区域 - 飞行敌人
            new Paratroopa(1700, 280, this),
            new BulletBill(1900, 300, this),
            new BulletBill(1950, 150, this),
            
            // 第四区域 - 城堡敌人
            new HammerBro(2400, 450, this),
            new DryBones(2600, 520, this),
            new Boo(2800, 300, this),
            
            // 第五区域 - 地下敌人
            new Goomba(3300, 490, this, 'giant'),
            new Koopa(3500, 490, this, 'spiny'),
            new PiranhaPlant(3400, 520, this),
            
            // 第六区域 - 精英敌人
            new Paratroopa(4100, 450, this),
            new BulletBill(4200, 200, this),
            new Lakitu(4300, 150, this),
            
            // Boss区域前
            new HammerBro(4500, 450, this),
            new DryBones(4550, 520, this),
        ];
    }
    
    createItems() {
        this.items = [
            // 基础道具
            new Coin(150, 500, this),
            new Coin(180, 500, this),
            new Coin(210, 500, this),
            new Mushroom(250, 370, this),
            new FireFlower(600, 290, this),
            new SuperStar(800, 200, this),
            
            // 高级道具
            new OneUpMushroom(1000, 350, this),
            new CapeFeather(1200, 250, this),
            new Hammer(1400, 300, this),
            
            // 隐藏道具
            new SuperStar(3700, 350, this),
            new OneUpMushroom(3750, 350, this),
            new CapeFeather(3800, 350, this),
            
            // Boss区域道具
            new SuperStar(4650, 400, this),
            new OneUpMushroom(4700, 400, this),
        ];
    }
    
    createDecorations() {
        this.decorations = [
            // 云朵装饰
            { x: 300, y: 80, type: 'cloud', size: 'large' },
            { x: 700, y: 60, type: 'cloud', size: 'medium' },
            { x: 1200, y: 100, type: 'cloud', size: 'large' },
            { x: 1800, y: 50, type: 'cloud', size: 'small' },
            { x: 2400, y: 90, type: 'cloud', size: 'medium' },
            { x: 3200, y: 70, type: 'cloud', size: 'large' },
            { x: 4000, y: 60, type: 'cloud', size: 'medium' },
            
            // 山丘装饰
            { x: 500, y: 550, type: 'hill', size: 'medium' },
            { x: 1100, y: 550, type: 'hill', size: 'large' },
            { x: 2000, y: 550, type: 'hill', size: 'small' },
            
            // 树木装饰
            { x: 150, y: 520, type: 'tree', variant: 'oak' },
            { x: 850, y: 520, type: 'tree', variant: 'pine' },
            { x: 1350, y: 520, type: 'tree', variant: 'oak' },
            { x: 2150, y: 520, type: 'tree', variant: 'palm' },
            
            // 城堡装饰
            { x: 2350, y: 400, type: 'castle', size: 'small' },
            { x: 2750, y: 350, type: 'castle', size: 'tower' },
            
            // 地下装饰
            { x: 3250, y: 300, type: 'crystal', color: 'blue' },
            { x: 3550, y: 250, type: 'crystal', color: 'red' },
            { x: 3850, y: 200, type: 'crystal', color: 'green' },
        ];
    }
    
    createCheckpoints() {
        this.checkpoints = [
            { x: 800, y: 550, width: 40, height: 50, activated: false },
            { x: 1600, y: 550, width: 40, height: 50, activated: false },
            { x: 2400, y: 550, width: 40, height: 50, activated: false },
            { x: 3200, y: 550, width: 40, height: 50, activated: false },
            { x: 4000, y: 550, width: 40, height: 50, activated: false },
        ];
    }
    
    createBosses() {
        this.bosses = [
            new Bowser(4700, 450, this),
        ];
    }
    
    createPlayer() {
        this.player = new EnhancedPlayer(100, 450, this);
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
        this.deltaTime = Date.now() - this.lastFrameTime;
        this.lastFrameTime = Date.now();
        
        // 更新玩家
        this.player.update();
        
        // 更新敌人
        this.enemies.forEach((enemy, index) => {
            if (enemy.alive) {
                enemy.update();
            } else {
                this.enemies.splice(index, 1);
            }
        });
        
        // 更新Boss
        this.bosses.forEach(boss => {
            if (boss.alive) {
                boss.update();
            }
        });
        
        // 更新道具
        this.items.forEach((item, index) => {
            if (item.alive) {
                item.update();
            } else {
                this.items.splice(index, 1);
            }
        });
        
        // 更新投射物
        this.projectiles.forEach((projectile, index) => {
            if (projectile.active) {
                projectile.update();
            } else {
                this.projectiles.splice(index, 1);
            }
        });
        
        // 更新粒子效果
        this.particles = this.particles.filter(particle => {
            particle.update();
            return particle.life > 0;
        });
        
        // 更新相机
        this.updateCamera();
        this.updateMinimap();
        
        // 检查游戏结束条件
        if (this.player.y > this.height + 200 || this.player.x < -200) {
            this.loseLife();
        }
        
        // 检查胜利条件
        if (this.player.x > this.levelWidth - 200) {
            this.levelComplete();
        }
        
        // 检查成就
        this.checkAchievements();
    }
    
    updateCamera() {
        const targetX = this.player.x - this.width / 3;
        this.camera.x = Math.max(0, Math.min(targetX, this.levelWidth - this.width));
    }
    
    updateMinimap() {
        const minimapCanvas = document.getElementById('minimapCanvas');
        const minimapCtx = minimapCanvas.getContext('2d');
        
        minimapCtx.clearRect(0, 0, 150, 40);
        
        // 绘制关卡概览
        minimapCtx.fillStyle = 'rgba(255,255,255,0.1)';
        minimapCtx.fillRect(0, 0, 150, 40);
        
        // 绘制玩家位置
        const playerPos = (this.player.x / this.levelWidth) * 150;
        minimapCtx.fillStyle = '#FFD700';
        minimapCtx.fillRect(playerPos - 2, 15, 4, 10);
        
        // 绘制Boss位置
        this.bosses.forEach(boss => {
            if (boss.alive) {
                const bossPos = (boss.x / this.levelWidth) * 150;
                minimapCtx.fillStyle = '#FF0000';
                minimapCtx.fillRect(bossPos - 3, 10, 6, 20);
            }
        });
    }
    
    checkAchievements() {
        if (this.enemiesDefeated >= 1 && !this.achievements.firstKill) {
            this.achievements.firstKill = true;
            this.showAchievement('🏆 首次击杀', '击败了第一个敌人！');
        }
        
        if (this.combo >= 10 && !this.achievements.comboMaster) {
            this.achievements.comboMaster = true;
            this.showAchievement('🏆 连击大师', '达成了10连击！');
        }
        
        if (this.time >= 350 && !this.achievements.speedRunner) {
            this.achievements.speedRunner = true;
            this.showAchievement('🏆 极速冲刺', '快速通过关卡！');
        }
    }
    
    showAchievement(title, description) {
        const popup = document.getElementById('achievementPopup');
        popup.innerHTML = `<div>${title}</div><div style="font-size: 8px; margin-top: 5px;">${description}</div>`;
        popup.style.display = 'block';
        
        // 上报到 Supabase（非阻塞）
        if (typeof window !== 'undefined' && window.SupabaseGame) {
            window.SupabaseGame.saveAchievement({
                sessionId: this.sessionId,
                title,
                description,
                playerName: this.playerName
            });
        }

        setTimeout(() => {
            popup.style.display = 'none';
        }, 2000);
    }
    
    render() {
        this.ctx.clearRect(0, 0, this.width, this.height);
        this.ctx.save();
        this.ctx.translate(-this.camera.x, 0);
        
        // 绘制背景主题
        this.drawThemedBackground();
        
        // 绘制装饰
        this.renderDecorations();
        
        // 绘制平台
        this.platforms.forEach(platform => this.drawPlatform(platform));
        
        // 绘制检查点
        this.checkpoints.forEach(checkpoint => this.drawCheckpoint(checkpoint));
        
        // 绘制道具
        this.items.forEach(item => item.render());
        
        // 绘制敌人
        this.enemies.forEach(enemy => enemy.render());
        
        // 绘制Boss
        this.bosses.forEach(boss => boss.render());
        
        // 绘制投射物
        this.projectiles.forEach(projectile => projectile.render());
        
        // 绘制玩家
        this.player.render();
        
        // 绘制粒子效果
        this.particles.forEach(particle => particle.render());
        
        this.ctx.restore();
        
        // 绘制Boss血条
        this.renderBossUI();
    }
    
    drawThemedBackground() {
        const cameraSection = Math.floor(this.camera.x / 800);
        
        // 根据区域绘制不同背景
        if (cameraSection < 2) {
            this.drawGrasslandBackground();
        } else if (cameraSection < 4) {
            this.drawSkyBackground();
        } else if (cameraSection < 6) {
            this.drawCastleBackground();
        } else if (cameraSection < 8) {
            this.drawUndergroundBackground();
        } else {
            this.drawBossBackground();
        }
    }
    
    drawGrasslandBackground() {
        // 天空渐变
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#87CEEB');
        gradient.addColorStop(0.7, '#98FB98');
        gradient.addColorStop(1, '#8B4513');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(this.camera.x, 0, this.width, this.height);
        
        // 太阳
        this.ctx.fillStyle = '#FFD700';
        this.ctx.beginPath();
        this.ctx.arc(this.camera.x + 100, 80, 40, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    drawSkyBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#4A90E2');
        gradient.addColorStop(1, '#87CEEB');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(this.camera.x, 0, this.width, this.height);
    }
    
    drawCastleBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#2C3E50');
        gradient.addColorStop(1, '#34495E');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(this.camera.x, 0, this.width, this.height);
    }
    
    drawUndergroundBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#1A1A1A');
        gradient.addColorStop(1, '#2C3E50');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(this.camera.x, 0, this.width, this.height);
    }
    
    drawBossBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#8B0000');
        gradient.addColorStop(1, '#4B0000');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(this.camera.x, 0, this.width, this.height);
    }
    
    renderDecorations() {
        this.decorations.forEach(deco => {
            if (deco.x >= this.camera.x - 100 && deco.x <= this.camera.x + this.width + 100) {
                this.drawDecoration(deco);
            }
        });
    }
    
    drawDecoration(deco) {
        switch(deco.type) {
            case 'cloud':
                this.drawCloud(deco.x, deco.y, deco.size);
                break;
            case 'hill':
                this.drawHill(deco.x, deco.y, deco.size);
                break;
            case 'tree':
                this.drawTree(deco.x, deco.y, deco.variant);
                break;
            case 'castle':
                this.drawCastle(deco.x, deco.y, deco.size);
                break;
            case 'crystal':
                this.drawCrystal(deco.x, deco.y, deco.color);
                break;
        }
    }
    
    drawCloud(x, y, size) {
        const sizes = { small: 40, medium: 60, large: 80 };
        const cloudSize = sizes[size] || 60;
        
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.beginPath();
        this.ctx.arc(x, y, cloudSize * 0.5, 0, Math.PI * 2);
        this.ctx.arc(x + cloudSize * 0.3, y, cloudSize * 0.4, 0, Math.PI * 2);
        this.ctx.arc(x - cloudSize * 0.3, y, cloudSize * 0.4, 0, Math.PI * 2);
        this.ctx.arc(x + cloudSize * 0.1, y - cloudSize * 0.2, cloudSize * 0.3, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    drawHill(x, y, size) {
        const sizes = { small: 60, medium: 80, large: 100 };
        const hillSize = sizes[size] || 80;
        
        this.ctx.fillStyle = '#228B22';
        this.ctx.beginPath();
        this.ctx.arc(x, y, hillSize, Math.PI, 0);
        this.ctx.fill();
    }
    
    drawTree(x, y, variant) {
        // 树干
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(x + 8, y - 30, 14, 30);
        
        // 树冠
        const colors = { oak: '#228B22', pine: '#006400', palm: '#32CD32' };
        this.ctx.fillStyle = colors[variant] || '#228B22';
        this.ctx.beginPath();
        this.ctx.arc(x + 15, y - 40, 20, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    drawCastle(x, y, size) {
        const sizes = { small: 40, tower: 60 };
        const castleSize = sizes[size] || 40;
        
        this.ctx.fillStyle = '#696969';
        this.ctx.fillRect(x, y - castleSize, castleSize, castleSize);
        
        // 塔顶
        this.ctx.fillStyle = '#8B0000';
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - castleSize);
        this.ctx.lineTo(x + castleSize/2, y - castleSize - 15);
        this.ctx.lineTo(x + castleSize, y - castleSize);
        this.ctx.fill();
    }
    
    drawCrystal(x, y, color) {
        const colors = { blue: '#4169E1', red: '#DC143C', green: '#32CD32' };
        this.ctx.fillStyle = colors[color] || '#4169E1';
        this.ctx.beginPath();
        this.ctx.moveTo(x, y);
        this.ctx.lineTo(x - 10, y + 20);
        this.ctx.lineTo(x, y + 40);
        this.ctx.lineTo(x + 10, y + 20);
        this.ctx.closePath();
        this.ctx.fill();
    }
    
    drawPlatform(platform) {
        const { x, y, width, height, type, theme } = platform;
        
        switch(type) {
            case 'ground':
                this.drawGround(x, y, width, height, theme);
                break;
            case 'platform':
                this.drawThemedPlatform(x, y, width, height, theme);
                break;
            case 'pipe':
                this.drawPipe(x, y, width, height, theme);
                break;
            case 'brick':
                this.drawBrick(x, y, width, height, theme, platform.item);
                break;
            case 'movingPlatform':
                this.drawMovingPlatform(x, y, width, height, theme);
                break;
            case 'hiddenPlatform':
                this.drawHiddenPlatform(x, y, width, height);
                break;
        }
    }
    
    drawGround(x, y, width, height, theme) {
        const colors = {
            grassland: { top: '#228B22', body: '#8B4513' },
            sky: { top: '#87CEEB', body: '#696969' },
            castle: { top: '#696969', body: '#2F4F4F' },
            underground: { top: '#654321', body: '#4B3621' },
            boss: { top: '#8B0000', body: '#4B0000' }
        };
        
        const themeColors = colors[theme] || colors.grassland;
        
        // 地面主体
        this.ctx.fillStyle = themeColors.body;
        this.ctx.fillRect(x, y, width, height);
        
        // 草地/表面
        this.ctx.fillStyle = themeColors.top;
        this.ctx.fillRect(x, y, width, 10);
    }
    
    drawThemedPlatform(x, y, width, height, theme) {
        const colors = {
            grassland: '#D2691E',
            sky: '#87CEEB',
            castle: '#696969',
            underground: '#8B4513',
            boss: '#8B0000'
        };
        
        this.ctx.fillStyle = colors[theme] || '#D2691E';
        this.ctx.fillRect(x, y, width, height);
        
        // 平台边缘高光
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.fillRect(x, y, width, 2);
    }
    
    drawPipe(x, y, width, height, theme) {
        const colors = {
            grassland: { body: '#228B22', top: '#32CD32' },
            underground: { body: '#654321', top: '#8B4513' }
        };
        
        const pipeColors = colors[theme] || colors.grassland;
        
        // 管道主体
        this.ctx.fillStyle = pipeColors.body;
        this.ctx.fillRect(x, y, width, height);
        
        // 管道顶部
        this.ctx.fillStyle = pipeColors.top;
        this.ctx.fillRect(x - 5, y, width + 10, 15);
        
        // 管道高光
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        this.ctx.fillRect(x + 5, y, 10, height);
    }
    
    drawBrick(x, y, width, height, theme, item) {
        const colors = {
            grassland: '#CD853F',
            sky: '#87CEEB',
            castle: '#A0A0A0',
            underground: '#8B7355'
        };
        
        this.ctx.fillStyle = colors[theme] || '#CD853F';
        this.ctx.fillRect(x, y, width, height);
        
        // 砖块纹理
        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x, y, width, height);
        this.ctx.beginPath();
        this.ctx.moveTo(x + width/2, y);
        this.ctx.lineTo(x + width/2, y + height);
        this.ctx.moveTo(x, y + height/2);
        this.ctx.lineTo(x + width, y + height/2);
        this.ctx.stroke();
        
        // 特殊砖块标记
        if (item) {
            this.ctx.fillStyle = 'rgba(255, 215, 0, 0.5)';
            this.ctx.beginPath();
            this.ctx.arc(x + width/2, y + height/2, 5, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
    
    drawMovingPlatform(x, y, width, height, theme) {
        this.ctx.fillStyle = theme === 'sky' ? '#4169E1' : '#8B4513';
        this.ctx.fillRect(x, y, width, height);
        
        // 移动平台标记
        this.ctx.fillStyle = '#FFD700';
        this.ctx.beginPath();
        this.ctx.moveTo(x + width/2 - 5, y);
        this.ctx.lineTo(x + width/2 + 5, y);
        this.ctx.lineTo(x + width/2, y - 8);
        this.ctx.fill();
    }
    
    drawHiddenPlatform(x, y, width, height) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.fillRect(x, y, width, height);
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.strokeRect(x, y, width, height);
    }
    
    drawCheckpoint(checkpoint) {
        if (!checkpoint.activated) {
            this.ctx.fillStyle = 'rgba(128, 128, 128, 0.7)';
        } else {
            this.ctx.fillStyle = 'rgba(255, 215, 0, 0.8)';
        }
        
        this.ctx.fillRect(checkpoint.x, checkpoint.y, checkpoint.width, checkpoint.height);
        
        // 旗杆
        this.ctx.fillStyle = checkpoint.activated ? '#FFD700' : '#808080';
        this.ctx.fillRect(checkpoint.x + 15, checkpoint.y - 30, 3, 30);
        
        // 旗帜
        this.ctx.fillStyle = checkpoint.activated ? '#FF0000' : '#666666';
        this.ctx.beginPath();
        this.ctx.moveTo(checkpoint.x + 18, checkpoint.y - 30);
        this.ctx.lineTo(checkpoint.x + 30, checkpoint.y - 25);
        this.ctx.lineTo(checkpoint.x + 18, checkpoint.y - 20);
        this.ctx.fill();
    }
    
    renderBossUI() {
        this.bosses.forEach(boss => {
            if (boss.alive && boss.health > 0) {
                document.getElementById('bossName').textContent = boss.name;
                document.getElementById('bossName').style.display = 'block';
                document.getElementById('bossHealthBar').style.display = 'block';
                
                const healthPercent = (boss.health / boss.maxHealth) * 100;
                document.getElementById('bossHealthFill').style.width = healthPercent + '%';
            } else {
                document.getElementById('bossName').style.display = 'none';
                document.getElementById('bossHealthBar').style.display = 'none';
            }
        });
    }
    
    addScore(points, showPopup = true) {
        this.score += points;
        document.getElementById('score').textContent = this.score;
        
        if (showPopup) {
            // 显示得分动画
            this.particles.push(new ScoreParticle(
                this.player.x + this.player.width/2,
                this.player.y,
                this,
                '+' + points
            ));
        }
    }
    
    addCombo() {
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        document.getElementById('combo').textContent = this.combo;
        
        if (this.combo > 0 && this.combo % 5 === 0) {
            this.addScore(this.combo * 10);
        }
    }
    
    resetCombo() {
        this.combo = 0;
        document.getElementById('combo').textContent = this.combo;
    }
    
    loseLife() {
        this.lives--;
        this.resetCombo();
        document.getElementById('lives').textContent = this.lives;
        
        if (this.lives <= 0) {
            this.gameOver();
        } else {
            // 找到最近的检查点
            let spawnX = 100;
            let spawnY = 450;
            
            for (let checkpoint of this.checkpoints) {
                if (checkpoint.activated && checkpoint.x < this.player.x) {
                    spawnX = checkpoint.x;
                    spawnY = checkpoint.y - 50;
                }
            }
            
            this.player.x = spawnX;
            this.player.y = spawnY;
            this.player.velocityX = 0;
            this.player.velocityY = 0;
            this.player.invulnerable = true;
            this.player.invulnerableTime = 180;
        }
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('maxCombo').textContent = this.maxCombo;
        document.getElementById('enemiesDefeated').textContent = this.enemiesDefeated;
        document.getElementById('gameOver').style.display = 'block';

        // 上报游戏结束到 Supabase（非阻塞）
        if (typeof window !== 'undefined' && window.SupabaseGame) {
            window.SupabaseGame.saveGameOver({
                sessionId: this.sessionId,
                level: this.level,
                score: this.score,
                maxCombo: this.maxCombo,
                enemiesDefeated: this.enemiesDefeated,
                livesLeft: this.lives,
                playerName: this.playerName
            });
        }
    }
    
    levelComplete() {
        this.gameState = 'levelComplete';
        this.addScore(5000);
        this.addScore(this.time * 20); // 时间奖励
        this.addScore(this.lives * 1000); // 生命奖励
        this.addScore(this.maxCombo * 50); // 连击奖励
        
        // 上报关卡完成到 Supabase（非阻塞）
        if (typeof window !== 'undefined' && window.SupabaseGame) {
            window.SupabaseGame.saveLevelComplete({
                sessionId: this.sessionId,
                level: this.level,
                score: this.score,
                timeSeconds: this.time,
                enemiesDefeated: this.enemiesDefeated,
                maxCombo: this.maxCombo,
                livesLeft: this.lives,
                playerName: this.playerName
            });
        }

        setTimeout(() => {
            alert(`🎉 恭喜完成关卡！\n最终分数: ${this.score}\n最高连击: ${this.maxCombo}\n剩余生命: ${this.lives}`);
            this.restart();
        }, 1000);
    }
    
    restart() {
        this.gameState = 'playing';
        this.score = 0;
        this.lives = 3;
        this.time = 400;
        this.combo = 0;
        this.maxCombo = 0;
        this.enemiesDefeated = 0;
        this.gameTime = 0;
        
        document.getElementById('score').textContent = this.score;
        document.getElementById('lives').textContent = this.lives;
        document.getElementById('time').textContent = this.time;
        document.getElementById('combo').textContent = this.combo;
        document.getElementById('gameOver').style.display = 'none';
        
        // 重置检查点
        this.checkpoints.forEach(cp => cp.activated = false);
        
        this.createWorld();
        this.createPlayer();
    }
    
    gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// 增强版玩家类
class EnhancedPlayer {
    constructor(x, y, game) {
        this.x = x;
        this.y = y;
        this.width = 32;
        this.height = 48;
        this.velocityX = 0;
        this.velocityY = 0;
        this.speed = 6;
        this.jumpPower = 16;
        this.onGround = false;
        this.game = game;
        
        // 玩家状态
        this.state = 'small'; // small, big, fire, cape, hammer
        this.facing = 'right';
        this.invulnerable = false;
        this.invulnerableTime = 0;
        
        // 技能系统
        this.skills = {
            fireball: { cooldown: 0, maxCooldown: 30, cost: 10 },
            dash: { cooldown: 0, maxCooldown: 60, cost: 20, duration: 0 },
            superJump: { cooldown: 0, maxCooldown: 120, cost: 30 },
            shield: { cooldown: 0, maxCooldown: 180, cost: 40, duration: 0, active: false }
        };
        
        // 资源系统
        this.mp = 100;
        this.maxMp = 100;
        this.exp = 0;
        this.level = 1;
        this.expNeeded = 100;
        
        // 动画系统
        this.animationFrame = 0;
        this.animationTimer = 0;
        this.animationSpeed = 0.15;
        this.currentAnimation = 'idle';
        
        // 状态效果
        this.effects = {
            speedBoost: 0,
            jumpBoost: 0,
            fireResist: 0
        };
        
        // 连击系统
        this.airJumps = 0;
        this.maxAirJumps = 1;
        this.wallSlide = false;
        this.wallJump = false;
        // 精灵动画器（若已加载模块与素材则启用）
        this.animator = (typeof window !== 'undefined' && window.SpriteAnimator && this.game.spriteLoader)
          ? new window.SpriteAnimator(this.game.spriteLoader, { frameWidth: 32, frameHeight: 48 })
          : null;
    }
    
    update() {
        this.handleInput();
        this.applyPhysics();
        this.checkCollisions();
        this.updateAnimation();
        this.updateSkills();
        this.updateEffects();
        this.updateInvulnerability();
        this.updateResourceRegeneration();
    }
    
    handleInput() {
        let moveSpeed = this.speed;
        
        // 冲刺效果
        if (this.skills.dash.duration > 0) {
            moveSpeed *= 2;
        }
        
        // 速度提升效果
        if (this.effects.speedBoost > 0) {
            moveSpeed *= 1.5;
        }
        
        if (this.game.keys['a'] || this.game.keys['arrowleft']) {
            this.velocityX = -moveSpeed;
            this.facing = 'left';
            this.currentAnimation = 'walk';
        } else if (this.game.keys['d'] || this.game.keys['arrowright']) {
            this.velocityX = moveSpeed;
            this.facing = 'right';
            this.currentAnimation = 'walk';
        } else {
            this.velocityX *= 0.85; // 摩擦力
            this.currentAnimation = 'idle';
        }
        
        // 跳跃
        if ((this.game.keys['w'] || this.game.keys['arrowup'] || this.game.keys['space'])) {
            if (this.onGround) {
                this.velocityY = -this.jumpPower;
                this.onGround = false;
                this.currentAnimation = 'jump';
            } else if (this.airJumps < this.maxAirJumps && !this.wallJump) {
                // 空中跳跃
                this.velocityY = -this.jumpPower * 0.8;
                this.airJumps++;
                this.currentAnimation = 'doubleJump';
            }
        }
        
        // 墙跳
        if (this.wallSlide && (this.game.keys['w'] || this.game.keys['space'])) {
            this.velocityY = -this.jumpPower * 1.2;
            this.velocityX = this.facing === 'right' ? -this.speed * 1.5 : this.speed * 1.5;
            this.wallJump = true;
            this.currentAnimation = 'wallJump';
        }
        
        // 冲刺
        if (this.game.keys['shift'] && this.skills.dash.cooldown === 0 && this.mp >= this.skills.dash.cost) {
            this.useSkill('dash');
        }
    }
    
    applyPhysics() {
        // 重力
        this.velocityY += this.game.gravity;
        
        // 跳跃提升效果
        if (this.effects.jumpBoost > 0) {
            this.velocityY *= 0.9; // 更好的空中控制
        }
        
        // 墙滑
        if (this.wallSlide && !this.onGround) {
            this.velocityY *= 0.5; // 减缓下落速度
        }
        
        // 更新位置
        this.x += this.velocityX;
        this.y += this.velocityY;
        
        // 限制速度
        this.velocityY = Math.min(this.velocityY, 20);
    }
    
    checkCollisions() {
        this.onGround = false;
        this.wallSlide = false;
        
        // 平台碰撞
        this.game.platforms.forEach(platform => {
            if (this.isColliding(platform)) {
                this.resolvePlatformCollision(platform);
            }
        });
        
        // 敌人碰撞
        this.game.enemies.forEach((enemy, index) => {
            if (this.isColliding(enemy) && !this.invulnerable) {
                if (this.velocityY > 0 && this.y < enemy.y) {
                    // 踩踏敌人
                    this.velocityY = -12;
                    enemy.takeDamage(1);
                    this.game.addScore(enemy.scoreValue || 100);
                    this.game.addCombo();
                    this.game.enemiesDefeated++;
                    
                    // 连击奖励
                    if (this.game.combo >= 5) {
                        this.game.addScore(this.game.combo * 10);
                    }
                } else {
                    // 被敌人碰到
                    this.takeDamage();
                    this.game.resetCombo();
                }
            }
        });
        
        // Boss碰撞
        this.game.bosses.forEach(boss => {
            if (this.isColliding(boss) && !this.invulnerable) {
                this.takeDamage();
                this.game.resetCombo();
            }
        });
        
        // 道具碰撞
        this.game.items.forEach((item, index) => {
            if (this.isColliding(item)) {
                item.collect(this);
                this.game.items.splice(index, 1);
                this.game.addScore(item.scoreValue || 50);
            }
        });
        
        // 检查点碰撞
        this.game.checkpoints.forEach(checkpoint => {
            if (this.isColliding(checkpoint) && !checkpoint.activated) {
                checkpoint.activated = true;
                this.game.showAchievement('🏁 检查点', '已激活检查点！');
                // 上报检查点到 Supabase（非阻塞）
                if (typeof window !== 'undefined' && window.SupabaseGame) {
                    window.SupabaseGame.saveCheckpoint({
                        sessionId: this.game.sessionId,
                        level: this.game.level,
                        x: Math.round(checkpoint.x),
                        y: Math.round(checkpoint.y),
                        playerName: this.game.playerName
                    });
                }
            }
        });
    }
    
    resolvePlatformCollision(platform) {
        const overlapX = Math.min(this.x + this.width - platform.x, platform.x + platform.width - this.x);
        const overlapY = Math.min(this.y + this.height - platform.y, platform.y + platform.height - this.y);
        
        if (overlapX < overlapY) {
            // 水平碰撞
            if (this.x < platform.x) {
                this.x = platform.x - this.width;
                this.wallSlide = true;
            } else {
                this.x = platform.x + platform.width;
                this.wallSlide = true;
            }
            this.velocityX = 0;
        } else {
            // 垂直碰撞
            if (this.y < platform.y) {
                this.y = platform.y - this.height;
                this.velocityY = 0;
                this.onGround = true;
                this.airJumps = 0; // 重置空中跳跃
                this.wallJump = false;
            } else {
                this.y = platform.y + platform.height;
                this.velocityY = 0;
            }
        }
    }
    
    isColliding(obj) {
        return this.x < obj.x + obj.width &&
               this.x + this.width > obj.x &&
               this.y < obj.y + obj.height &&
               this.y + this.height > obj.y;
    }
    
    useSkill(skillName) {
        const skill = this.skills[skillName];
        if (!skill || skill.cooldown > 0 || this.mp < skill.cost) return;
        
        switch(skillName) {
            case 'fireball':
                this.shootFireball();
                break;
            case 'dash':
                this.activateDash();
                break;
            case 'superJump':
                this.activateSuperJump();
                break;
            case 'shield':
                this.activateShield();
                break;
        }
        
        this.mp -= skill.cost;
        skill.cooldown = skill.maxCooldown;
        this.updateSkillUI();
    }
    
    shootFireball() {
        if (this.state === 'fire' || this.state === 'big') {
            const fireball = new Fireball(
                this.x + (this.facing === 'right' ? this.width : 0),
                this.y + this.height/2,
                this.facing,
                this.game
            );
            this.game.projectiles.push(fireball);
            this.currentAnimation = 'shoot';
        }
    }
    
    activateDash() {
        this.skills.dash.duration = 20;
        this.velocityX = this.facing === 'right' ? this.speed * 3 : -this.speed * 3;
        this.invulnerable = true;
        this.currentAnimation = 'dash';
    }
    
    activateSuperJump() {
        this.velocityY = -this.jumpPower * 1.5;
        this.currentAnimation = 'superJump';
    }
    
    activateShield() {
        this.skills.shield.active = true;
        this.skills.shield.duration = 180; // 3秒
        this.invulnerable = true;
    }
    
    updateSkills() {
        Object.keys(this.skills).forEach(skillName => {
            const skill = this.skills[skillName];
            if (skill.cooldown > 0) {
                skill.cooldown--;
            }
            if (skill.duration !== undefined && skill.duration > 0) {
                skill.duration--;
                if (skill.duration === 0) {
                    this.deactivateSkill(skillName);
                }
            }
        });
        
        this.updateSkillUI();
    }
    
    deactivateSkill(skillName) {
        switch(skillName) {
            case 'dash':
                this.invulnerable = false;
                break;
            case 'shield':
                this.skills.shield.active = false;
                this.invulnerable = false;
                break;
        }
    }
    
    updateSkillUI() {
        Object.keys(this.skills).forEach((skillName, index) => {
            const skill = this.skills[skillName];
            const skillElement = document.getElementById(`skill${index + 1}`);
            
            if (skill.cooldown > 0) {
                skillElement.style.opacity = '0.3';
                skillElement.style.borderColor = '#666';
            } else if (this.mp < skill.cost) {
                skillElement.style.opacity = '0.5';
                skillElement.style.borderColor = '#FF4444';
            } else {
                skillElement.style.opacity = '1';
                skillElement.style.borderColor = skill.duration > 0 ? '#FFD700' : '#666';
            }
        });
        
        document.getElementById('mp').textContent = Math.floor(this.mp);
        document.getElementById('exp').textContent = this.exp;
        document.getElementById('expNeeded').textContent = this.expNeeded;
    }
    
    updateEffects() {
        Object.keys(this.effects).forEach(effect => {
            if (this.effects[effect] > 0) {
                this.effects[effect]--;
            }
        });
    }
    
    updateResourceRegeneration() {
        // MP自然恢复
        if (this.mp < this.maxMp) {
            this.mp += 0.2;
        }
        
        // 经验值系统
        if (this.exp >= this.expNeeded) {
            this.levelUp();
        }
    }
    
    levelUp() {
        this.level++;
        this.exp = 0;
        this.expNeeded = this.level * 100;
        this.maxMp += 20;
        this.mp = this.maxMp;
        
        // 提升属性
        this.speed += 0.5;
        this.jumpPower += 1;
        
        this.game.showAchievement('⭐ 等级提升', `等级提升到 ${this.level}！`);
    }
    
    takeDamage() {
        if (this.invulnerable || this.skills.shield.active) return;
        
        if (this.state === 'big' || this.state === 'fire') {
            this.state = 'small';
            this.height = 48;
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
        this.animationTimer += this.animationSpeed;
        
        if (this.currentAnimation === 'walk') {
            this.animationFrame = Math.floor(this.animationTimer) % 4;
        } else if (this.currentAnimation === 'jump') {
            this.animationFrame = 4;
        } else if (this.currentAnimation === 'doubleJump') {
            this.animationFrame = 5;
        } else if (this.currentAnimation === 'shoot') {
            this.animationFrame = 6;
        } else if (this.currentAnimation === 'dash') {
            this.animationFrame = 7;
        } else if (this.currentAnimation === 'superJump') {
            this.animationFrame = 8;
        } else {
            this.animationFrame = 0;
        }
    }
    
    render() {
        const ctx = this.game.ctx;
        
        // 无敌闪烁效果
        if (this.invulnerable && Math.floor(this.invulnerableTime / 10) % 2 === 0) {
            return;
        }
        
        // 护盾效果
        if (this.skills.shield.active) {
            ctx.strokeStyle = 'rgba(0, 255, 255, 0.5)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(this.x + this.width/2, this.y + this.height/2, this.width/2 + 10, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // 优先使用精灵图绘制，失败则回退到原有形状绘制
        const usedSprite = this.animator ? this.animator.draw(ctx, this, this.currentAnimation, this.animationFrame) : false;
        if (!usedSprite) {
            // 根据状态绘制不同外观（矩形风格）
            this.renderByState(ctx);
        }
        
        // 冲刺效果
        if (this.skills.dash.duration > 0) {
            ctx.fillStyle = 'rgba(255, 255, 0, 0.3)';
            ctx.fillRect(this.x - 10, this.y - 10, this.width + 20, this.height + 20);
        }
    }
    
    renderByState(ctx) {
        switch(this.state) {
            case 'small':
                this.renderSmallMario(ctx);
                break;
            case 'big':
                this.renderBigMario(ctx);
                break;
            case 'fire':
                this.renderFireMario(ctx);
                break;
            case 'cape':
                this.renderCapeMario(ctx);
                break;
            case 'hammer':
                this.renderHammerMario(ctx);
                break;
            default:
                this.renderSmallMario(ctx);
        }
    }
    
    renderSmallMario(ctx) {
        // 身体
        ctx.fillStyle = '#FF6B6B';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 帽子
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(this.x, this.y, this.width, 12);
        
        // 眼睛
        ctx.fillStyle = '#000';
        if (this.facing === 'right') {
            ctx.fillRect(this.x + 20, this.y + 10, 4, 4);
        } else {
            ctx.fillRect(this.x + 8, this.y + 10, 4, 4);
        }
        
        // 胡子
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(this.x + 10, this.y + 18, 12, 2);
    }
    
    renderBigMario(ctx) {
        // 更大的身体
        ctx.fillStyle = '#FF4444';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 帽子
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(this.x, this.y, this.width, 15);
        
        // 眼睛
        ctx.fillStyle = '#000';
        if (this.facing === 'right') {
            ctx.fillRect(this.x + 22, this.y + 12, 4, 4);
        } else {
            ctx.fillRect(this.x + 6, this.y + 12, 4, 4);
        }
        
        // 大胡子
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(this.x + 8, this.y + 20, 16, 4);
    }
    
    renderFireMario(ctx) {
        this.renderBigMario(ctx);
        
        // 火焰装饰
        ctx.fillStyle = '#FFA500';
        ctx.fillRect(this.x, this.y, this.width, 3);
        
        // 火焰粒子效果
        if (Math.random() < 0.3) {
            this.game.particles.push(new Particle(
                this.x + Math.random() * this.width,
                this.y - 5,
                this.game,
                '#FFA500'
            ));
        }
    }
    
    renderCapeMario(ctx) {
        this.renderBigMario(ctx);
        
        // 斗篷
        ctx.fillStyle = '#9370DB';
        ctx.fillRect(this.x - 5, this.y + 10, 8, this.height - 10);
        ctx.fillRect(this.x + this.width - 3, this.y + 10, 8, this.height - 10);
    }
    
    renderHammerMario(ctx) {
        this.renderBigMario(ctx);
        
        // 头盔
        ctx.fillStyle = '#696969';
        ctx.fillRect(this.x, this.y - 5, this.width, 8);
        
        // 锤子（如果有）
        if (this.currentAnimation === 'shoot') {
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(this.x + (this.facing === 'right' ? this.width : -10), this.y + 15, 10, 20);
        }
    }
}

// 增强版敌人基类
class EnhancedEnemy {
    constructor(x, y, game, type = 'basic') {
        this.x = x;
        this.y = y;
        this.game = game;
        this.type = type;
        this.alive = true;
        this.health = 1;
        this.maxHealth = 1;
        this.damage = 1;
        this.scoreValue = 100;
        this.velocityX = 0;
        this.velocityY = 0;
        this.animationFrame = 0;
        this.animationTimer = 0;
        this.aiState = 'patrol';
        this.aiTimer = 0;
        this.patrolDirection = Math.random() < 0.5 ? -1 : 1;
        this.detectionRange = 200;
        this.attackRange = 50;
        this.attackCooldown = 0;
    }
    
    update() {
        if (!this.alive) return;
        
        this.updateAI();
        this.updateAnimation();
        this.updateMovement();
        this.updateAttack();
    }
    
    updateAI() {
        this.aiTimer++;
        const playerDistance = Math.abs(this.x - this.game.player.x);
        const playerHeightDiff = Math.abs(this.y - this.game.player.y);
        
        if (playerDistance < this.detectionRange && playerHeightDiff < 100) {
            if (playerDistance < this.attackRange) {
                this.aiState = 'attack';
            } else {
                this.aiState = 'chase';
            }
        } else {
            this.aiState = 'patrol';
        }
    }
    
    updateMovement() {
        switch(this.aiState) {
            case 'patrol':
                this.patrol();
                break;
            case 'chase':
                this.chase();
                break;
            case 'attack':
                this.attack();
                break;
        }
    }
    
    patrol() {
        this.x += this.patrolDirection * this.speed * 0.5;
        
        // 边界检测
        if (this.x <= 0 || this.x >= this.game.levelWidth - this.width) {
            this.patrolDirection *= -1;
        }
        
        // 平台边缘检测
        let onPlatform = false;
        this.game.platforms.forEach(platform => {
            if (this.x + this.width/2 > platform.x && 
                this.x + this.width/2 < platform.x + platform.width &&
                this.y + this.height >= platform.y &&
                this.y + this.height <= platform.y + platform.height + 5) {
                onPlatform = true;
            }
        });
        
        if (!onPlatform) {
            this.patrolDirection *= -1;
        }
    }
    
    chase() {
        const playerDirection = this.game.player.x > this.x ? 1 : -1;
        this.x += playerDirection * this.speed;
    }
    
    attack() {
        // 基础攻击逻辑，子类可以重写
        if (this.attackCooldown === 0) {
            this.attackCooldown = 60;
            // 攻击动画或效果
        }
    }
    
    updateAttack() {
        if (this.attackCooldown > 0) {
            this.attackCooldown--;
        }
    }
    
    takeDamage(damage) {
        this.health -= damage;
        
        // 受伤粒子效果
        for (let i = 0; i < 3; i++) {
            this.game.particles.push(new Particle(
                this.x + this.width/2,
                this.y + this.height/2,
                this.game,
                '#FF0000'
            ));
        }
        
        if (this.health <= 0) {
            this.die();
        }
    }
    
    die() {
        this.alive = false;
        
        // 死亡粒子效果
        for (let i = 0; i < 8; i++) {
            this.game.particles.push(new Particle(
                this.x + (this.width || 20)/2,
                this.y + (this.height || 20)/2,
                this.game,
                '#FF0000'
            ));
        }
    }
}