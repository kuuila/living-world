/**
 * 🦋 Living World - 后端服务器
 * 核心：玩家行为收集 + AI演化 + 自动迭代
 */

const express = require('express');
const WebSocket = require('ws');
const http = require('http');
const path = require('path');

// ==================== 世界状态 ====================

const WorldState = {
    age: 0,                    // 世界年龄（天）
    version: '1.0.0',          // 世界版本
    entropy: 0,                // 世界熵值（复杂度）
    
    // 地形数据
    biomes: [
        { name: '草原', color: '#4a7c59', frequency: 0.4 },
        { name: '森林', color: '#228b22', frequency: 0.3 },
        { name: '沙漠', color: '#d4a373', frequency: 0.15 },
        { name: '山脉', color: '#888888', frequency: 0.1 },
        { name: '水晶地', color: '#ff00ff', frequency: 0.05 }
    ],
    
    // 生物群系
    creatures: [],
    
    // 资源点
    resources: [],
    
    // 世界事件
    events: [],
    
    // 玩家数据
    players: new Map(),
    
    // 行为数据
    behaviorData: [],
    
    // AI生成内容队列
    generatedContent: [],
    
    // 演化参数
    evolutionParams: {
        generationRate: 0.1,     // 生成新内容概率
        mutationRate: 0.05,      // 变异率
        adaptationRate: 0.1      // 适应率
    }
};

// ==================== AI 演化引擎 ====================

class EvolutionEngine {
    constructor() {
        this.iteration = 0;
        this.analyzer = new PlayerBehaviorAnalyzer();
        this.generator = new ContentGenerator();
    }
    
    // 处理演化请求
    evolve(playerData, worldState) {
        this.iteration++;
        
        // 1. 分析玩家行为
        const analysis = this.analyzer.analyze(playerData);
        
        // 2. 根据分析结果生成新内容
        const newContent = this.generator.generate(analysis, worldState);
        
        // 3. 应用变化到世界
        this.applyChanges(newContent);
        
        // 4. 更新世界状态
        WorldState.entropy += Math.random() * 0.1;
        WorldState.version = this.incrementVersion();
        
        return {
            iteration: this.iteration,
            analysis: analysis,
            newContent: newContent,
            worldVersion: WorldState.version
        };
    }
    
    // 版本号递增
    incrementVersion() {
        const [major, minor, patch] = WorldState.version.split('.').map(Number);
        if (patch < 99) return `${major}.${minor}.${patch + 1}`;
        if (minor < 99) return `${major}.${minor + 1}.0`;
        return `${major + 1}.0.0`;
    }
    
    // 应用变化到世界
    applyChanges(content) {
        content.forEach(item => {
            switch (item.type) {
                case 'creature':
                    WorldState.creatures.push(item.data);
                    break;
                case 'resource':
                    WorldState.resources.push(item.data);
                    break;
                case 'event':
                    WorldState.events.push({
                        ...item.data,
                        timestamp: Date.now()
                    });
                    break;
                case 'biome':
                    // 修改地形分布
                    this.adjustBiome(item.biome, item.change);
                    break;
            }
            
            WorldState.generatedContent.push({
                ...item,
                timestamp: Date.now()
            });
        });
    }
    
    // 调整生物群系
    adjustBiome(biomeName, change) {
        const biome = WorldState.biomes.find(b => b.name === biomeName);
        if (biome) {
            biome.frequency = Math.max(0.01, Math.min(0.9, biome.frequency + change));
        }
    }
}

// ==================== 玩家行为分析器 ====================

