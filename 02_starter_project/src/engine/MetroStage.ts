import * as pc from 'playcanvas';
import type { ActionMode, EnemyEntity, EnemyKind } from './MoverHitbox';

interface DynamicFx {
  entity: pc.Entity;
  ttlMs: number;
  maxTtlMs: number;
  startScale: number;
  endScale: number;
}

export class MetroStage {
  private readonly app: pc.Application;
  private readonly cameraEntity: pc.Entity;
  private readonly playerRoot: pc.Entity;
  private readonly playerTorso: pc.Entity;
  private readonly playerArm: pc.Entity;
  private readonly playerAura: pc.Entity;
  private readonly enemyNodes = new Map<number, { root: pc.Entity; bodyMat: pc.StandardMaterial; baseColor: pc.Color }>();
  private readonly fxList: DynamicFx[] = [];
  private readonly mats: Record<string, pc.StandardMaterial> = {};
  private glBackend = 'webgl';

  constructor(canvas: HTMLCanvasElement) {
    this.app = new pc.Application(canvas, {
      graphicsDeviceOptions: {
        antialias: true,
        alpha: false,
        powerPreference: 'default',
        preferWebGl2: true,
      },
    });
    this.app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
    this.app.setCanvasResolution(pc.RESOLUTION_AUTO);
    this.app.start();

    const dev = this.app.graphicsDevice as unknown as { isWebGL2?: boolean; gl?: { getParameter: (p: number) => unknown } };
    this.glBackend = dev?.isWebGL2 ? 'webgl2-playcanvas' : 'webgl1-playcanvas';

    this.cameraEntity = new pc.Entity('MainCamera');
    this.cameraEntity.addComponent('camera', {
      clearColor: new pc.Color(0.03, 0.045, 0.09, 1),
      fov: 42,
      nearClip: 0.2,
      farClip: 80,
    });
    this.cameraEntity.setPosition(0, 4.4, 11.4);
    this.cameraEntity.lookAt(0, 1.0, 0);
    this.app.root.addChild(this.cameraEntity);

    this.initMaterials();
    this.buildLights();
    this.buildSubwayEnvironment();

    const pRig = this.buildPlayerRig();
    this.playerRoot = pRig.root;
    this.playerTorso = pRig.torso;
    this.playerArm = pRig.arm;
    this.playerAura = pRig.aura;
  }

  private makeMat(hex: number, emissiveHex?: number, emissiveIntensity = 0.65): pc.StandardMaterial {
    const m = new pc.StandardMaterial();
    const r = ((hex >> 16) & 255) / 255;
    const g = ((hex >> 8) & 255) / 255;
    const b = (hex & 255) / 255;
    m.diffuse = new pc.Color(r, g, b);
    if (emissiveHex !== undefined) {
      const er = ((emissiveHex >> 16) & 255) / 255;
      const eg = ((emissiveHex >> 8) & 255) / 255;
      const eb = (emissiveHex & 255) / 255;
      m.emissive = new pc.Color(er, eg, eb);
      m.emissiveIntensity = emissiveIntensity;
    }
    m.update();
    return m;
  }

  private initMaterials(): void {
    this.mats.floor = this.makeMat(0x162033);
    this.mats.stripe = this.makeMat(0xf59e0b, 0xd97706, 0.35);
    this.mats.wall = this.makeMat(0x0b1220);
    this.mats.pillar = this.makeMat(0x1e293b);
    this.mats.neonCyan = this.makeMat(0x22d3ee, 0x22d3ee, 1.4);
    this.mats.neonPink = this.makeMat(0xf43f5e, 0xf43f5e, 1.3);
    this.mats.rail = this.makeMat(0x475569);
    this.mats.playerBody = this.makeMat(0x0ea5e9, 0x0284c7, 0.4);
    this.mats.playerVisor = this.makeMat(0x67e8f9, 0x22d3ee, 1.6);
    this.mats.aura = this.makeMat(0xfacc15, 0xf59e0b, 1.3);
    this.mats.slash = this.makeMat(0x38bdf8, 0x22d3ee, 1.7);
    this.mats.shockwave = this.makeMat(0xf59e0b, 0xfbbf24, 1.8);
  }

