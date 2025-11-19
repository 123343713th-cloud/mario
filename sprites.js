// 精灵加载与动画模块（不包含任何受版权保护的图像），
// 请将你自有的正版马里奥素材放到 assets/ 目录并命名如下：
// mario.png, mario_big.png, mario_fire.png, mario_cape.png, mario_hammer.png
// 每张图建议为同尺寸帧的横向精灵表，默认帧大小 32x48（可在下方配置）

class SpriteLoader {
  constructor() {
    this.images = {}; // {key: HTMLImageElement}
    this.loaded = {}; // {key: boolean}
  }
  async load(key, src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { this.images[key] = img; this.loaded[key] = true; resolve(true); };
      img.onerror = () => { this.images[key] = null; this.loaded[key] = false; resolve(false); };
      img.src = src;
    });
  }
  async loadAll(map) {
    const keys = Object.keys(map);
    const results = await Promise.all(keys.map(k => this.load(k, map[k])));
    return keys.reduce((acc, k, i) => { acc[k] = results[i]; return acc; }, {});
  }
  get(key) { return this.images[key] || null; }
  isLoaded(key) { return !!this.loaded[key]; }
}

class SpriteAnimator {
  constructor(loader, config = {}) {
    this.loader = loader;
    this.frameWidth = config.frameWidth || 32;
    this.frameHeight = config.frameHeight || 48;
    // 每个状态的帧索引（行号固定为0，按列取帧），真实素材可按需改这里
    this.map = Object.assign({
      idle: [0],
      walk: [1,2,3,2],
      jump: [4],
      doubleJump: [5],
      shoot: [6],
      dash: [7],
      superJump: [8]
    }, config.map || {});
  }
  // 根据玩家状态选择图片键（需和素材对应）
  imageKeyFor(player) {
    switch (player.state) {
      case 'fire': return 'mario_fire';
      case 'cape': return 'mario_cape';
      case 'hammer': return 'mario_hammer';
      case 'big': return 'mario_big';
      default: return 'mario';
    }
  }
  draw(ctx, player, state, animationFrame) {
    const key = this.imageKeyFor(player);
    const image = this.loader.get(key);
    if (!image) return false; // 未加载或不存在，回退到默认渲染

    const frames = this.map[state] || this.map.idle;
    const index = frames[Math.floor(animationFrame % frames.length)] || 0;
    const sx = index * this.frameWidth;
    const sy = 0;
    const sw = this.frameWidth;
    const sh = this.frameHeight;
    const dx = player.x;
    const dy = player.y - (player.height - this.frameHeight); // 使精灵脚对齐碰撞盒
    const dw = player.width;
    const dh = player.height;

    ctx.save();
    if (player.facing === 'left') { // 水平翻转
      ctx.translate(dx + dw, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(image, sx, sy, sw, sh, 0, dy, dw, dh);
    } else {
      ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
    }
    ctx.restore();
    return true;
  }
}

// 暴露到全局供 game_enhanced.js 调用
window.SpriteLoader = SpriteLoader;
window.SpriteAnimator = SpriteAnimator;