class PlayerBehaviorAnalyzer {
    analyze(playerData) {
        const prefs = playerData.preferences;
        const actions = playerData.actions;
        
        // 计算玩家类型
        const total = Object.values(prefs).reduce((a, b) => a + b, 0);
        const profile = {
            explorer: (prefs.explore / (total || 1)) * 100,
            fighter: (prefs.combat / (total || 1)) * 100,
            socializer: (prefs.social / (total || 1)) * 100,
            builder: (prefs.build / (total || 1)) * 100
        };
        
        // 确定主导类型
        let dominantType = 'explorer';
        let max = 0;
        for (const [type, value] of Object.entries(profile)) {
            if (value > max) {
                max = value;
                dominantType = type;
            }
        }
        
        // 分析行为模式
        const patterns = this.findPatterns(actions);
        
        // 预测玩家需求
        const needs = this.predictNeeds(profile, patterns);
        
        return {
            profile,
            dominantType,
            patterns,
            needs,
            timestamp: Date.now()
        };
    }
    
    // 发现行为模式
    findPatterns(actions) {
        if (actions.length < 3) return [];
        
        const patterns = [];
        
        // 检查连续行为
        for (let i = 0; i < actions.length - 2; i++) {
            const a1 = actions[i].type;
            const a2 = actions[i + 1].type;
            const a3 = actions[i + 2].type;
            
            // 发现重复模式
            if (a1 === a2 && a2 === a3) {
                patterns.push({
                    type: 'repetition',
                    action: a1,
                    count: 3
                });
            }
            
            // 发现交替模式
            if (a1 === a3 && a1 !== a2) {
                patterns.push({
                    type: 'alternation',
                    actions: [a1, a2]
                });
            }
        }
        
        return patterns;
    }
    
    // 预测玩家需求
    predictNeeds(profile, patterns) {
        const needs = [];
        
        if (profile.explorer > 50) {
            needs.push('new_areas');
            needs.push('discoveries');
        }
        
        if (profile.fighter > 50) {
            needs.push('challenges');
            needs.push('combat');
        }
        
        if (profile.socializer > 50) {
            needs.push('npcs');
            needs.push('quests');
        }
        
        if (profile.builder > 50) {
            needs.push('resources');
            needs.push('tools');
        }
        
        // 根据模式预测
        if (patterns.some(p => p.type === 'repetition' && p.count > 3)) {
            needs.push('variety');
        }
        
        return needs;
    }
}

// ==================== 内容生成器 ====================

class ContentGenerator {
    generate(analysis, worldState) {
        const content = [];
        const needs = analysis.needs;
        const profile = analysis.profile;
        
        // 根据需求生成内容
        needs.forEach(need => {
            switch (need) {
                case 'new_areas':
                    content.push(this.generateNewBiome());
                    break;
                case 'discoveries':
                    content.push(this.generateDiscovery());
                    break;
                case 'challenges':
                    content.push(this.generateCreature('hostile'));
                    break;
                case 'combat':
                    content.push(this.generateCombatEvent());
                    break;
                case 'npcs':
                    content.push(this.generateCreature('npc'));
                    break;
                case 'quests':
                    content.push(this.generateQuest());
                    break;
                case 'resources':
                    content.push(this.generateResource());
                    break;
                case 'variety':
                    content.push(this.generateRandomContent());
                    break;
            }
        });
        
        // 随机生成
        if (Math.random() < WorldState.evolutionParams.generationRate) {
            content.push(this.generateRandomContent());
        }
        
        // 变异：基于现有内容生成变异
        if (worldState.resources.length > 10 && Math.random() < WorldState.evolutionParams.mutationRate) {
            content.push(this.mutateResource());
        }
        
        return content;
    }
    
    // 生成新生物群系
    generateNewBiome() {
        const biomeNames = ['冰原', '火山', '浮空岛', '深渊', '极光带'];
        const name = biomeNames[Math.floor(Math.random() * biomeNames.length)];
        
        return {
            type: 'biome',
            name: `生成新地形: ${name}`,
            data: {
                name: name,
                location: { x: Math.random() * 200 - 100, z: Math.random() * 200 - 100 }
            }
        };
    }
    
