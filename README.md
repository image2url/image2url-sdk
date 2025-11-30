# image2url SDK · React / Next.js / Java

面向前端与后端的图片上传套件：预览、压缩、进度、重试、安全代理一条龙。

## 包含的子包

- `@image2url/react`：React Hook，封装预览、校验、压缩、上传重试与进度。
- `@image2url/next`：Next.js App Router Route Handler，统一签名鉴权，避免密钥外泄。
- `image2url-java`：JDK 11+ 轻量客户端，便于 Java 调用直传接口。

## 安装（JS/TS）

```bash
npm i @image2url/react
npm i @image2url/next
```

## React 极速上手

```tsx
"use client";
import { useImageUpload } from "@image2url/react";

export function AvatarUploader() {
  const {
    upload,
    isUploading,
    progress,
    url,
    previewUrl,
    error,
    abort,
    reset,
  } = useImageUpload({ endpoint: "/api/image2url" }); // 默认即此值

  return (
    <div>
      {previewUrl && <img src={previewUrl} alt="preview" />}
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        disabled={isUploading}
        onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
      />
      {isUploading && <div>Uploading... {progress}%</div>}
      {url && <p>Uploaded: {url}</p>}
      {error && <p>{error.message}</p>}
      <button onClick={abort}>Cancel</button>
      <button onClick={reset}>Reset</button>
    </div>
  );
}
```

### React 主要选项

- `limits`: `maxSize`, `allowedTypes`, `maxWidth`, `maxHeight`
- `optimization`: `compress`, `targetSize`, `quality`, `stripExif`, `convertToWebP`
- `retry`: `attempts`（默认 3）、`backoffMs`（默认 500）
- `endpoint`（默认 `/api/image2url`）、`headers`、`uploadFieldName`（默认 `file`）

默认值：开启预览、开启压缩、MIME 白名单 `['image/png','image/jpeg','image/webp']`、无尺寸上限。

## Next.js App Router 集成

```ts
import { createUploadHandler } from "@image2url/next";

export const runtime = "nodejs";

export const POST = createUploadHandler({
  apiKey: process.env.IMAGE2URL_API_KEY, // 可选
  maxUploadSize: "10MB",
  allowedDomains: ["myecommerce.com"],
  allowCors: true,
  auth: async (req) => {
    // 可选：基于 Cookie/Token 拦截
  },
});
```

Route Handler 会将表单字段 `file` 代理到 `IMAGE2URL_UPLOAD_URL`（默认 `https://www.image2url.com/api/upload`），返回 `{ url, upstream }`。

## Java 版客户端（JDK 11+）

路径：`dev/image2url-sdk/java`，基于 `java.net.http.HttpClient`，零第三方依赖。

```java
import com.image2url.Image2UrlClient;
import com.image2url.UploadResult;
import java.nio.file.Path;

public class Demo {
  public static void main(String[] args) throws Exception {
    Image2UrlClient client = Image2UrlClient.builder()
        .apiKey(System.getenv("IMAGE2URL_API_KEY"))       // 可选
        .uploadUrl("https://www.image2url.com/api/upload") // 可选，默认同此值
        .maxBytes(5 * 1024 * 1024)                        // 可选，超出即报错
        .build();

    UploadResult result = client.upload(Path.of("avatar.png"));
    System.out.println("URL: " + result.getUrl());
  }
}
```

行为与限制：

- MIME 白名单默认 `image/png, image/jpeg, image/webp`（可在 builder 覆盖）。
- 可传 `maxBytes` 做客户端大小校验。
- 响应解析：提取 JSON 中的 `url` 或 `data.url` 字段。

## 环境变量

- `IMAGE2URL_UPLOAD_URL`：完整上传地址（高优先级）。
- `IMAGE2URL_BASE_URL` + `IMAGE2URL_UPLOAD_PATH`：拼出上传地址。
- `IMAGE2URL_MAX_BYTES`：后端或代理的大小限制。

## 版本状态

当前为 v0.1 草案，欢迎在 Issue/PR 中反馈 DX、默认值与错误码设计。近期计划：真正的分片/断点续传、更多语言 SDK、完善示例仓库。
