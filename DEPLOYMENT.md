# 部署和使用指南

本指南将帮助你了解如何部署 Image2Url SDK 并让其他开发者使用它。

## 📦 发布到 NPM

### 准备工作

1. **获取 NPM 账号**

   ```bash
   # 创建 NPM 账号: https://www.npmjs.com/signup
   # 登录 NPM
   npm login
   ```

2. **设置包名称和权限**
   ```bash
   # 确保包名称唯一且可用
   npm view @image2url/react  # 检查是否已存在
   ```

### 发布步骤

#### 方法一：自动化发布（推荐）

1. **创建 Changeset**

   ```bash
   # 为你的更改创建一个 changeset
   npm run changeset

   # 选择变更类型：
   # - minor: 新功能
   # - patch: 修复
   # - major: 破坏性变更
   ```

2. **提交并推送**

   ```bash
   git add .
   git commit -m "feat: add new feature"
   git push origin main
   ```

3. **自动发布**
   - GitHub Actions 会自动检测 changeset
   - 运行测试
   - 发布到 NPM
   - 创建 GitHub Release

#### 方法二：手动发布

1. **运行发布脚本**

   ```bash
   # 使用我们提供的发布脚本
   node scripts/release.js
   ```

2. **或手动发布**

   ```bash
   # 构建包
   npm run build:packages

   # 发布到 NPM
   cd packages/react
   npm publish --access public

   cd ../../packages/next
   npm publish --access public
   ```

### 环境变量设置

在发布之前，确保设置以下环境变量：

```bash
# NPM 认证令牌
export NPM_TOKEN="your_npm_token"

# GitHub 令牌（用于 GitHub Actions）
export GITHUB_TOKEN="your_github_token"
```

在 GitHub 仓库设置中添加 Secrets：

- `NPM_TOKEN`: NPM 发布令牌
- `GITHUB_TOKEN`: GitHub 访问令牌

## 🚀 开发者使用指南

### 安装 SDK

```bash
# 安装所有包
npm install @image2url/react @image2url/next

# 或者只安装需要的包
npm install @image2url/react  # React Hook
npm install @image2url/next   # Next.js Handler
```

### 基本使用

#### React 应用

```tsx
import React from "react";
import { useImageUpload } from "@image2url/react";

function ImageUploader() {
  const { upload, isUploading, progress, previewUrl, url, error } =
    useImageUpload({
      endpoint: "/api/upload",
      onSuccess: (url) => console.log("Success:", url),
      onError: (error) => console.error("Error:", error),
    });

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        await upload(file);
      } catch (error) {
        // 错误已由 onError 回调处理
      }
    }
  };

  return (
    <div>
      <input
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        disabled={isUploading}
      />

      {isUploading && <div>Uploading... {progress}%</div>}
      {previewUrl && <img src={previewUrl} alt="Preview" />}
      {url && <img src={url} alt="Uploaded" />}
      {error && <div>Error: {error.message}</div>}
    </div>
  );
}
```

#### Next.js API 路由

```typescript
// pages/api/upload.ts
import { createUploadHandler } from "@image2url/next";

export const config = {
  api: {
    bodyParser: false,
  },
};

const handler = createUploadHandler({
  apiKey: process.env.IMAGE2URL_API_KEY,
  allowCors: true,
  allowedDomains: ["localhost:3000"],
  maxUploadSize: "5MB",
});

export default handler;
```

### 高级配置

#### React Hook 配置

```typescript
const { upload } = useImageUpload({
  endpoint: "/api/upload",

  // 文件限制
  limits: {
    maxSize: "10MB",
    allowedTypes: ["image/jpeg", "image/png", "image/webp"],
    maxWidth: 1920,
    maxHeight: 1080,
  },

  // 图像优化
  optimization: {
    compress: true,
    quality: 0.85,
    stripExif: true,
    convertToWebP: false,
    targetSize: "2MB",
  },

  // 重试配置
  retry: {
    attempts: 5,
    backoffMs: 1000,
  },

  // 自定义头部
  headers: {
    Authorization: "Bearer your-token",
    "X-Custom-Header": "value",
  },

  // 回调函数
  onSuccess: (url) => {
    // 上传成功处理
    console.log("Upload successful:", url);
  },
  onError: (error) => {
    // 错误处理
    console.error("Upload failed:", error.code, error.message);

    switch (error.code) {
      case "SIZE_EXCEEDED":
        alert("文件太大");
        break;
      case "TYPE_NOT_ALLOWED":
        alert("文件类型不支持");
        break;
      default:
        alert("上传失败: " + error.message);
    }
  },
});
```

#### Next.js Handler 配置