    // 生成发现物
    generateDiscovery() {
        const discoveries = ['古老遗迹', '神秘洞穴', '漂浮符文', '时空裂隙', '遗失的图书馆'];
        const name = discoveries[Math.floor(Math.random() * discoveries.length)];
        
        return {
            type: 'resource',
            name: `新发现: ${name}`,
            data: {
                type: 'discovery',
                name: name,
                rarity: Math.random()
            }
        };
    }
    
    // 生成生物
    generateCreature(type) {
        const names = {
            hostile: ['影刃狼', '毒雾蛇', '烈焰熊', '虚空行者', '腐化树人'],
            npc: ['流浪商人', '神秘贤者', '探险家', '守护者', '吟游诗人'],
            neutral: ['光之蝶', '晶石兽', '星尘鹿', '云游鱼', '风之精灵']
        };
        
        const nameList = names[type] || names.neutral;
        const name = nameList[Math.floor(Math.random() * nameList.length)];
        
        return {
            type: 'creature',
            name: `生成生物: ${name}`,
            data: {
                name: name,
                type: type,
                level: Math.floor(Math.random() * 10) + 1,
                behavior: type === 'hostile' ? 'aggressive' : 'passive'
            }
        };
    }
    
    // 生成战斗事件
    generateCombatEvent() {
        return {
            type: 'event',
            name: '入侵事件',
            data: {
                name: '暗影入侵',
                description: '黑暗势力正在集结',
                difficulty: Math.floor(Math.random() * 5) + 1,
                duration: 300000 // 5分钟
            }
        };
    }
    
    // 生成任务
    generateQuest() {
        const quests = [
            { name: '寻找失落的碎片', type: 'exploration' },
            { name: '净化腐化之地', type: 'combat' },
            { name: '护送神秘旅人', type: 'escort' },
            { name: '收集稀有材料', type: 'gathering' }
        ];
        
        const quest = quests[Math.floor(Math.random() * quests.length)];
        
        return {
            type: 'event',
            name: `新任务: ${quest.name}`,
            data: {
                name: quest.name,
                type: quest.type,
                reward: {
                    exp: Math.floor(Math.random() * 500) + 100,
                    gold: Math.floor(Math.random() * 200) + 50
                }
            }
        };
    }
    
    // 生成资源
    generateResource() {
        const resources = ['星尘矿', '生命之泉', '远古木材', '魔力水晶', '虚空金属'];
        const name = resources[Math.floor(Math.random() * resources.length)];
        
        return {
            type: 'resource',
            name: `资源点: ${name}`,
            data: {
                type: 'resource',
                name: name,
                amount: Math.floor(Math.random() * 100) + 50,
                regenerateRate: 0.1
            }
        };
    }
    
    // 随机生成内容
    generateRandomContent() {
        const generators = [
            () => this.generateCreature('neutral'),
            () => this.generateDiscovery(),
            () => this.generateResource()
        ];
        
        const generator = generators[Math.floor(Math.random() * generators.length)];
        return generator();
    }
    
    // 变异现有资源
    mutateResource() {
        const resource = WorldState.resources[Math.floor(Math.random() * WorldState.resources.length)];
        
        return {
            type: 'resource',
            name: `变异资源: ${resource.name}`,
            data: {
                type: 'mutated_resource',
                name: resource.name,
                mutation: ['glowing', 'unstable', 'ancient', 'corrupted'][Math.floor(Math.random() * 4)],
                rarity: resource.rarity * 2
            }
        };
    }
}

// ==================== HTTP 服务器 ====================

const app = express();
const server = http.createServer(app);

// 静态文件
app.use('/frontend', express.static(path.join(__dirname, '../frontend')));

// 主页面
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// API: 世界状态
app.get('/api/world', (req, res) => {
    res.json({
        age: WorldState.age,
        version: WorldState.version,
        entropy: WorldState.entropy,
        biomes: WorldState.biomes,
        creatures: WorldState.creatures.length,
        resources: WorldState.resources.length,
        events: WorldState.events.length,
        generatedContent: WorldState.generatedContent.slice(-10)
    });
});

