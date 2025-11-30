# 🚀 快速部署检查清单

## 发布前准备

### ✅ 环境检查

- [ ] Node.js 18+ 已安装
- [ ] npm 或 yarn 已安装并配置
- [ ] Git 已配置并可以推送到远程仓库
- [ ] 已登录 NPM: `npm whoami`
- [ ] 已获取 NPM 发布权限（如果有组织包）
- [ ] 代码已提交到 main 分支
- [ ] 工作目录干净（无未提交的更改）

### ✅ 代码质量检查

- [ ] 所有测试通过: `npm test`
- [ ] 代码检查通过: `npm run lint`
- [ ] TypeScript 类型检查通过: `npm run type-check`
- [ ] 测试覆盖率 > 80%: `npm run test:coverage`
- [ ] 包构建成功: `npm run build:packages`

### ✅ 包配置检查

- [ ] `package.json` 版本号正确
- [ ] 包名称唯一且符合 NPM 规范
- [ ] 所有必要的字段已填写（description, keywords, repository 等）
- [ ] 包的 exports 配置正确
- [ TypeScript 配置正确

### ✅ 文档检查

- [ ] README.md 已更新
- [ ] API 文档完整
- [ ] CHANGELOG.md 已更新
- [ ] 示例代码可以正常运行
- [ ] 使用指南清晰准确

## 📦 发布步骤

### 方法一：自动化发布（推荐）

1. **创建 Changeset**

   ```bash
   npm run changeset
   # 选择变更类型：patch/minor/major
   # 添加变更描述
   ```

2. **提交和推送**

   ```bash
   git add .
   git commit -m "feat: add new feature"
   git push origin main
   ```

3. **等待 GitHub Actions**
   - CI 检查代码质量
   - 自动运行测试
   - 发布到 NPM
   - 创建 GitHub Release

### 方法二：手动发布

1. **运行发布脚本**

   ```bash
   node scripts/release.js
   ```

2. **或手动发布**

   ```bash
   # 构建包
   npm run build:packages

   # 发布 React 包
   cd packages/react
   npm publish --access public

   # 发布 Next.js 包
   cd ../next
   npm publish --access public
   ```

## 🔧 发布后验证

### ✅ 验证步骤

- [ ] 包在 NPM 上可用: `npm view @image2url/react`
- [ ] 版本号正确更新
- [ ] 可以通过 npm 安装: `npm install @image2url/react`
- [ ] 示例项目可以正常运行
- [ ] GitHub Release 已创建
- [ ] 文档网站更新（如果有）

### ✅ 功能测试

```bash
# 创建测试项目
mkdir test-image2url
cd test-image2url
npm init -y

# 测试安装
npm install @image2url/react @image2url/next

# 测试导入
node -e "
const { useImageUpload } = require('@image2url/react');
const { createUploadHandler } = require('@image2url/next');
console.log('✅ 包导入成功');
"
```

## 🚨 常见问题和解决方案

### 发布失败

**问题**: 包名已存在

```bash
npm view @image2url/react  # 检查是否存在
# 如果存在，需要更换包名或联系原作者
```

**问题**: 权限不足

```bash
# 确保有发布权限
npm access ls-collaborators @image2url/react
# 如果没有权限，需要包的所有者添加你为协作者
```

**问题**: 401 Unauthorized

```bash
# 重新登录 NPM
npm login
npm whoami  # 验证登录状态
```

### 测试失败

**问题**: 类型错误

```bash
# 清理并重新安装依赖
npm run clean
rm -rf node_modules package-lock.json
npm install
npm run build:packages
```

**问题**: 测试超时

```bash
# 增加测试超时时间
npm test -- --testTimeout=30000
```

### 构建失败

**问题**: TypeScript 编译错误

```bash
# 检查 TypeScript 配置
npx tsc --noEmit
# 修复类型错误
```

## 📊 发布后监控

### 使用统计

1. **NPM 下载量**

   ```bash
   npm view @image2url/react
   # 查看 weekly downloads
   ```

2. **GitHub Stars 和 Issues**
   - 监控仓库活跃度
   - 及时回应 Issue 和 PR

3. **错误监控**
   - 设置 Sentry 或其他错误监控
   - 跟踪包的使用情况

### 社区反馈

- [ ] 监控 GitHub Issues
- [ ] 查看用户反馈
- [ ] 收集功能请求
- [ ] 及时更新文档

## 🔄 维护计划

### 定期任务

- [ ] 每月检查依赖项更新
- [ ] 季度安全漏洞扫描
- [ ] 年度版本兼容性检查
- [ ] 持续优化文档和示例

### 版本发布

- [ ] Patch 版本：Bug 修复（每周/每两周）
- [ ] Minor 版本：新功能（每月）
- [ ] Major 版本：破坏性变更（根据需要）

---

## 🎉 成功发布！

恭喜！你的 Image2Url SDK 现在已经在 NPM 上可用，其他开发者可以：

```bash
npm install @image2url/react @image2url/next
```

### 下一步

1. **宣传你的包**：
   - 在社交媒体分享
   - 写博客文章
   - 在技术社区介绍

2. **收集反馈**：
   - 创建 GitHub Discussions
   - 设置用户反馈渠道
   - 关注使用情况

3. **持续改进**：
   - 修复发现的问题
   - 添加请求的功能
   - 优化性能和体验

## 📞 联系方式

如有问题，请联系：

- GitHub Issues: https://github.com/your-username/image2url-sdk/issues
- Email: your-email@example.com
- Twitter: @your-twitter

感谢使用 Image2Url SDK！🚀
