import {
  _decorator,
  Color,
  Component,
  director,
  EventTouch,
  Graphics,
  Label,
  Node,
  Size,
  UITransform,
  Vec3,
} from 'cc';
import {
  CropConfig,
  FarmApiClient,
  FarmStateResponse,
  InventoryItemResponse,
  LandState,
  PlayerProfileResponse,
} from './FarmApiClient';

const { ccclass, property } = _decorator;

type TabName = 'farm' | 'warehouse' | 'stall' | 'config';

@ccclass('FarmPrototype')
export class FarmPrototype extends Component {
  @property
  apiBaseUrl = 'http://localhost:8080';

  @property
  loginCode = 'dev001';

  @property
  nickName = '测试农场主';

  private readonly api = new FarmApiClient();
  private root!: Node;
  private content!: Node;
  private statusLabel!: Label;
  private playerLabel!: Label;
  private coinsLabel!: Label;
  private selectedCropId = 'tomato';
  private crops: CropConfig[] = [];
  private farmState: FarmStateResponse | null = null;
  private inventory: InventoryItemResponse[] = [];
  private profile: PlayerProfileResponse | null = null;
  private activeTab: TabName = 'farm';
  private tickElapsed = 0;

  start(): void {
    this.api.setApiBaseUrl(this.apiBaseUrl);
    this.buildShell();
    void this.bootstrap();
  }

  update(deltaTime: number): void {
    if (this.activeTab !== 'farm' || !this.farmState) {
      return;
    }
    this.tickElapsed += deltaTime;
    if (this.tickElapsed < 1) {
      return;
    }
    this.tickElapsed = 0;
    if (this.farmState.lands.some((land) => land.status !== 'EMPTY' && land.matureAt)) {
      this.renderFarm();
    }
  }

  private async bootstrap(): Promise<void> {
    try {
      this.setStatus('正在连接后端...');
      const login = await this.api.login(this.loginCode, this.nickName);
      this.playerLabel.string = `玩家 ${login.playerId}`;
      this.setStatus(login.newPlayer ? '新农场主创建成功' : '欢迎回来，农场主');
      await this.refreshAll();
    } catch (error) {
      this.setStatus(this.errorMessage(error));
      this.renderOfflineHint();
    }
  }

  private async refreshAll(): Promise<void> {
    this.crops = await this.api.getCrops();
    this.profile = await this.api.getProfile();
    this.farmState = await this.api.getFarmState();
    this.inventory = await this.api.getInventory();
    this.coinsLabel.string = `金币 ${this.profile.coins}`;
    this.renderActiveTab();
  }

  private buildShell(): void {
    const scene = director.getScene();
    const sceneCanvas = scene ? scene.getChildByName('Canvas') : null;
    const canvas = sceneCanvas || this.node;
    this.root = this.createPanel('Root', new Size(720, 1280), new Color(245, 248, 235, 255));
    canvas.addChild(this.root);

    const header = this.createPanel('Header', new Size(680, 132), new Color(80, 139, 92, 255));
    header.setPosition(0, 552);
    this.root.addChild(header);
    this.addLabel(header, '农场美食摊', 34, new Vec3(-210, 28), new Color(255, 255, 244, 255));
    this.playerLabel = this.addLabel(header, '玩家 -', 18, new Vec3(198, 36), new Color(255, 255, 244, 255));
    this.coinsLabel = this.addLabel(header, '金币 -', 20, new Vec3(202, 4), new Color(255, 237, 153, 255));
    this.statusLabel = this.addLabel(header, '准备中', 18, new Vec3(0, -42), new Color(229, 250, 215, 255));

    this.content = this.createPanel('Content', new Size(680, 860), new Color(252, 249, 233, 255));
    this.content.setPosition(0, 42);
    this.root.addChild(this.content);

    const tabs = this.createPanel('Tabs', new Size(680, 112), new Color(239, 229, 197, 255));
    tabs.setPosition(0, -520);
    this.root.addChild(tabs);
    this.addButton(tabs, '农场', new Vec3(-250, 0), () => this.switchTab('farm'));
    this.addButton(tabs, '仓库', new Vec3(-84, 0), () => this.switchTab('warehouse'));
    this.addButton(tabs, '摆摊', new Vec3(84, 0), () => this.switchTab('stall'));
    this.addButton(tabs, '配置', new Vec3(250, 0), () => this.switchTab('config'));
  }

