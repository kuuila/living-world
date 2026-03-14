/**
 * 🦋 Living World - 自进化引擎架构
 * 
 * 核心理念：Game as an Organism (GaaO)
 * - 游戏即生命体，而非静态产品
 * - OpenClaw 接管代码生成、编译、热更
 * - 玩家行为作为进化信号
 */

const express = require('express');
const WebSocket = require('ws');
const http = require('http');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

// ==================== 世界核心状态 ====================

const WorldState = {
    age: 0,
    version: '1.0.0',
    entropy: 0,
    
    // 进化参数
    evolutionParams: {
        generationRate: 0.15,
        mutationRate: 0.08,
        adaptationRate: 0.12,
        maxModulesPerDay: 50
    },
    
    // WASM 模块系统
    wasmModules: new Map(),
    activeModules: [],
    
    // 生物群系
    biomes: [
        { name: '草原', color: '#4a7c59', frequency: 0.4, danger: 0.1 },
        { name: '森林', color: '#228b22', frequency: 0.3, danger: 0.2 },
        { name: '沙漠', color: '#d4a373', frequency: 0.15, danger: 0.4 },
        { name: '山脉', color: '#888888', frequency: 0.1, danger: 0.6 },
        { name: '深渊', color: '#1a1a2e', frequency: 0.05, danger: 0.9 }
    ],
    
    // 生物（可进化）
    creatures: [],
    
    // 资源点（动态生成）
    resources: [],
    
    // 世界事件
    events: [],
    
    // Boss 实体（自我迭代）
    omegaBoss: {
        name: 'Ω-原初者',
        level: 100,
        defeatCount: 0,
        skills: ['火焰吐息', '地裂斩', '暗影箭'],
        adaptivePatterns: [],
        lastEvolution: null
    },
    
    // 玩家数据
    players: new Map(),
    
    // 行为信号流
    signalStream: [],
    
    // 生成的代码历史
    generatedCode: [],
    
    // 状态快照（用于回滚）
    snapshots: [],
    
    // 免疫系统状态
    immuneSystem: {
        alerts: [],
        blockedModules: [],
        rollbackCount: 0
    }
};

// ==================== 四层进化循环架构 ====================

/**
 * 第一层：神经感知层 (Omniscient Telemetry)
 * 收集全服信号：热力图、经济流、战斗日志
 */
class OmniscientTelemetry {
    constructor() {
        this.heatmaps = new Map();      // 热力图
        this.economyFlow = [];          // 经济流
        this.combatLogs = [];           // 战斗日志
        this.playerTrajectories = [];   // 玩家轨迹
    }
    
    // 收集信号
    collectSignal(signal) {
        this.analyzeSignal(signal);
        WorldState.signalStream.push({
            ...signal,
            timestamp: Date.now()
        });
        
        // 保持最近 10000 条信号
        if (WorldState.signalStream.length > 10000) {
            WorldState.signalStream.shift();
        }
    }
    
    // 分析信号，寻找异常模式
    analyzeSignal(signal) {
        switch (signal.type) {
            case 'death':
                this.checkDeathHeatmap(signal);
                break;
            case 'trade':
                this.checkEconomyAnomaly(signal);
                break;
            case 'movement':
                this.checkMovementPattern(signal);
                break;
            case 'combat':
                this.checkCombatExploit(signal);
                break;
        }
    }
    
    // 检测死亡热力图异常
    checkDeathHeatmap(signal) {
        const key = `${Math.floor(signal.position.x / 10)}_${Math.floor(signal.position.z / 10)}`;
        const count = this.heatmaps.get(key) || 0;
        this.heatmaps.set(key, count + 1);
        
        // 如果某区域死亡过于集中
        if (count > 50) {
            this.triggerAnomaly('death_hotspot', {
                location: key,
                count: count + 1,
                recommendation: '可能存在卡怪点或难度失衡'
            });
        }
    }
    
    // 检测经济异常
    checkEconomyAnomaly(signal) {
        // 简化：检测物价波动
        if (signal.priceChange && Math.abs(signal.priceChange) > 0.5) {
            this.triggerAnomaly('economy_crash', {
                item: signal.item,
                change: signal.priceChange,
                recommendation: '可能存在刷金漏洞'
            });
        }
    }
    
