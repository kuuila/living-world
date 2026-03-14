/**
 * 🦋 Living World - 自生长开放世界游戏
 * 核心：玩家行为驱动 + AI自动演化
 */

// 全局状态
const GameState = {
    worldAge: 0,           // 世界年龄（天）
    worldVersion: '1.0.0',  // 世界版本
    aiIterations: 0,        // AI迭代次数
    playerCount: 1,        // 玩家数量
    
    // 世界数据
    chunks: new Map(),      // 地形区块
    creatures: [],         // 生物
    resources: [],         // 资源点
    events: [],            // 事件
    
    // 玩家数据
    player: {
        position: { x: 0, y: 2, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        actions: [],        // 玩家行为记录
        preferences: {     // 玩家偏好
            explore: 0,
            combat: 0,
            social: 0,
            build: 0
        }
    },
    
    // 熵值（世界复杂度）
    entropy: 0,
    
    // 行为数据收集
    behaviorData: [],
    
    // 反馈队列
    feedbackQueue: []
};

// Three.js 变量
let scene, camera, renderer, player;
let keys = {};
let isLocked = false;

// 初始化
async function init() {
    updateLoadingProgress(10, '创建3D场景...');
    await sleep(300);
    
    initThreeJS();
    updateLoadingProgress(30, '生成地形...');
    await sleep(300);
    
    generateWorld();
    updateLoadingProgress(50, '放置生物...');
    await sleep(300);
    
    initPlayer();
    updateLoadingProgress(70, '初始化AI引擎...');
    await sleep(300);
    
    connectWebSocket();
    updateLoadingProgress(90, '启动演化系统...');
    await sleep(300);
    
    // 隐藏加载画面
    document.getElementById('loading').classList.add('hidden');
    
    // 开始游戏循环
    gameLoop();
    
    // 启动AI演化引擎
    startEvolutionEngine();
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function updateLoadingProgress(percent, text) {
    document.getElementById('progress').style.width = percent + '%';
    document.getElementById('loading-text').textContent = text;
}

// ==================== Three.js 初始化 ====================

function initThreeJS() {
    // 场景
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
    scene.fog = new THREE.FogExp2(0x1a1a2e, 0.01);
    
    // 相机
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 5, 10);
    
    // 渲染器
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.getElementById('game-container').appendChild(renderer.domElement);
    
    // 灯光
    const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(50, 100, 50);
    directionalLight.castShadow = true;
    scene.add(directionalLight);
    
    // 天空渐变
    createSky();
    
    // 事件监听
    window.addEventListener('resize', onWindowResize);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('click', () => {
        if (!isLocked) {
            renderer.domElement.requestPointerLock();
        }
    });
    document.addEventListener('pointerlockchange', () => {
        isLocked = document.pointerLockElement === renderer.domElement;
    });
    document.addEventListener('mousemove', onMouseMove);
}

function createSky() {
    // 创建一个简单的天空球
    const skyGeometry = new THREE.SphereGeometry(500, 32, 32);
    const skyMaterial = new THREE.ShaderMaterial({
        uniforms: {
            topColor: { value: new THREE.Color(0x0077ff) },
            bottomColor: { value: new THREE.Color(0xffffff) },
            offset: { value: 33 },
            exponent: { value: 0.6 }
        },
        vertexShader: `
            varying vec3 vWorldPosition;
            void main() {
                vec4 worldPosition = modelMatrix * vec4(position, 1.0);
                vWorldPosition = worldPosition.xyz;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform vec3 topColor;
            uniform vec3 bottomColor;
            uniform float offset;
            uniform float exponent;
            varying vec3 vWorldPosition;
            void main() {
                float h = normalize(vWorldPosition + offset).y;
                gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
            }
        `,
        side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(sky);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function onKeyDown(e) {
    keys[e.code] = true;
}

function onKeyUp(e) {
    keys[e.code] = false;
}

let pitch = 0, yaw = 0;

function onMouseMove(e) {
    if (!isLocked) return;
    
    yaw -= e.movementX * 0.002;
    pitch -= e.movementY * 0.002;
    pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, pitch));
}

// ==================== 世界生成 ====================

function generateWorld() {
    // 使用 Perlin 噪声生成地形
    const chunkSize = 32;
    const worldSize = 5; // 5x5 区块
    
    for (let cx = -worldSize/2; cx < worldSize/2; cx++) {
        for (let cz = -worldSize/2; cz < worldSize/2; cz++) {
            generateChunk(cx, cz, chunkSize);
        }
    }
    
    // 添加一些特殊地形
    addSpecialStructures();
    
    // 更新UI
    updateWorldInfo();
}

function generateChunk(cx, cz, size) {
    const geometry = new THREE.PlaneGeometry(size, size, 16, 16);
    const positions = geometry.attributes.position.array;
    
    // Perlin 噪声简化版
    for (let i = 0; i < positions.length; i += 3) {
        const x = positions[i] + cx * size;
        const z = positions[i + 1] + cz * size;
        
        // 简化的噪声函数
        let height = 0;
        height += Math.sin(x * 0.1) * Math.cos(z * 0.1) * 2;
        height += Math.sin(x * 0.05 + z * 0.05) * 5;
        height += Math.sin(x * 0.02) * Math.cos(z * 0.03) * 10;
        
        // 添加随机起伏
        height += Math.random() * 0.5;
        
        positions[i + 2] = height;
    }
    
    geometry.computeVertexNormals();
    
    // 地形材质
    const material = new THREE.MeshStandardMaterial({
        color: 0x4a7c59,
        roughness: 0.8,
        metalness: 0.1,
        flatShading: true
    });
    
    const terrain = new THREE.Mesh(geometry, material);
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.set(cx * size, 0, cz * size);
    terrain.receiveShadow = true;
    scene.add(terrain);
    
    // 存储区块数据
    GameState.chunks.set(`${cx},${cz}`, {
        x: cx,
        z: cz,
        mesh: terrain
    });
    
    // 生成资源
    if (Math.random() > 0.5) {
        addResource(cx * size + Math.random() * size, getHeight(cx, cz), cz * size + Math.random() * size);
    }
}

function addSpecialStructures() {
    // 添加一些随机建筑/地标
    const structures = [
        { type: 'tower', pos: [30, 0, 20], color: 0x888888 },
        { type: 'tree', pos: [-20, 0, -30], color: 0x228b22 },
        { type: 'crystal', pos: [50, 5, -40], color: 0xff00ff },
        { type: 'shrine', pos: [-40, 0, 50], color: 0xffd700 }
    ];
    
    structures.forEach(s => {
        const geometry = new THREE.ConeGeometry(3, 10, 8);
        const material = new THREE.MeshStandardMaterial({
            color: s.color,
            emissive: s.color,
            emissiveIntensity: 0.3
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(s.pos[0], s.pos[1], s.pos[2]);
        mesh.castShadow = true;
        scene.add(mesh);
        
        GameState.resources.push({
            type: s.type,
            position: { x: s.pos[0], y: s.pos[1], z: s.pos[2] },
            discovered: false
        });
    });
}

function addResource(x, y, z) {
    const geometry = new THREE.OctahedronGeometry(0.5);
    const material = new THREE.MeshStandardMaterial({
        color: 0xffd700,
        emissive: 0xffd700,
        emissiveIntensity: 0.5
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y + 1, z);
    scene.add(mesh);
    
    // 动画
    animateResource(mesh);
    
    GameState.resources.push({
        type: 'resource',
        position: { x, y, z },
        discovered: false,
        mesh
    });
}

function animateResource(mesh) {
    function animate() {
        mesh.rotation.y += 0.02;
        mesh.position.y += Math.sin(Date.now() * 0.003) * 0.01;
        requestAnimationFrame(animate);
    }
    animate();
}

function getHeight(cx, cz) {
    // 简化的地形高度计算
    return Math.sin(cx * 0.1) * Math.cos(cz * 0.1) * 2 + 
           Math.sin(cx * 0.05) * 5 + 10;
}

// ==================== 玩家 ====================

function initPlayer() {
    const geometry = new THREE.CapsuleGeometry(0.5, 1, 4, 8);
    const material = new THREE.MeshStandardMaterial({ color: 0x00ff88 });
    player = new THREE.Mesh(geometry, material);
    player.position.set(0, 2, 0);
    player.castShadow = true;
    scene.add(player);
    
    // 玩家光环
    const glowGeometry = new THREE.SphereGeometry(1, 16, 16);
    const glowMaterial = new THREE.MeshBasicMaterial({
        color: 0x00ff88,
        transparent: true,
        opacity: 0.2
    });
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    player.add(glow);
}

function updatePlayer(delta) {
    if (!player) return;
    
    const speed = 0.15;
    const direction = new THREE.Vector3();
    
    if (keys['KeyW']) direction.z -= 1;
    if (keys['KeyS']) direction.z += 1;
    if (keys['KeyA']) direction.x -= 1;
    if (keys['KeyD']) direction.x += 1;
    
    // 应用旋转
    direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    
    // 移动
    player.position.x += direction.x * speed;
    player.position.z += direction.z * speed;
    
    // 跳跃
    if (keys['Space'] && player.position.y <= 2) {
        player.userData.velocityY = 0.3;
    }
    
    // 重力
    if (player.position.y > 2) {
        player.userData.velocityY = (player.userData.velocityY || 0) - 0.015;
    }
    player.position.y += player.userData.velocityY || 0;
    
    if (player.position.y < 2) {
        player.position.y = 2;
        player.userData.velocityY = 0;
    }
    
    // 更新相机
    camera.position.x = player.position.x;
    camera.position.y = player.position.y + 1;
    camera.position.z = player.position.z;
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    
    // 记录玩家位置
    GameState.player.position = {
        x: player.position.x,
        y: player.position.y,
        z: player.position.z
    };
    
    // 检测交互
    checkInteractions();
}

function checkInteractions() {
    GameState.resources.forEach(resource => {
        const dx = player.position.x - resource.position.x;
        const dz = player.position.z - resource.position.z;
        const dist = Math.sqrt(dx*dx + dz*dz);
        
        if (dist < 3 && !resource.discovered) {
            resource.discovered = true;
            onResourceDiscovered(resource);
        }
    });
}

function onResourceDiscovered(resource) {
    // 记录玩家行为
    recordBehavior('explore', `发现: ${resource.type}`);
    
    // 增加熵值
    GameState.entropy += 0.1;
    
    // 发送到服务器
    sendBehavior({
        type: 'discover',
        resourceType: resource.type,
        position: resource.position
    });
}

// ==================== 游戏循环 ====================

function gameLoop() {
    requestAnimationFrame(gameLoop);
    
    const delta = 1 / 60;
    
    if (isLocked) {
        updatePlayer(delta);
    }
    
    // 更新世界
    updateWorld(delta);
    
    renderer.render(scene, camera);
}

function updateWorld(delta) {
    // 更新迷你地图
    updateMinimap();
    
    // 更新UI
    updateUI();
}

function updateMinimap() {
    const canvas = document.getElementById('minimap-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 150;
    canvas.height = 150;
    
    // 背景
    ctx.fillStyle = '#0a0a0f';
    ctx.fillRect(0, 0, 150, 150);
    
    // 缩放因子
    const scale = 1;
    const centerX = 75;
    const centerY = 75;
    
    // 绘制资源点
    ctx.fillStyle = '#ffd700';
    GameState.resources.forEach(r => {
        const x = centerX + (r.position.x - player.position.x) * scale;
        const y = centerY + (r.position.z - player.position.z) * scale;
        if (x > 0 && x < 150 && y > 0 && y < 150) {
            ctx.beginPath();
            ctx.arc(x, y, 3, 0, Math.PI * 2);
            ctx.fill();
        }
    });
    
    // 绘制玩家
    ctx.fillStyle = '#00ff88';
    ctx.beginPath();
    ctx.arc(centerX, centerY, 5, 0, Math.PI * 2);
    ctx.fill();
    
    // 绘制方向
    ctx.strokeStyle = '#00ff88';
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(centerX + Math.sin(yaw) * 10, centerY - Math.cos(yaw) * 10);
    ctx.stroke();
}

function updateUI() {
    // 更新统计数据
    document.getElementById('chunks').textContent = GameState.chunks.size;
    document.getElementById('creatures').textContent = GameState.creatures.length;
    document.getElementById('resources').textContent = GameState.resources.length;
    document.getElementById('events').textContent = GameState.events.length;
    document.getElementById('entropy').textContent = GameState.entropy.toFixed(2);
    
    document.getElementById('world-age').textContent = GameState.worldAge;
    document.getElementById('player-count').textContent = GameState.playerCount;
    document.getElementById('world-version').textContent = GameState.worldVersion;
    document.getElementById('ai-iterations').textContent = GameState.aiIterations;
}

function updateWorldInfo() {
    // 初始世界信息已在 generateWorld 中设置
}

// ==================== WebSocket 通信 ====================

let ws;

function connectWebSocket() {
    ws = new WebSocket(`ws://${window.location.host}/ws`);
    
    ws.onopen = () => {
        console.log('Connected to evolution engine');
        addAIActivity('已连接到AI演化引擎');
    };
    
    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        handleServerMessage(data);
    };
    
    ws.onclose = () => {
        console.log('Disconnected');
        addAIActivity('连接断开，尝试重连...');
        setTimeout(connectWebSocket, 3000);
    };
}

function sendBehavior(data) {
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
            type: 'behavior',
            data
        }));
    }
}

function handleServerMessage(data) {
    switch (data.type) {
        case 'world_update':
            // 世界更新
            if (data.entropy) GameState.entropy = data.entropy;
            if (data.version) GameState.worldVersion = data.version;
            break;
            
        case 'ai_activity':
            // AI 活动
            addAIActivity(data.message);
            break;
            
        case 'new_content':
            // 新内容生成
            onNewContent(data.content);
            break;
            
        case 'feedback':
            // 反馈
            addFeedback(data.feedback);
            break;
    }
}

function onNewContent(content) {
    switch (content.type) {
        case 'biome':
            // 新生物群系
            addAIActivity(`🌍 生成新地形: ${content.name}`);
            break;
        case 'creature':
            // 新生物
            addAIActivity(`🐾 生成新生物: ${content.name}`);
            break;
        case 'event':
            // 新事件
            addAIActivity(`⚡ 触发世界事件: ${content.name}`);
            break;
    }
}

function addAIActivity(message) {
    const activities = [
        document.getElementById('ai-activity-1'),
        document.getElementById('ai-activity-2'),
        document.getElementById('ai-activity-3'),
        document.getElementById('ai-activity-4')
    ];
    
    // 向上移动
    for (let i = activities.length - 1; i > 0; i--) {
        activities[i].textContent = activities[i - 1].textContent;
    }
    activities[0].textContent = message;
    activities[0].classList.add('recent');
    
    setTimeout(() => activities[0].classList.remove('recent'), 2000);
}

function addFeedback(feedback) {
    const list = document.getElementById('feedback-list');
    const item = document.createElement('div');
    item.className = 'feedback-item';
    item.innerHTML = `
        <span class="feedback-type ${feedback.type}">${feedback.type}</span>
        <span>${feedback.message}</span>
    `;
    list.insertBefore(item, list.firstChild);
    
    // 限制显示数量
    while (list.children.length > 5) {
        list.removeChild(list.lastChild);
    }
}

// ==================== 行为记录 ====================

function recordBehavior(type, detail) {
    const behavior = {
        type,
        detail,
        timestamp: Date.now(),
        position: { ...GameState.player.position }
    };
    
    GameState.behaviorData.push(behavior);
    GameState.player.actions.push(behavior);
    
    // 更新玩家偏好
    GameState.player.preferences[type]++;
    
    // 发送到服务器
    sendBehavior(behavior);
}

// ==================== AI 演化引擎 ====================

function startEvolutionEngine() {
    // 每10秒向服务器请求一次世界演化
    setInterval(() => {
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
                type: 'evolve',
                playerData: {
                    preferences: GameState.player.preferences,
                    position: GameState.player.position,
                    actions: GameState.player.actions.slice(-10)
                },
                worldState: {
                    entropy: GameState.entropy,
                    resources: GameState.resources.length,
                    events: GameState.events.length
                }
            }));
            
            GameState.aiIterations++;
        }
    }, 10000);
    
    // 世界年龄增长
    setInterval(() => {
        GameState.worldAge++;
    }, 60000); // 每分钟算一天
}

// ==================== 启动 ====================

// 初始化游戏
init();