  private switchTab(tab: TabName): void {
    this.activeTab = tab;
    this.renderActiveTab();
  }

  private renderActiveTab(): void {
    this.content.removeAllChildren();
    if (this.activeTab === 'farm') {
      this.renderFarm();
    } else if (this.activeTab === 'warehouse') {
      this.renderWarehouse();
    } else if (this.activeTab === 'stall') {
      this.renderStall();
    } else {
      this.renderConfig();
    }
  }

  private renderFarm(): void {
    this.addLabel(this.content, '2.5D 农场', 28, new Vec3(-250, 386), new Color(75, 95, 65, 255));
    this.addLabel(this.content, '选择作物后点击空地播种；成熟后点击收获。', 18, new Vec3(-104, 346), new Color(109, 112, 87, 255));

    this.crops.forEach((crop, index) => {
      const x = -220 + index * 220;
      const selected = crop.cropId === this.selectedCropId;
      this.addButton(
        this.content,
        `${crop.name} ${crop.growTimeSeconds}s`,
        new Vec3(x, 286),
        () => {
          this.selectedCropId = crop.cropId;
          this.renderFarm();
        },
        selected ? new Color(78, 151, 96, 255) : new Color(210, 185, 123, 255),
      );
    });

    const lands = this.farmState ? this.farmState.lands : [];
    for (let index = 0; index < 12; index++) {
      const land = lands.find((item) => item.landIndex === index + 1) || null;
      const row = Math.floor(index / 3);
      const col = index % 3;
      const x = (col - 1) * 184;
      const y = 148 - row * 112;
      if (land) {
        this.addLandTile(land, new Vec3(x, y));
      } else {
        this.addLockedLandTile(index + 1, new Vec3(x, y));
      }
    }

    this.addButton(this.content, '刷新农场', new Vec3(220, -360), () => void this.refreshAll(), new Color(91, 139, 177, 255));
  }

  private renderWarehouse(): void {
    this.addLabel(this.content, '仓库', 28, new Vec3(-284, 386), new Color(75, 95, 65, 255));
    this.addLabel(this.content, '当前后端已支持收获入仓、仓库列表和直接售出。', 18, new Vec3(-30, 346), new Color(109, 112, 87, 255));

    if (this.inventory.length === 0) {
      this.addLabel(this.content, '仓库还是空的，先去农场收获作物。', 24, new Vec3(0, 80), new Color(128, 105, 73, 255));
      return;
    }

    this.inventory.forEach((item, index) => {
      const y = 220 - index * 86;
      const card = this.createPanel(`Item-${item.itemId}`, new Size(580, 64), new Color(255, 250, 226, 255));
      card.setPosition(0, y);
      this.content.addChild(card);
      this.addLabel(card, this.cropName(item.itemId), 22, new Vec3(-190, 0), new Color(75, 95, 65, 255));
      this.addLabel(card, item.itemType, 16, new Vec3(30, 0), new Color(151, 119, 70, 255));
      this.addLabel(card, `x ${item.quantity}`, 24, new Vec3(142, 0), new Color(204, 124, 38, 255));
      this.addButton(card, '售出', new Vec3(244, 0), () => void this.sellItem(item.itemId), new Color(216, 135, 61, 255), new Size(82, 42));
    });
  }

  private renderStall(): void {
    this.addLabel(this.content, '摆摊预览', 28, new Vec3(-250, 386), new Color(75, 95, 65, 255));
    this.addLabel(this.content, '摆摊是下一阶段核心玩法：顾客订单、食材消耗、60秒结算。', 18, new Vec3(-30, 346), new Color(109, 112, 87, 255));
    this.addIllustration(this.content, new Vec3(0, 90));
    this.addButton(this.content, '调用开始摆摊接口', new Vec3(0, -218), () => void this.tryStartStall(), new Color(212, 99, 79, 255));
    this.addLabel(this.content, '当前后端 /api/stall/start 返回占位 session，finish 尚未真实结算。', 17, new Vec3(0, -292), new Color(128, 105, 73, 255));
  }