    // 检测移动模式
    checkMovementPattern(signal) {
        // 检测玩家自发创造的新玩法
        if (signal.pattern === 'repetitive') {
            this.triggerAnomaly('emergent_gameplay', {
                type: 'player_created',
                location: signal.position,
                pattern: signal.pattern,
                recommendation: '玩家可能发明了新玩法，可强化'
            });
        }
    }
    
    // 检测战斗漏洞
    checkCombatExploit(signal) {
        if (signal.damageRatio > 10) { // 伤害异常高
            this.triggerAnomaly('combat_exploit', {
                player: signal.playerId,
                ratio: signal.damageRatio,
                recommendation: '可能存在伤害计算漏洞'
            });
        }
    }
    
    // 触发异常报告
    triggerAnomaly(type, data) {
        const anomaly = {
            type,
            data,
            timestamp: Date.now(),
            processed: false
        };
        
        // 发送给决议引擎
        senateEngine.consider(anomaly);
    }
    
    // 获取热力图数据
    getHeatmap() {
        return Object.fromEntries(this.heatmaps);
    }
}

/**
 * 第二层：议会决议引擎 (The Senate Engine)
 * AI 分析异常，推演多种方案，做出决议
 */
class SenateEngine {
    constructor() {
        this.proposals = [];
        this.decisions = [];
    }
    
    // 考虑异常
    consider(anomaly) {
        console.log(`[议会] 收到异常: ${anomaly.type}`);
        
        // 生成多个提案
        const proposals = this.generateProposals(anomaly);
        
        // 评估并选择最佳方案
        const decision = this.evaluateProposals(proposals, anomaly);
        
        if (decision) {
            this.executeDecision(decision);
        }
    }
    
    // 生成提案
    generateProposals(anomaly) {
        const proposals = [];
        
        switch (anomaly.type) {
            case 'death_hotspot':
                proposals.push({
                    id: 'P1',
                    action: 'terrain_mutate',
                    description: '给该区域地形添加腐蚀属性',
                    risk: 0.3,
                    impact: 0.8
                });
                proposals.push({
                    id: 'P2',
                    action: 'creature_spawn',
                    description: '在该区域生成守护怪物',
                    risk: 0.2,
                    impact: 0.6
                });
                proposals.push({
                    id: 'P3',
                    action: 'nerf_rewards',
                    description: '降低该区域奖励',
                    risk: 0.1,
                    impact: 0.4
                });
                break;
                
            case 'economy_crash':
                proposals.push({
                    id: 'P1',
                    action: 'dynamic_tax',
                    description: '动态调整交易税',
                    risk: 0.4,
                    impact: 0.7
                });
                proposals.push({
                    id: 'P2',
                    action: 'gold_sink',
                    description: '生成金币消耗活动',
                    risk: 0.3,
                    impact: 0.8
                });
                break;
                
            case 'emergent_gameplay':
                proposals.push({
                    id: 'P1',
                    action: 'enhance_gameplay',
                    description: '强化玩家创造的新玩法',
                    risk: 0.1,
                    impact: 0.9
                });
                proposals.push({
                    id: 'P2',
                    action: 'add_leaderboard',
                    description: '为新玩法添加排行榜',
                    risk: 0.1,
                    impact: 0.7
                });
                break;
                
            case 'combat_exploit':
                proposals.push({
                    id: 'P1',
                    action: 'hotfix_damage',
                    description: '修复伤害计算公式',
                    risk: 0.5,
                    impact: 1.0
                });
                proposals.push({
                    id: 'P2',
                    action: 'adaptive_enemy',
                    description: '让敌人适应该战术',
                    risk: 0.3,
                    impact: 0.8
                });
                break;
        }
        
        return proposals;
    }
    
    // 评估提案
    evaluateProposals(proposals, anomaly) {
        if (proposals.length === 0) return null;
        
        // 简化评估：选择影响大、风险低的方案
        let best = proposals[0];
        let bestScore = best.impact / (best.risk + 0.1);
        
        for (const p of proposals) {
            const score = p.impact / (p.risk + 0.1);
            if (score > bestScore) {
                best = p;
                bestScore = score;
            }
        }
        
        return {
            proposal: best,
            anomaly,
            timestamp: Date.now()
        };
    }
    
