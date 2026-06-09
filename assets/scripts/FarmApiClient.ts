export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  timestamp: number;
}

export interface LoginResponse {
  token: string;
  playerId: string;
  newPlayer: boolean;
}

export interface CropConfig {
  cropId: string;
  name: string;
  growTimeSeconds: number;
  sellPrice: number;
  exp: number;
  unlockLevel: number;
}

export interface LandState {
  landId: string;
  landIndex: number;
  status: string;
  cropId?: string;
  plantedAt?: string;
  matureAt?: string;
  mature: boolean;
  unlocked: boolean;
}

export interface FarmStateResponse {
  playerId: string;
  serverTime: string;
  lands: LandState[];
}

export interface InventoryItemResponse {
  itemId: string;
  itemType: string;
  quantity: number;
}

export interface PlayerProfileResponse {
  playerId: string;
  nickName: string;
  level: number;
  exp: number;
  coins: number;
  totalIncome: number;
  dailyIncome: number;
}

export interface PlantResponse {
  landId: string;
  cropId: string;
  plantedAt: string;
  matureAt: string;
}

export interface HarvestResponse {
  landId: string;
  itemId: string;
  itemName: string;
  count: number;
  inventoryQuantity: number;
}

export interface SellItemResponse {
  itemId: string;
  count: number;
  unitPrice: number;
  coinsAdded: number;
  remainingQuantity: number;
  coinsBalance: number;
}

export class FarmApiClient {
  private apiBaseUrl = 'http://localhost:8080';
  private playerId: string | null = null;

  setApiBaseUrl(apiBaseUrl: string): void {
    this.apiBaseUrl = apiBaseUrl.replace(/\/$/, '');
  }

  setPlayerId(playerId: string): void {
    this.playerId = playerId;
  }

  getPlayerId(): string | null {
    return this.playerId;
  }

  async login(code: string, nickName: string): Promise<LoginResponse> {
    const response = await this.request<LoginResponse>('/api/user/login', {
      method: 'POST',
      body: JSON.stringify({ code, nickName, avatarUrl: '' }),
    }, false);
    this.playerId = response.playerId;
    return response;
  }

  getCrops(): Promise<CropConfig[]> {
    return this.request<CropConfig[]>('/api/config/crops');
  }

  getProfile(): Promise<PlayerProfileResponse> {
    return this.request<PlayerProfileResponse>('/api/player/profile');
  }

  getFarmState(): Promise<FarmStateResponse> {
    return this.request<FarmStateResponse>('/api/farm/state');
  }

  getInventory(): Promise<InventoryItemResponse[]> {
    return this.request<InventoryItemResponse[]>('/api/inventory/list');
  }

  plant(landId: string, cropId: string): Promise<PlantResponse> {
    return this.request<PlantResponse>('/api/farm/plant', {
      method: 'POST',
      body: JSON.stringify({ landId, cropId }),
    });
  }

  harvest(landId: string): Promise<HarvestResponse> {
    return this.request<HarvestResponse>('/api/farm/harvest', {
      method: 'POST',
      body: JSON.stringify({ landId }),
    });
  }

  async startStall(): Promise<unknown> {
    return this.request<unknown>('/api/stall/start', { method: 'POST' });
  }

  sellItem(itemId: string, count: number): Promise<SellItemResponse> {
    return this.request<SellItemResponse>('/api/inventory/sell', {
      method: 'POST',
      body: JSON.stringify({ itemId, count }),
    });
  }

  private async request<T>(path: string, init: RequestInit = {}, requirePlayer = true): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    };

    if (requirePlayer) {
      if (!this.playerId) {
        throw new Error('请先登录，获取玩家ID');
      }
      headers['X-Player-Id'] = this.playerId;
    }

    const response = await fetch(`${this.apiBaseUrl}${path}`, {
      ...init,
      headers,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const payload = (await response.json()) as ApiResponse<T>;
    if (payload.code !== 0) {
      throw new Error(payload.message || `业务错误：${payload.code}`);
    }

    return payload.data;
  }
}