  private renderConfig(): void {
    this.addLabel(this.content, '配置表', 28, new Vec3(-264, 386), new Color(75, 95, 65, 255));
    this.addLabel(this.content, '后端当前从 crops.json 下发作物配置。', 18, new Vec3(-150, 346), new Color(109, 112, 87, 255));
    this.crops.forEach((crop, index) => {
      const y = 230 - index * 98;
      const text = `${crop.name} / ${crop.cropId} / 成熟 ${crop.growTimeSeconds}s / 直售 ${crop.sellPrice} 金币`;
      this.addLabel(this.content, text, 21, new Vec3(0, y), new Color(94, 88, 65, 255));
    });
  }

  private async tryStartStall(): Promise<void> {
    try {
      this.setStatus('正在开始摆摊...');
      await this.api.startStall();
      this.setStatus('摆摊接口已调用，等待后端实现真实订单');
    } catch (error) {
      this.setStatus(this.errorMessage(error));
    }
  }

  private async sellItem(itemId: string): Promise<void> {
    try {
      this.setStatus(`正在售出 ${this.cropName(itemId)}...`);
      const result = await this.api.sellItem(itemId, 1);
      this.coinsLabel.string = `金币 ${result.coinsBalance}`;
      await this.refreshAll();
      this.setStatus(`售出成功，获得 ${result.coinsAdded} 金币`);
    } catch (error) {
      this.setStatus(this.errorMessage(error));
    }
  }

  private addLandTile(land: LandState, position: Vec3): void {
    const tile = new Node(`Land-${land.landIndex}`);
    tile.setPosition(position);
    this.content.addChild(tile);
    const transform = tile.addComponent(UITransform);
    transform.setContentSize(158, 100);
    const graphics = tile.addComponent(Graphics);
    graphics.fillColor = land.status === 'EMPTY' ? new Color(133, 91, 54, 255) : new Color(104, 151, 76, 255);
    graphics.strokeColor = new Color(69, 46, 31, 255);
    graphics.lineWidth = 5;
    graphics.moveTo(0, 48);
    graphics.lineTo(78, 0);
    graphics.lineTo(0, -48);
    graphics.lineTo(-78, 0);
    graphics.close();
    graphics.fill();
    graphics.stroke();

    const title = land.status === 'EMPTY' ? `土地 ${land.landIndex}` : this.cropName(land.cropId || '');
    this.addLabel(tile, title, 19, new Vec3(0, 6), new Color(255, 247, 210, 255));
    this.addLabel(tile, this.landSubtitle(land), 15, new Vec3(0, -22), new Color(255, 236, 178, 255));
    tile.on(Node.EventType.TOUCH_END, () => void this.handleLandTap(land));
  }

  private addLockedLandTile(index: number, position: Vec3): void {
    const tile = new Node(`Land-Locked-${index}`);
    tile.setPosition(position);
    this.content.addChild(tile);
    const transform = tile.addComponent(UITransform);
    transform.setContentSize(152, 82);
    const graphics = tile.addComponent(Graphics);
    graphics.fillColor = new Color(166, 150, 112, 255);
    graphics.strokeColor = new Color(105, 91, 72, 255);
    graphics.lineWidth = 4;
    graphics.roundRect(-76, -41, 152, 82, 10);
    graphics.fill();
    graphics.stroke();
    this.addLabel(tile, '未解锁', 18, new Vec3(0, 8), new Color(255, 247, 210, 255));
    this.addLabel(tile, '升级开放', 14, new Vec3(0, -18), new Color(255, 236, 178, 255));
    tile.on(Node.EventType.TOUCH_END, () => this.setStatus('该区域尚未解锁'));
  }