    // 执行决议
    executeDecision(decision) {
        console.log(`[议会] 执行决议: ${decision.proposal.description}`);
        
        // 记录决策
        this.decisions.push(decision);
        
        // 唤醒幽灵程序员
        ghostCoder.execute(decision);
    }
}

/**
 * 第三层：幽灵程序员 (Ghost Coder)
 * AI 生成代码、编译 WASM 模块
 */
class GhostCoder {
    constructor() {
        this.compilationQueue = [];
        this.moduleCounter = 0;
    }
    
    // 执行代码生成任务
    async execute(decision) {
        const code = this.generateCode(decision);
        
        // 编译为 WASM（模拟）
        const module = await this.compileToWasm(code, decision);
        
        if (module) {
            // 发送给达尔文测试
            darwinianDeployment.test(module, decision);
        }
    }
    
    // 生成代码
    generateCode(decision) {
        const { action, description } = decision.proposal;
        
        // 根据决策类型生成不同代码
        let code = '';
        
        switch (action) {
            case 'terrain_mutate':
                code = this.generateTerrainMutationCode(decision);
                break;
            case 'creature_spawn':
                code = this.generateCreatureSpawnCode(decision);
                break;
            case 'enhance_gameplay':
                code = this.generateGameplayEnhancementCode(decision);
                break;
            case 'adaptive_enemy':
                code = this.generateAdaptiveEnemyCode(decision);
                break;
            default:
                code = this.generateGenericModuleCode(decision);
        }
        
        // 记录生成的代码
        WorldState.generatedCode.push({
            action,
            description,
            code,
            timestamp: Date.now()
        });
        
        return code;
    }
    
    // 生成地形变异代码
    generateTerrainMutationCode(decision) {
        return `
// Auto-generated: Terrain Mutation Module
// Reason: ${decision.anomaly.type}
// Generated: ${new Date().toISOString()}

export function onPlayerEnter(player, terrain) {
    const standingTime = player.getStandingTime();
    
    if (standingTime > 10) {
        // 腐蚀效果
        player.takeDamage(player.maxHealth * 0.05);
        player.showMessage('地面开始腐蚀...');
        
        // 召唤雷击
        if (Math.random() < 0.3) {
            terrain.spawnLightning(player.position);
        }
    }
}

export function update(terrain, deltaTime) {
    // 动态改变地形属性
    terrain.corruptionLevel = Math.min(1.0, terrain.corruptionLevel + 0.001);
}
`;
    }
    
    // 生成怪物刷新代码
    generateCreatureSpawnCode(decision) {
        const creatureTypes = ['影刃狼', '毒雾蛇', '烈焰熊', '虚空行者'];
        const creature = creatureTypes[Math.floor(Math.random() * creatureTypes.length)];
        
        return `
// Auto-generated: Creature Spawn Module
// Creature: ${creature}
// Generated: ${new Date().toISOString()}

const creatureConfig = {
    name: '${creature}',
    level: ${Math.floor(Math.random() * 20) + 10},
    hp: ${Math.floor(Math.random() * 5000) + 2000},
    damage: ${Math.floor(Math.random() * 200) + 50},
    behavior: 'guardian',
    territory: {
        center: { x: 0, z: 0 },
        radius: 50
    }
};

export function spawn(location) {
    return {
        ...creatureConfig,
        position: location,
        spawnTime: Date.now()
    };
}

export function onDeath(creature, killer) {
    // 掉落特殊物品
    if (Math.random() < 0.1) {
        killer.giveItem('守护者之魂', 1);
    }
}
`;
    }
    
