# Melora Frontend

Melora 是一个现代化的沉浸式流媒体音乐播放器，专为高保真音频体验而设计。

## ✨ 特性

- 🎵 **沉浸式播放体验**：基于 Web Audio API 的实时频谱可视化
- 🎨 **动态主题**：根据专辑封面自动提取并应用的主题色系统
- 🔐 **安全认证**：完整的 JWT 认证流程，支持无感 Token 刷新
- 📱 **响应式设计**：完美适配桌面端与移动端
- ⚡ **高性能架构**：基于 Vue 3 + Vite + Pinia 构建

## 🛠️ 技术栈

- **框架**: Vue 3 (Composition API)
- **构建工具**: Vite
- **状态管理**: Pinia (持久化存储)
- **样式**: Tailwind CSS + Reka UI (Headless 组件)
- **图标**: Lucide Vue Next
- **API 客户端**: Axios (拦截器封装)

## 🚀 快速开始

### 前置要求

- Node.js >= 18
- pnpm >= 8

### 安装依赖

```bash
pnpm install
```

### 启动开发服务器

```bash
pnpm dev
```

### 构建生产版本

```bash
pnpm build
```

### 代码检查

```bash
pnpm lint
```

## 📂 项目结构

```
src/
├── api/            # API 接口定义与类型
├── assets/         # 静态资源
├── components/     # 通用组件
│   └── ui/         # 基础 UI 组件库
├── composables/    # 组合式函数 (Hooks)
├── lib/            # 工具函数与辅助类
├── router/         # 路由配置
├── stores/         # Pinia 状态管理
├── styles/         # 全局样式
└── views/          # 页面视图
```

## 📝 环境变量

复制 `.env.example`（如果存在）到 `.env` 并配置以下变量：

```env
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

## 📄 License

MIT