  private buildLights(): void {
    const dir = new pc.Entity('KeyLight');
    dir.addComponent('light', {
      type: 'directional',
      color: new pc.Color(0.85, 0.93, 1.0),
      intensity: 1.35,
    });
    dir.setEulerAngles(48, 28, 0);
    this.app.root.addChild(dir);

    for (const [x, col] of [
      [-6, new pc.Color(0.14, 0.85, 0.95)],
      [0, new pc.Color(0.95, 0.25, 0.45)],
      [6, new pc.Color(0.14, 0.85, 0.95)],
    ] as const) {
      const pt = new pc.Entity(`NeonPoint_${x}`);
      pt.addComponent('light', {
        type: 'point',
        color: col,
        intensity: 1.6,
        range: 14,
      });
      pt.setPosition(x, 3.8, 0.5);
      this.app.root.addChild(pt);
    }
  }

  private spawnStaticBox(name: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, mat: pc.StandardMaterial): void {
    const e = new pc.Entity(name);
    e.addComponent('render', { type: 'box', material: mat });
    e.setPosition(x, y, z);
    e.setLocalScale(sx, sy, sz);
    this.app.root.addChild(e);
  }

  private buildSubwayEnvironment(): void {
    // Platform deck
    this.spawnStaticBox('PlatformDeck', 0, -0.25, 0, 24, 0.5, 5.2, this.mats.floor);
    // Safety yellow strip near track edge
    this.spawnStaticBox('SafetyLineFront', 0, 0.01, -2.05, 24, 0.03, 0.18, this.mats.stripe);
    this.spawnStaticBox('SafetyLineBack', 0, 0.01, 2.05, 24, 0.03, 0.14, this.mats.stripe);
    // Track pit and rails in background
    this.spawnStaticBox('TrackBed', 0, -0.55, -3.5, 28, 0.2, 2.8, this.mats.wall);
    this.spawnStaticBox('RailA', 0, -0.4, -2.8, 28, 0.09, 0.1, this.mats.rail);
    this.spawnStaticBox('RailB', 0, -0.4, -4.0, 28, 0.09, 0.1, this.mats.rail);
    // Back tunnel wall
    this.spawnStaticBox('TunnelWall', 0, 2.6, -5.0, 30, 6.2, 0.3, this.mats.wall);

    // Repeating subway neon pillars and glowing ceiling sign strips
    for (let x = -9; x <= 9; x += 4.5) {
      this.spawnStaticBox(`Pillar_${x}`, x, 2.2, -2.35, 0.45, 4.4, 0.45, this.mats.pillar);
      this.spawnStaticBox(`NeonTrim_${x}`, x, 2.2, -2.1, 0.1, 3.6, 0.08, x % 9 === 0 ? this.mats.neonPink : this.mats.neonCyan);
      this.spawnStaticBox(`CeilingBeam_${x}`, x, 4.5, -1.2, 0.4, 0.25, 6.8, this.mats.pillar);
    }
    this.spawnStaticBox('HeaderNeonBar', 0, 4.1, -4.75, 24, 0.14, 0.12, this.mats.neonCyan);
  }

  private buildPlayerRig(): { root: pc.Entity; torso: pc.Entity; arm: pc.Entity; aura: pc.Entity } {
    const root = new pc.Entity('PlayerRoot');
    const torso = new pc.Entity('PlayerTorso');
    torso.addComponent('render', { type: 'box', material: this.mats.playerBody });
    torso.setPosition(0, 0.85, 0);
    torso.setLocalScale(0.65, 0.95, 0.45);
    root.addChild(torso);

    const head = new pc.Entity('PlayerHead');
    head.addComponent('render', { type: 'box', material: this.mats.pillar });
    head.setPosition(0, 1.55, 0);
    head.setLocalScale(0.42, 0.42, 0.42);
    root.addChild(head);

    const visor = new pc.Entity('PlayerVisor');
    visor.addComponent('render', { type: 'box', material: this.mats.playerVisor });
    visor.setPosition(0.16, 1.58, 0);
    visor.setLocalScale(0.22, 0.12, 0.44);
    root.addChild(visor);

    const arm = new pc.Entity('PlayerArm');
    arm.addComponent('render', { type: 'box', material: this.mats.neonCyan });
    arm.setPosition(0.46, 0.96, 0.18);
    arm.setLocalScale(0.55, 0.2, 0.2);
    root.addChild(arm);

    const aura = new pc.Entity('PlayerSuperAura');
    aura.addComponent('render', { type: 'cylinder', material: this.mats.aura });
    aura.setPosition(0, 0.1, 0);
    aura.setLocalScale(1.45, 0.08, 1.45);
    aura.enabled = false;
    root.addChild(aura);

    this.app.root.addChild(root);
    return { root, torso, arm, aura };
  }