    // 生成玩法增强代码
    generateGameplayEnhancementCode(decision) {
        return `
// Auto-generated: Emergent Gameplay Enhancement
// Type: Player-created mini-game
// Generated: ${new Date().toISOString()}

export const miniGame = {
    name: '玩家创造的竞速',
    type: 'race',
    checkpoints: [],
    leaderboard: new Map(),
    
    addCheckpoint(position) {
        this.checkpoints.push({
            position,
            id: this.checkpoints.length
        });
    },
    
    recordTime(playerId, time) {
        const current = this.leaderboard.get(playerId);
        if (!current || time < current) {
            this.leaderboard.set(playerId, time);
            return true; // 新纪录
        }
        return false;
    },
    
    getTopPlayers(count = 10) {
        return [...this.leaderboard.entries()]
            .sort((a, b) => a[1] - b[1])
            .slice(0, count);
    }
};

export function onPlayerPassCheckpoint(player, checkpointId) {
    // 记录时间
    const time = player.getRaceTime();
    if (miniGame.recordTime(player.id, time)) {
        player.showMessage('新纪录！');
    }
}
`;
    }
    
    // 生成自适应敌人代码
    generateAdaptiveEnemyCode(decision) {
        return `
// Auto-generated: Adaptive Enemy Module
// Purpose: Learn from player tactics
// Generated: ${new Date().toISOString()}

export class AdaptiveEnemy {
    constructor(baseConfig) {
        this.config = baseConfig;
        this.learnedPatterns = [];
        this.adaptationLevel = 0;
    }
    
    // 学习玩家战术
    learnFromCombat(combatLog) {
        const patterns = this.analyzePatterns(combatLog);
        
        for (const pattern of patterns) {
            if (!this.learnedPatterns.includes(pattern)) {
                this.learnedPatterns.push(pattern);
                this.adaptationLevel += 0.1;
            }
        }
    }
    
    // 分析战斗模式
    analyzePatterns(log) {
        const patterns = [];
        
        // 检测常用技能
        const skillUsage = {};
        for (const action of log) {
            if (action.type === 'skill') {
                skillUsage[action.skillId] = (skillUsage[action.skillId] || 0) + 1;
            }
        }
        
        // 找出最常用的技能
        const topSkill = Object.entries(skillUsage)
            .sort((a, b) => b[1] - a[1])[0];
        
        if (topSkill) {
            patterns.push(\`counter_\${topSkill[0]}\`);
        }
        
        return patterns;
    }
    
    // 战斗行为
    act(player) {
        // 根据学习到的模式调整策略
        if (this.learnedPatterns.includes('counter_fireball')) {
            // 使用冰霜护盾
            return { skill: 'frostShield', target: self };
        }
        
        return this.config.defaultBehavior;
    }
}
`;
    }
    
    // 生成通用模块代码
    generateGenericModuleCode(decision) {
        return `
// Auto-generated: Generic Module
// Action: ${decision.proposal.action}
// Generated: ${new Date().toISOString()}

export function init() {
    console.log('Module initialized: ${decision.proposal.description}');
}

export function update(deltaTime) {
    // Module update logic
}

export function onEvent(event) {
    // Handle events
}
`;
    }
    
    // 编译为 WASM（模拟）
    async compileToWasm(code, decision) {
        this.moduleCounter++;
        
        const moduleId = `module_${this.moduleCounter}_${Date.now()}`;
        
        console.log(`[幽灵程序员] 编译模块: ${moduleId}`);
        
        // 模拟编译过程
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const module = {
            id: moduleId,
            code,
            action: decision.proposal.action,
            compiledAt: Date.now(),
            status: 'compiled',
            size: code.length
        };
        
        WorldState.wasmModules.set(moduleId, module);
        
        return module;
    }
}

/**
 * 第四层：达尔文测试与部署 (Darwinian Deployment)
 * 灰度投放、模拟玩家测试、热更新
 */
class DarwinianDeployment {
    constructor() {
        this.shadowServers = [];
        this.simulatedPlayers = [];
    }
    
    // 测试模块
    async test(module, decision) {
        console.log(`[达尔文测试] 开始测试模块: ${module.id}`);
        
        // 1. 创建影子服务器
        const shadowServer = this.createShadowServer();
        
        // 2. 部署模拟玩家
        const results = await this.runSimulation(shadowServer, module);
        
        // 3. 评估结果
        const passed = this.evaluateResults(results, module);
        
        if (passed) {
            // 4. 灰度部署
            this.deploy(module, decision);
        } else {
            // 拒绝部署
            console.log(`[达尔文测试] 模块测试失败，拒绝部署`);
            WorldState.immuneSystem.blockedModules.push({
                module,
                reason: results.failures,
                timestamp: Date.now()
            });
        }
    }
    
