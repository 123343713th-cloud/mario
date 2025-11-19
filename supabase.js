// Supabase 客户端初始化与游戏数据上报封装
// 注意：仅使用 anon 公钥在前端。切勿在浏览器中使用 service_role key。

(function(){
  const SUPABASE_URL = (window.__SUPABASE__ && window.__SUPABASE__.url) || (typeof localStorage !== 'undefined' && localStorage.getItem('SUPABASE_URL')) || 'https://tsnkjxmofkfxgeumaexr.supabase.co';
  const SUPABASE_ANON_KEY = (window.__SUPABASE__ && window.__SUPABASE__.anonKey) || (typeof localStorage !== 'undefined' && localStorage.getItem('SUPABASE_ANON_KEY')) || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRzbmtqeG1vZmtmeGdldW1hZXhyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM0NDcxNzUsImV4cCI6MjA3OTAyMzE3NX0.A4QheMn7qxjssAmFmnkj-2YlifxHcuEBGkaejZjRvGM';

  function setBadge(text, color){
    function apply(){
      var el = document.getElementById('supabaseStatus');
      if (!el) {
        el = document.createElement('div');
        el.id = 'supabaseStatus';
        el.className = 'supabase-status';
        var s = el.style;
        s.position = 'fixed';
        s.top = '12px';
        s.right = '12px';
        s.color = '#fff';
        s.fontSize = '12px';
        s.fontWeight = 'bold';
        s.zIndex = '9999';
        s.background = 'rgba(0,0,0,0.75)';
        s.padding = '8px 10px';
        s.borderRadius = '8px';
        s.border = '2px solid #4CAF50';
        s.boxShadow = '0 4px 10px rgba(0,0,0,0.4)';
        s.cursor = 'pointer';
        el.textContent = '🔌 Supabase: 检测中…';
        (document.body || document.documentElement).appendChild(el);
        if (!el.dataset.bound) {
          el.dataset.bound = '1';
          el.addEventListener('click', async function(e){
            try {
              var url = localStorage.getItem('SUPABASE_URL');
              var key = localStorage.getItem('SUPABASE_ANON_KEY');
              if (e.ctrlKey) {
                localStorage.removeItem('SUPABASE_URL');
                localStorage.removeItem('SUPABASE_ANON_KEY');
                alert('已清除本地配置');
                return;
              }
              if (!url || !key || e.shiftKey) {
                var newUrl = prompt('请输入 Supabase 项目地址（以 https:// 开头）', url || '');
                if (!newUrl) { alert('未设置项目地址'); return; }
                var newKey = prompt('请输入 Supabase 匿名密钥（anon key）', key || '');
                if (!newKey) { alert('未设置匿名密钥'); return; }
                localStorage.setItem('SUPABASE_URL', newUrl);
                localStorage.setItem('SUPABASE_ANON_KEY', newKey);
                alert('已保存配置，将进行连接测试');
              }
              if (window.SupabaseGame && window.SupabaseGame.testConnection) {
                const res = await window.SupabaseGame.testConnection();
                if (res && res.ok) {
                  alert('Supabase 连接正常');
                } else {
                  var msg = (res && res.error && res.error.message) || '未知错误';
                  alert('Supabase 连接失败: ' + msg);
                }
              }
            } catch (err) {
              alert('Supabase 测试异常: ' + err);
            }
          });
        }
      }
      el.textContent = text;
      el.style.borderColor = color || '#4CAF50';
      return true;
    }
    if (!apply()) {
      if (document.readyState === 'loading') {
        window.addEventListener('load', function(){ apply(); }, { once: true });
      } else {
        setTimeout(apply, 300);
      }
    }
  }

  function ensureClient(){
    if (!window.supabase || !window.supabase.createClient) {
      console.warn('Supabase JS 未加载，启用 REST 直连模式');
      setBadge('🔌 Supabase: 直连模式（REST）', '#2196f3');
      return null; // 返回 null 表示改走 REST 直连
    }
    if (!window.supabaseClient) {
      window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      setBadge('🔌 Supabase: 已连接', '#4CAF50');
    }
    return window.supabaseClient;
  }

  async function safeInsert(table, payload){
    if (typeof table !== 'string' || !/^[a-zA-Z0-9_]+$/.test(table)) {
      console.error('[Supabase] 非法表名:', table);
      setBadge('❌ 非法表名', '#f44336');
      return { data: null, error: { message: 'Invalid table name' } };
    }
    if (payload == null || typeof payload !== 'object') {
      console.error('[Supabase] 非法负载:', payload);
      setBadge('❌ 非法负载', '#f44336');
      return { data: null, error: { message: 'Invalid payload' } };
    }
    const client = ensureClient();
    // 若有官方客户端，优先使用
    if (client) {
      const { data, error } = await client.from(table).insert(payload).select();
      if (error) {
        console.error(`[Supabase] 插入 ${table} 失败:`, error);
        setBadge(`❌ 上报失败（${table}）`, '#f44336');
      } else {
        console.log(`[Supabase] 插入 ${table} 成功:`, data);
        setBadge(`✅ 数据已上报（${table}）`, '#4CAF50');
      }
      return { data, error };
    }
    // 否则走 REST 直连
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const resp = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation',
          'Content-Profile': 'public'
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      clearTimeout(timer);
      const text = await resp.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch (_) { data = null; }
      if (!resp.ok) {
        console.error(`[Supabase REST] 插入 ${table} 失败:`, resp.status, text);
        setBadge(`❌ 上报失败（${table}）`, '#f44336');
        return { data: null, error: { status: resp.status, message: text } };
      }
      console.log(`[Supabase REST] 插入 ${table} 成功:`, data);
      setBadge(`✅ 数据已上报（${table}）`, '#4CAF50');
      return { data, error: null };
    } catch (e) {
      console.error(`[Supabase REST] 网络异常 ${table}:`, e);
      setBadge(`❌ 网络异常（${table}）`, '#f44336');
      return { data: null, error: e };
    }
  }

  window.SupabaseGame = {
    // 保存检查点
    async saveCheckpoint({ sessionId, level, x, y, playerName }){
      return safeInsert('game_checkpoints', {
        session_id: sessionId,
        level_name: level,
        x,
        y,
        player_name: playerName || null
      });
    },
    // 保存成就
    async saveAchievement({ sessionId, title, description, playerName }){
      return safeInsert('game_achievements', {
        session_id: sessionId,
        title,
        description,
        player_name: playerName || null
      });
    },
    // 保存关卡完成成绩
    async saveLevelComplete({ sessionId, level, score, timeSeconds, enemiesDefeated, maxCombo, livesLeft, playerName }){
      return safeInsert('game_level_runs', {
        session_id: sessionId,
        level_name: level,
        score,
        time_seconds: timeSeconds,
        enemies_defeated: enemiesDefeated,
        max_combo: maxCombo,
        lives_left: livesLeft,
        completed: true,
        player_name: playerName || null
      });
    },
    // 保存游戏结束（可选）
    async saveGameOver({ sessionId, level, score, maxCombo, enemiesDefeated, livesLeft, playerName }){
      return safeInsert('game_level_runs', {
        session_id: sessionId,
        level_name: level,
        score,
        max_combo: maxCombo,
        enemies_defeated: enemiesDefeated,
        lives_left: livesLeft,
        completed: false,
        player_name: playerName || null
      });
    }
  };

  window.SupabaseGame.testConnection = async function(){
    const client = ensureClient();
    if (client) {
      const { data, error, status } = await client.from('game_checkpoints').select('*').limit(1);
      if (error) {
        setBadge('❌ 连接失败', '#f44336');
        return { ok: false, error: { message: error.message, status } };
      }
      setBadge('✅ 连接正常', '#4CAF50');
      return { ok: true, data };
    }
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const resp = await fetch(`${SUPABASE_URL}/rest/v1/game_checkpoints?select=*&limit=1`, {
        method: 'GET',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Profile': 'public'
        },
        signal: controller.signal
      });
      clearTimeout(timer);
      const text = await resp.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch (_) { data = null; }
      if (!resp.ok) {
        setBadge('❌ 连接失败', '#f44336');
        return { ok: false, error: { status: resp.status, message: text } };
      }
      setBadge('✅ 连接正常', '#4CAF50');
      return { ok: true, data };
    } catch (e) {
      setBadge('❌ 网络异常', '#f44336');
      return { ok: false, error: { message: String(e) } };
    }
  };

  // 页面加载后，主动尝试初始化客户端并更新徽标
  if (typeof window !== 'undefined') {
    if (document.readyState === 'loading') {
      window.addEventListener('load', function(){ setTimeout(ensureClient, 300); }, { once: true });
    } else {
      setTimeout(ensureClient, 300);
    }
  }
})();