  private createEnemyRig(kind: EnemyKind): { root: pc.Entity; bodyMat: pc.StandardMaterial; baseColor: pc.Color } {
    const colorMap: Record<EnemyKind, number> = {
      punk: 0xf43f5e,
      drone: 0xa855f7,
      enforcer: 0xf97316,
      striker: 0xec4899,
      train_boss: 0xdc2626,
    };
    const hex = colorMap[kind];
    const bodyMat = this.makeMat(hex, hex, kind === 'train_boss' ? 0.85 : 0.4);
    const baseColor = bodyMat.diffuse.clone();
    const root = new pc.Entity(`Enemy_${kind}`);

    if (kind === 'train_boss') {
      const chassis = new pc.Entity('BossChassis');
      chassis.addComponent('render', { type: 'box', material: bodyMat });
      chassis.setPosition(0, 1.25, 0);
      chassis.setLocalScale(2.35, 2.1, 1.55);
      root.addChild(chassis);

      const core = new pc.Entity('BossHeadlamp');
      core.addComponent('render', { type: 'cylinder', material: this.mats.aura });
      core.setEulerAngles(0, 0, 90);
      core.setPosition(-1.18, 1.35, 0);
      core.setLocalScale(0.65, 0.25, 0.65);
      root.addChild(core);
    } else if (kind === 'drone') {
      const hull = new pc.Entity('DroneHull');
      hull.addComponent('render', { type: 'sphere', material: bodyMat });
      hull.setPosition(0, 1.05, 0);
      hull.setLocalScale(0.75, 0.55, 0.75);
      root.addChild(hull);
    } else {
      const h = kind === 'enforcer' ? 1.15 : 0.95;
      const body = new pc.Entity('EnemyBody');
      body.addComponent('render', { type: 'box', material: bodyMat });
      body.setPosition(0, h * 0.82, 0);
      body.setLocalScale(kind === 'enforcer' ? 0.78 : 0.58, h, 0.46);
      root.addChild(body);

      const eye = new pc.Entity('EnemyEye');
      eye.addComponent('render', { type: 'box', material: this.mats.neonPink });
      eye.setPosition(-0.22, h * 1.48, 0);
      eye.setLocalScale(0.24, 0.12, 0.34);
      root.addChild(eye);
    }

    this.app.root.addChild(root);
    return { root, bodyMat, baseColor };
  }

  spawnHitFx(x: number, y: number, z: number, heavy = false): void {
    const e = new pc.Entity('HitSlashFx');
    e.addComponent('render', { type: 'box', material: heavy ? this.mats.aura : this.mats.slash });
    e.setPosition(x, y, z);
    e.setEulerAngles(0, 0, heavy ? 22 : -18);
    this.app.root.addChild(e);
    this.fxList.push({
      entity: e,
      ttlMs: heavy ? 210 : 140,
      maxTtlMs: heavy ? 210 : 140,
      startScale: heavy ? 0.95 : 0.65,
      endScale: heavy ? 1.65 : 1.1,
    });
  }