    // 创建影子服务器
    createShadowServer() {
        return {
            id: `shadow_${Date.now()}`,
            state: JSON.parse(JSON.stringify(WorldState)),
            createdAt: Date.now()
        };
    }
    
    // 运行模拟
    async runSimulation(shadowServer, module) {
        const results = {
            totalTests: 100,
            passed: 0,
            failed: 0,
            failures: []
        };
        
        // 模拟 100 个测试用例
        for (let i = 0; i < 100; i++) {
            const testResult = this.runSingleTest(module);
            
            if (testResult.success) {
                results.passed++;
            } else {
                results.failed++;
                results.failures.push(testResult.error);
            }
        }
        
        return results;
    }
    
    // 运行单个测试
    runSingleTest(module) {
        // 检查常见问题
        const issues = [
            { check: module.code.includes('while(true)'), error: '死循环检测' },
            { check: module.code.includes('process.exit'), error: '进程终止检测' },
            { check: module.size > 100000, error: '模块过大' }
        ];
        
        for (const issue of issues) {
            if (issue.check) {
                return { success: false, error: issue.error };
            }
        }
        
        // 随机通过率（模拟真实测试）
        return { success: Math.random() > 0.1 };
    }
    
    // 评估结果
    evaluateResults(results, module) {
        const passRate = results.passed / results.totalTests;
        
        // 通过率需要 > 90%
        return passRate > 0.9;
    }
    
    // 部署模块
    deploy(module, decision) {
        console.log(`[达尔文测试] 部署模块: ${module.id}`);
        
        // 1. 创建快照
        this.createSnapshot();
        
        // 2. 激活模块
        WorldState.activeModules.push({
            ...module,
            deployedAt: Date.now(),
            decision: decision.proposal.description
        });
        
        // 3. 广播给所有玩家
        broadcast({
            type: 'world_evolution',
            message: `🌍 世界进化: ${decision.proposal.description}`,
            moduleId: module.id
        });
        
        // 4. 更新版本号
        WorldState.version = this.incrementVersion();
        WorldState.entropy += 0.1;
    }
    
    // 创建快照
    createSnapshot() {
        const snapshot = {
            timestamp: Date.now(),
            state: {
                creatures: [...WorldState.creatures],
                resources: [...WorldState.resources],
                events: [...WorldState.events],
                activeModules: [...WorldState.activeModules],
                entropy: WorldState.entropy
            }
        };
        
        WorldState.snapshots.push(snapshot);
        
        // 只保留最近 10 个快照
        if (WorldState.snapshots.length > 10) {
            WorldState.snapshots.shift();
        }
    }
    
    // 回滚
    rollback() {
        if (WorldState.snapshots.length === 0) {
            console.log('[免疫系统] 无可用快照');
            return false;
        }
        
        const snapshot = WorldState.snapshots[WorldState.snapshots.length - 1];
        
        WorldState.creatures = snapshot.state.creatures;
        WorldState.resources = snapshot.state.resources;
        WorldState.events = snapshot.state.events;
        WorldState.entropy = snapshot.state.entropy;
        
        // 移除最近部署的模块
        WorldState.activeModules.pop();
        
        WorldState.immuneSystem.rollbackCount++;
        
        console.log(`[免疫系统] 已回滚到 ${new Date(snapshot.timestamp)}`);
        
        return true;
    }
    
    // 版本号递增
    incrementVersion() {
        const [major, minor, patch] = WorldState.version.split('.').map(Number);
        if (patch < 99) return `${major}.${minor}.${patch + 1}`;
        if (minor < 99) return `${major}.${minor + 1}.0`;
        return `${major + 1}.0.0`;
    }
}

/**
 * 免疫系统 (Digital Immune System)
 * 防止游戏"癌变"
 */
class ImmuneSystem {
    constructor() {
        this.quota = {
            maxCpuTime: 5,      // 毫秒
            maxMemory: 1024,    // KB
            maxModules: 100
        };
    }
    
