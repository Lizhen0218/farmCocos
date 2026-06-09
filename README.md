# Farm Cocos Client

农场经营 + 摆摊小游戏客户端原型，基于 Cocos Creator 3.8.8 的 `empty-2d` 模板初始化。

## 当前目标

先结合后端已有接口做一版可展示、可测试的轻量原型：

- 登录并创建/读取玩家
- 展示 6 块 2.5D 农田
- 查询作物配置
- 播种
- 成熟后收获
- 查询仓库
- 展示摆摊界面草稿并调用占位接口

## 目录

```text
cocos-client
├── assets
│   ├── resources
│   │   ├── art              SVG 静态视觉资产
│   │   ├── audio            音效占位目录
│   │   └── config/api.json  API 配置
│   └── scripts
│       ├── FarmApiClient.ts 后端接口封装
│       └── FarmPrototype.ts Cocos 原型 UI 和交互
├── docs
│   └── CLIENT_PROTOTYPE.md  客户端原型说明
├── preview.html             浏览器快速预览页
└── package.json             Cocos 项目描述
```

## 快速预览

1. 启动后端 `farm-server`。
2. 在浏览器打开：

```text
D:\Farm\code\cocos-client\preview.html
```

3. API 地址默认是：

```text
http://localhost:8080
```

如果浏览器因为 CORS 拦截请求，需要后端开启跨域，或使用 Cocos Creator 预览/原生环境继续测试。

## Cocos Creator 打开

使用 Cocos Creator 3.8.8 打开目录：

```text
D:\Farm\code\cocos-client
```

当前脚本 `FarmPrototype.ts` 是程序化 UI 原型，后续可在 Cocos 编辑器中创建 `Canvas` 场景节点，并挂载该组件。