```typescript
const handler = createUploadHandler({
  // 认证
  apiKey: process.env.IMAGE2URL_API_KEY,

  // 自定义认证中间件
  auth: async (request) => {
    const token = request.headers.get("authorization");
    if (!token || !isValidToken(token)) {
      throw new UploadError("Unauthorized", "UNAUTHORIZED", 401);
    }
  },

  // CORS 配置
  allowCors: true,
  allowedDomains: ["localhost:3000", "yourdomain.com", "*.yourdomain.com"],

  // 上传配置
  maxUploadSize: "5MB",
  timeoutMs: 30000,

  // 自定义上传端点
  uploadUrl: "https://your-service.com/upload",

  // 自定义头部
  headers: {
    "User-Agent": "MyApp/1.0",
  },

  // 调试模式
  debug: process.env.NODE_ENV === "development",
});
```

## 🏗️ 项目集成示例

### Create React App

```bash
# 创建项目
npx create-react-app my-app --template typescript
cd my-app

# 安装 SDK
npm install @image2url/react

# 创建简单的上传组件
# src/components/ImageUploader.tsx
```

### Next.js 应用

```bash
# 创建项目
npx create-next-app@latest my-app --typescript
cd my-app

# 安装 SDK
npm install @image2url/react @image2url/next

# 创建 API 路由
# pages/api/upload.ts

# 创建上传组件
# components/ImageUploader.tsx
```

### Vue.js 应用（通过 CDN）

```html
<!DOCTYPE html>
<html>
  <head>
    <script src="https://unpkg.com/@image2url/react@latest/dist/index.js"></script>
  </head>
  <body>
    <div id="app">
      <!-- 你的应用内容 -->
    </div>
  </body>
</html>
```

## 🌐 CDN 使用

```html
<!-- React Hook -->
<script src="https://unpkg.com/@image2url/react@latest/dist/index.js"></script>

<!-- Next.js Handler (Node.js 环境） -->
<script src="https://unpkg.com/@image2url/next@latest/dist/index.js"></script>
```

## 🔧 故障排除

### 常见问题

1. **NPM 发布失败**

   ```bash
   # 检查 NPM 登录状态
   npm whoami

   # 重新登录
   npm login

   # 检查包名是否已存在
   npm view @image2url/react
   ```

2. **TypeScript 错误**

   ```bash
   # 检查 TypeScript 版本
   npx tsc --version

   # 重新安装依赖
   rm -rf node_modules package-lock.json
   npm install
   ```

3. **构建失败**

   ```bash
   # 清理并重新构建
   npm run clean
   npm run build:packages
   ```

4. **测试失败**

   ```bash
   # 运行特定测试
   npm test -- packages/react/src/__tests__

   # 检查测试覆盖率
   npm run test:coverage
   ```

### 调试技巧

1. **启用调试模式**

   ```typescript
   // React Hook
   const { upload } = useImageUpload({ debug: true });

   // Next.js Handler
   const handler = createUploadHandler({ debug: true });
   ```

2. **查看详细日志**

   ```bash
   # 启用详细日志
   DEBUG=image2url:* npm test
   ```

3. **网络请求调试**
   ```bash
   # 使用浏览器开发者工具查看网络请求
   # 或使用 curl 测试 API 端点
   curl -X POST -F "file=@test.jpg" http://localhost:3000/api/upload
   ```

## 📊 监控和分析

### 使用统计

```typescript
// 在 onError 回调中记录错误
onError: (error) => {
  // 发送错误到监控服务
  analytics.track("upload_error", {
    code: error.code,
    message: error.message,
    userAgent: navigator.userAgent,
  });
};
```

### 性能监控

```typescript
// 在 onSuccess 回调中记录性能数据
onSuccess: (url) => {
  // 记录上传时间和文件大小
  analytics.track("upload_success", {
    fileSize: uploadedFileSize,
    uploadTime: uploadDuration,
    url: url,
  });
};
```

## 🤝 社区和支持

### 获取帮助

1. **文档**: 查看完整的 README 文档
2. **示例**: 运行 `examples/basic-nextjs` 示例
3. **Issues**: [GitHub Issues](https://github.com/your-username/image2url-sdk/issues)
4. **讨论**: [GitHub Discussions](https://github.com/your-username/image2url-sdk/discussions)

### 贡献指南

1. Fork 项目
2. 创建功能分支: `git checkout -b feature/amazing-feature`
3. 提交更改: `git commit -m 'feat: add amazing feature'`
4. 推送分支: `git push origin feature/amazing-feature`
5. 创建 Pull Request

### 版本更新

```bash
# 创建新的 changeset
npm run changeset

# 查看待发布的更改
npm run changeset status

# 版本化包
npm run version

# 发布包
npm run release
```

## 🔗 相关链接

- [NPM 包页面](https://www.npmjs.com/package/@image2url/react)
- [GitHub 仓库](https://github.com/your-username/image2url-sdk)
- [文档网站](https://your-username.github.io/image2url-sdk)
- [示例应用](https://github.com/your-username/image2url-sdk/tree/main/examples)
- [Image2Url 服务](https://www.image2url.com)