    // 监控模块
    monitorModules() {
        for (const module of WorldState.activeModules) {
            // 检查资源使用
            if (module.cpuTime > this.quota.maxCpuTime) {
                this.killModule(module, 'CPU 超限');
            }
            
            if (module.memory > this.quota.maxMemory) {
                this.killModule(module, '内存超限');
            }
        }
        
        // 检查模块数量
        if (WorldState.activeModules.length > this.quota.maxModules) {
            // 移除最旧的模块
            const oldest = WorldState.activeModules.shift();
            console.log(`[免疫系统] 移除旧模块: ${oldest.id}`);
        }
    }
    
    // 杀死模块
    killModule(module, reason) {
        const index = WorldState.activeModules.indexOf(module);
        if (index > -1) {
            WorldState.activeModules.splice(index, 1);
        }
        
        WorldState.immuneSystem.alerts.push({
            module: module.id,
            reason,
            timestamp: Date.now()
        });
        
        console.log(`[免疫系统] 杀死模块: ${module.id}, 原因: ${reason}`);
        
        // 通知幽灵程序员重写
        // ghostCoder.rewrite(module);
    }
    
    // 核心价值守门人
    validateChange(change) {
        const coreValues = [
            '努力就有回报',
            '新手不会被立刻杀死',
            '公平竞技',
            '经济稳定'
        ];
        
        // 检查变更是否违反核心价值
        for (const value of coreValues) {
            if (this.violatesCoreValue(change, value)) {
                return { valid: false, reason: `违反核心价值: ${value}` };
            }
        }
        
        return { valid: true };
    }
    
    // 检查是否违反核心价值
    violatesCoreValue(change, value) {
        // 简化实现
        if (value === '新手不会被立刻杀死') {
            if (change.type === 'creature_spawn' && change.data?.danger > 0.8) {
                return true;
            }
        }
        
        return false;
    }
}

// ==================== Omega Boss 自我迭代系统 ====================

class OmegaBossEvolution {
    constructor() {
        this.boss = WorldState.omegaBoss;
    }
    
    // Boss 被击败后进化
    onDefeat(combatLog) {
        this.boss.defeatCount++;
        
        console.log(`[Ω-Boss] 第 ${this.boss.defeatCount} 次被击败，开始进化...`);
        
        // 分析战斗日志
        const patterns = this.analyzeCombatLog(combatLog);
        
        // 生成新技能
        const newSkill = this.generateCounterSkill(patterns);
        
        if (newSkill) {
            this.boss.skills.push(newSkill);
            this.boss.level += 5;
            this.boss.adaptivePatterns.push({
                patterns,
                counterSkill: newSkill,
                timestamp: Date.now()
            });
            
            this.boss.lastEvolution = Date.now();
            
            console.log(`[Ω-Boss] 进化完成，新技能: ${newSkill}`);
            
            // 广播
            broadcast({
                type: 'boss_evolution',
                message: `⚠️ 终极Boss已进化！获得新技能: ${newSkill}`,
                boss: this.boss
            });
        }
    }
    
    // 分析战斗日志
    analyzeCombatLog(log) {
        const patterns = {
            topSkills: [],
            avgDps: 0,
            tactics: []
        };
        
        // 分析最常用的技能
        const skillCount = {};
        let totalDamage = 0;
        let hitCount = 0;
        
        for (const action of log) {
            if (action.type === 'skill') {
                skillCount[action.skillId] = (skillCount[action.skillId] || 0) + 1;
            }
            if (action.type === 'damage') {
                totalDamage += action.amount;
                hitCount++;
            }
        }
        
        // 排序技能
        patterns.topSkills = Object.entries(skillCount)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([skill]) => skill);
        
        patterns.avgDps = hitCount > 0 ? totalDamage / hitCount : 0;
        
        return patterns;
    }
    
    // 生成反制技能
    generateCounterSkill(patterns) {
        const counterSkills = {
            'fireball': '冰霜护盾',
            'ice_spike': '烈焰光环',
            'lightning': '接地结界',
            'heal': '生命汲取',
            'shield': '穿透打击'
        };
        
        const skillPool = [
            '虚空吞噬',
            '时间停滞',
            '重力反转',
            '灵魂撕裂',
            '维度裂隙',
            '因果逆转'
        ];
        
        // 根据玩家常用技能生成反制
        for (const skill of patterns.topSkills) {
            if (counterSkills[skill]) {
                return counterSkills[skill];
            }
        }
        
        // 随机生成高级技能
        return skillPool[Math.floor(Math.random() * skillPool.length)];
    }
}