  private async handleLandTap(land: LandState): Promise<void> {
    try {
      if (land.status === 'EMPTY') {
        this.setStatus(`正在播种 ${this.cropName(this.selectedCropId)}...`);
        await this.api.plant(land.landId, this.selectedCropId);
      } else {
        this.setStatus('正在收获...');
        await this.api.harvest(land.landId);
      }
      await this.refreshAll();
      this.setStatus('操作成功');
    } catch (error) {
      this.setStatus(this.errorMessage(error));
    }
  }

  private renderOfflineHint(): void {
    this.content.removeAllChildren();
    this.addLabel(this.content, '无法连接后端', 30, new Vec3(0, 160), new Color(178, 73, 56, 255));
    this.addLabel(this.content, '请先在 farm-server 启动 Spring Boot 服务，再刷新客户端。', 21, new Vec3(0, 96), new Color(105, 91, 72, 255));
    this.addLabel(this.content, `API: ${this.apiBaseUrl}`, 18, new Vec3(0, 42), new Color(105, 91, 72, 255));
  }

  private addIllustration(parent: Node, position: Vec3): void {
    const board = this.createPanel('StallBoard', new Size(440, 210), new Color(255, 236, 190, 255));
    board.setPosition(position);
    parent.addChild(board);
    this.addLabel(board, '顾客区', 20, new Vec3(-150, 62), new Color(92, 75, 54, 255));
    this.addLabel(board, '订单气泡', 20, new Vec3(80, 62), new Color(92, 75, 54, 255));
    this.addLabel(board, '出餐台', 20, new Vec3(-130, -18), new Color(92, 75, 54, 255));
    this.addLabel(board, '食材区', 20, new Vec3(118, -18), new Color(92, 75, 54, 255));
    this.addLabel(board, 'Combo / 金币 / 倒计时', 18, new Vec3(0, -78), new Color(183, 104, 44, 255));
  }

  private createPanel(name: string, size: Size, color: Color): Node {
    const node = new Node(name);
    const transform = node.addComponent(UITransform);
    transform.setContentSize(size);
    const graphics = node.addComponent(Graphics);
    const w = size.width / 2;
    const h = size.height / 2;
    graphics.fillColor = color;
    graphics.roundRect(-w, -h, size.width, size.height, 18);
    graphics.fill();
    return node;
  }

  private addButton(parent: Node, text: string, position: Vec3, onTap: (event?: EventTouch) => void, color = new Color(78, 151, 96, 255), size = new Size(150, 54)): Node {
    const button = this.createPanel(`Button-${text}`, size, color);
    button.setPosition(position);
    parent.addChild(button);
    this.addLabel(button, text, 17, Vec3.ZERO, new Color(255, 255, 245, 255));
    button.on(Node.EventType.TOUCH_END, onTap);
    return button;
  }

  private addLabel(parent: Node, text: string, fontSize: number, position: Vec3, color: Color): Label {
    const node = new Node(`Label-${text.slice(0, 8)}`);
    node.setPosition(position);
    parent.addChild(node);
    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = fontSize;
    label.lineHeight = Math.round(fontSize * 1.25);
    label.color = color;
    return label;
  }

  private setStatus(message: string): void {
    if (this.statusLabel) {
      this.statusLabel.string = message;
    }
  }

  private cropName(cropId: string): string {
    const crop = this.crops.find((item) => item.cropId === cropId);
    return crop ? crop.name : cropId || '空地';
  }

  private landSubtitle(land: LandState): string {
    if (land.status === 'EMPTY') {
      return '点击播种';
    }
    if (this.isMatureNow(land)) {
      return '点击收获';
    }
    if (!land.matureAt) {
      return '成长中';
    }
    const left = Math.max(0, Math.ceil((new Date(land.matureAt).getTime() - Date.now()) / 1000));
    return left > 0 ? `${left}s 后成熟` : '点击收获';
  }

  private isMatureNow(land: LandState): boolean {
    if (land.mature) {
      return true;
    }
    if (land.status === 'EMPTY' || !land.matureAt) {
      return false;
    }
    return new Date(land.matureAt).getTime() <= Date.now();
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