// API: 玩家统计
app.get('/api/stats', (req, res) => {
    res.json({
        totalPlayers: WorldState.players.size,
        totalBehaviors: WorldState.behaviorData.length,
        recentContent: WorldState.generatedContent.slice(-5)
    });
});

// API: 演化报告
app.get('/api/evolution', (req, res) => {
    res.json({
        iteration: evolutionEngine.iteration,
        params: WorldState.evolutionParams,
        recentChanges: WorldState.generatedContent.slice(-20)
    });
});

// ==================== WebSocket ====================

const wss = new WebSocket.Server({ server });

const evolutionEngine = new EvolutionEngine();

wss.on('connection', (ws) => {
    console.log('新玩家连接');
    
    const playerId = Date.now().toString();
    WorldState.players.set(playerId, {
        ws,
        connectedAt: Date.now()
    });
    
    // 发送初始世界状态
    ws.send(JSON.stringify({
        type: 'world_update',
        entropy: WorldState.entropy,
        version: WorldState.version
    }));
    
    // 处理消息
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            handlePlayerMessage(playerId, data, ws);
        } catch (e) {
            console.error('消息解析错误:', e);
        }
    });
    
    // 断开连接
    ws.on('close', () => {
        console.log('玩家断开');
        WorldState.players.delete(playerId);
    });
});

function handlePlayerMessage(playerId, data, ws) {
    switch (data.type) {
        case 'behavior':
            // 记录玩家行为
            WorldState.behaviorData.push({
                playerId,
                ...data.data,
                timestamp: Date.now()
            });
            
            // 分析并反馈
            analyzeAndRespond(data.data, ws);
            break;
            
        case 'evolve':
            // 触发演化
            const result = evolutionEngine.evolve(data.playerData, data.worldState);
            
            // 通知玩家
            ws.send(JSON.stringify({
                type: 'world_update',
                entropy: WorldState.entropy,
                version: WorldState.version
            }));
            
            // 发送AI活动
            if (result.newContent.length > 0) {
                result.newContent.forEach(content => {
                    ws.send(JSON.stringify({
                        type: 'ai_activity',
                        message: content.name
                    }));
                });
                
                ws.send(JSON.stringify({
                    type: 'new_content',
                    content: result.newContent[0]
                }));
            }
            
            // 广播给所有玩家
            broadcast({
                type: 'world_update',
                version: WorldState.version
            });
            break;
    }
}

function analyzeAndRespond(behavior, ws) {
    // 根据行为发送反馈
    const feedback = {
        explore: '探索反馈',
        combat: '战斗反馈',
        social: '社交反馈',
        build: '建造反馈'
    };
    
    if (feedback[behavior.type]) {
        ws.send(JSON.stringify({
            type: 'feedback',
            feedback: {
                type: behavior.type,
                message: behavior.detail || feedback[behavior.type]
            }
        }));
    }
}

function broadcast(message) {
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(message));
        }
    });
}

// ==================== 自动演化循环 ====================

setInterval(() => {
    WorldState.age++;
    
    // 定期生成新内容
    if (WorldState.players.size > 0 && Math.random() < 0.3) {
        const content = evolutionEngine.generator.generateRandomContent();
        evolutionEngine.applyChanges([content]);
        
        // 广播给所有玩家
        broadcast({
            type: 'ai_activity',
            message: `[世界演化] ${content.name}`
        });
    }
}, 60000); // 每分钟执行一次

// ==================== 启动 ====================

const PORT = process.env.PORT || 3456;

server.listen(PORT, () => {
    console.log(`
🦋 Living World Server
══════════════════════════════════════════════════
HTTP Server: http://localhost:${PORT}
WebSocket:   ws://localhost:${PORT}
World Age:   ${WorldState.age} 天
Version:     ${WorldState.version}
Entropy:     ${WorldState.entropy}

特性:
  ✓ 玩家行为实时监控
  ✓ AI 自动内容生成
  ✓ 世界自演化系统
  ✓ 多玩家同步

游戏正在生长中...
`);
});