// ==================== 实例化各层 ====================

const telemetry = new OmniscientTelemetry();
const senateEngine = new SenateEngine();
const ghostCoder = new GhostCoder();
const darwinianDeployment = new DarwinianDeployment();
const immuneSystem = new ImmuneSystem();
const omegaBossEvolution = new OmegaBossEvolution();

// ==================== HTTP 服务器 ====================

const app = express();
const server = http.createServer(app);

app.use('/frontend', express.static(path.join(__dirname, '../frontend')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, '../frontend/index.html')));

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
        activeModules: WorldState.activeModules.length,
        omegaBoss: WorldState.omegaBoss
    });
});

// API: 进化报告
app.get('/api/evolution', (req, res) => {
    res.json({
        version: WorldState.version,
        entropy: WorldState.entropy,
        activeModules: WorldState.activeModules.slice(-10),
        generatedCode: WorldState.generatedCode.slice(-5),
        immuneSystem: {
            alerts: WorldState.immuneSystem.alerts.slice(-5),
            blockedModules: WorldState.immuneSystem.blockedModules.length,
            rollbackCount: WorldState.immuneSystem.rollbackCount
        }
    });
});

// API: Omega Boss 状态
app.get('/api/boss', (req, res) => {
    res.json(WorldState.omegaBoss);
});

// ==================== WebSocket ====================

const wss = new WebSocket.Server({ server });

wss.on('connection', (ws) => {
    const playerId = Date.now().toString();
    WorldState.players.set(playerId, { ws, connectedAt: Date.now() });
    
    ws.send(JSON.stringify({
        type: 'world_update',
        world: {
            version: WorldState.version,
            entropy: WorldState.entropy,
            omegaBoss: WorldState.omegaBoss
        }
    }));
    
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            handlePlayerMessage(playerId, data, ws);
        } catch (e) {
            console.error('消息解析错误:', e);
        }
    });
    
    ws.on('close', () => WorldState.players.delete(playerId));
});

function handlePlayerMessage(playerId, data, ws) {
    switch (data.type) {
        case 'signal':
            // 收集信号
            telemetry.collectSignal(data.signal);
            break;
            
        case 'boss_defeat':
            // Boss 被击败
            omegaBossEvolution.onDefeat(data.combatLog);
            break;
            
        case 'request_evolution':
            // 手动触发进化（调试用）
            const decision = {
                proposal: {
                    action: data.action || 'generic',
                    description: data.description || '手动触发进化',
                    risk: 0.2,
                    impact: 0.8
                }
            };
            ghostCoder.execute(decision);
            break;
    }
}

function broadcast(message) {
    const data = JSON.stringify(message);
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(data);
        }
    });
}

// ==================== 自动进化循环 ====================

setInterval(() => {
    WorldState.age++;
    
    // 免疫系统监控
    immuneSystem.monitorModules();
    
    // 随机进化
    if (Math.random() < WorldState.evolutionParams.generationRate) {
        const decision = {
            proposal: {
                action: ['terrain_mutate', 'creature_spawn', 'enhance_gameplay'][Math.floor(Math.random() * 3)],
                description: '自动进化',
                risk: 0.1,
                impact: 0.6
            }
        };
        ghostCoder.execute(decision);
    }
}, 60000);

// ==================== 启动 ====================

const PORT = process.env.PORT || 3456;

server.listen(PORT, () => {
    console.log(`
🦋 Living World - 自进化引擎架构
══════════════════════════════════════════════════════════
HTTP Server: http://localhost:${PORT}
WebSocket:   ws://localhost:${PORT}

🎮 Game as an Organism (GaaO)

架构层次:
  1️⃣ 神经感知层 - 收集全服信号
  2️⃣ 议会决议引擎 - AI 分析决策
  3️⃣ 幽灵程序员 - 代码生成编译
  4️⃣ 达尔文测试 - 灰度投放热更

免疫系统:
  ✓ CPU/内存配额限制
  ✓ 状态快照回滚
  ✓ 核心价值守门人

特殊系统:
  🐉 Ω-Boss 自我迭代

世界正在生长中...
`);
});