  spawnSuperShockwave(x: number, z: number): void {
    const e = new pc.Entity('SuperShockwaveFx');
    e.addComponent('render', { type: 'cylinder', material: this.mats.shockwave });
    e.setPosition(x, 0.25, z);
    this.app.root.addChild(e);
    this.fxList.push({
      entity: e,
      ttlMs: 520,
      maxTtlMs: 520,
      startScale: 1.0,
      endScale: 9.5,
    });
  }

  sync(
    playerX: number,
    playerZ: number,
    playerFacing: 1 | -1,
    playerMode: ActionMode,
    isInvincible: boolean,
    enemies: EnemyEntity[],
    dtMs: number
  ): void {
    this.playerRoot.setPosition(playerX, 0, playerZ);
    this.playerRoot.setLocalScale(playerFacing, 1, 1);

    if (playerMode === 'slide') {
      this.playerTorso.setEulerAngles(0, 0, -28);
      this.playerTorso.setPosition(0, 0.56, 0);
    } else {
      this.playerTorso.setEulerAngles(0, 0, 0);
      this.playerTorso.setPosition(0, 0.85, 0);
    }

    if (playerMode === 'light' || playerMode === 'heavy' || playerMode === 'super') {
      this.playerArm.setPosition(playerMode === 'heavy' ? 0.72 : 0.62, 0.96, 0.14);
      this.playerArm.setLocalScale(playerMode === 'heavy' ? 0.85 : 0.72, 0.22, 0.22);
    } else {
      this.playerArm.setPosition(0.42, 0.94, 0.18);
      this.playerArm.setLocalScale(0.48, 0.2, 0.2);
    }
    this.playerAura.enabled = isInvincible;

    // Camera follows player gently along X axis
    const camX = Math.max(-3.8, Math.min(3.8, playerX * 0.45));
    this.cameraEntity.setPosition(camX, 4.4, 11.4);
    this.cameraEntity.lookAt(camX, 1.05, 0);

    const aliveIds = new Set<number>();
    for (const en of enemies) {
      aliveIds.add(en.id);
      let rig = this.enemyNodes.get(en.id);
      if (!rig) {
        rig = this.createEnemyRig(en.kind);
        this.enemyNodes.set(en.id, rig);
      }
      rig.root.setPosition(en.x, 0, en.z);
      rig.root.setLocalScale(-en.facing, 1, 1);
      if (en.hitFlashMs > 0) {
        rig.bodyMat.diffuse.set(1, 1, 1);
      } else {
        rig.bodyMat.diffuse.copy(rig.baseColor);
      }
      rig.bodyMat.update();
    }

    for (const [id, rig] of this.enemyNodes.entries()) {
      if (!aliveIds.has(id)) {
        rig.root.destroy();
        rig.bodyMat.destroy();
        this.enemyNodes.delete(id);
      }
    }

    for (let i = this.fxList.length - 1; i >= 0; i--) {
      const fx = this.fxList[i];
      fx.ttlMs -= dtMs;
      if (fx.ttlMs <= 0) {
        fx.entity.destroy();
        this.fxList.splice(i, 1);
        continue;
      }
      const p = 1 - fx.ttlMs / fx.maxTtlMs;
      const s = fx.startScale + (fx.endScale - fx.startScale) * p;
      fx.entity.setLocalScale(s, fx.entity.name === 'SuperShockwaveFx' ? 0.1 : s * 0.3, s);
    }
  }

  clearDynamicEntities(): void {
    for (const rig of this.enemyNodes.values()) {
      rig.root.destroy();
      rig.bodyMat.destroy();
    }
    this.enemyNodes.clear();
    for (const fx of this.fxList) {
      fx.entity.destroy();
    }
    this.fxList.length = 0;
  }

  getWorldScreenPos(x: number, y: number, z: number): { x: number; y: number } {
    const cam = this.cameraEntity.camera;
    if (!cam) return { x: 0, y: 0 };
    const pt = cam.worldToScreen(new pc.Vec3(x, y, z));
    return { x: Number(pt.x.toFixed(1)), y: Number(pt.y.toFixed(1)) };
  }

  getActiveEntityCount(): number {
    return this.enemyNodes.size + this.fxList.length + 1;
  }

  getGlBackend(): string {
    return this.glBackend;
  }
}
