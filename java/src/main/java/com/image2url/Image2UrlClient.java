package com.image2url;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class Image2UrlClient {
    private static final Set<String> DEFAULT_ALLOWED_MIME = Set.of("image/png", "image/jpeg", "image/webp");
    private static final Duration DEFAULT_TIMEOUT = Duration.ofSeconds(20);
    private static final Pattern URL_PATTERN = Pattern.compile("\"url\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern DATA_URL_PATTERN = Pattern.compile("\"data\"\\s*:\\s*\\{[^}]*\"url\"\\s*:\\s*\"([^\"]+)\"");

    private final URI uploadUri;
    private final String apiKey;
    private final Duration timeout;
    private final Long maxBytes;
    private final Set<String> allowedMimeTypes;
    private final Map<String, String> extraHeaders;
    private final HttpClient client;

    private Image2UrlClient(
            URI uploadUri,
            String apiKey,
            Duration timeout,
            Long maxBytes,
            Set<String> allowedMimeTypes,
            Map<String, String> extraHeaders) {
        this.uploadUri = uploadUri;
        this.apiKey = apiKey;
        this.timeout = timeout;
        this.maxBytes = maxBytes;
        this.allowedMimeTypes = allowedMimeTypes;
        this.extraHeaders = extraHeaders;
        this.client = HttpClient.newBuilder().build();
    }

    public UploadResult upload(Path filePath) throws IOException, InterruptedException, UploadException {
        Objects.requireNonNull(filePath, "filePath");
        if (!Files.exists(filePath)) {
            throw new UploadException("File does not exist: " + filePath, UploadException.Code.VALIDATION_FAILED);
        }

        long size = Files.size(filePath);
        if (maxBytes != null && size > maxBytes) {
            throw new UploadException("File exceeds max bytes (" + size + ")", UploadException.Code.SIZE_EXCEEDED);
        }

        String contentType = Files.probeContentType(filePath);
        if (contentType == null || contentType.isBlank()) {
            contentType = "application/octet-stream";
        }
        if (!allowedMimeTypes.isEmpty() && !allowedMimeTypes.contains(contentType)) {
            throw new UploadException("Unsupported MIME type: " + contentType, UploadException.Code.TYPE_NOT_ALLOWED);
        }

        byte[] data = Files.readAllBytes(filePath);

        MultipartBody body = new MultipartBody();
        body.addFile("file", filePath.getFileName().toString(), contentType, data);
        byte[] payload = body.build();

        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(uploadUri)
                .timeout(timeout)
                .header("Content-Type", "multipart/form-data; boundary=" + body.getBoundary())
                .POST(HttpRequest.BodyPublishers.ofByteArray(payload));

        if (apiKey != null && !apiKey.isBlank()) {
            builder.header("x-api-key", apiKey);
        }
        for (Map.Entry<String, String> entry : extraHeaders.entrySet()) {
            builder.header(entry.getKey(), entry.getValue());
        }

        HttpResponse<String> response;
        try {
            response = client.send(builder.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (IOException e) {
            throw new UploadException("Network error: " + e.getMessage(), UploadException.Code.NETWORK_ERROR, e);
        }

        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new UploadException(
                    "Upstream error: " + response.statusCode(), UploadException.Code.SERVER_ERROR);
        }

        String bodyText = response.body();
        String url = extractUrl(bodyText);
        if (url == null) {
            throw new UploadException("Missing url in response", UploadException.Code.PARSE_ERROR);
        }

        return new UploadResult(url, bodyText);
    }

    private String extractUrl(String json) {
        Matcher m = URL_PATTERN.matcher(json);
        if (m.find()) return m.group(1);
        Matcher dm = DATA_URL_PATTERN.matcher(json);
        if (dm.find()) return dm.group(1);
        return null;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static final class Builder {
        private URI uploadUri = URI.create(defaultUploadUrl());
        private String apiKey;
        private Duration timeout = DEFAULT_TIMEOUT;
        private Long maxBytes;
        private final Set<String> allowedMimeTypes = new HashSet<>(DEFAULT_ALLOWED_MIME);
        private final Map<String, String> extraHeaders = new HashMap<>();

        public Builder uploadUrl(String url) {
            this.uploadUri = URI.create(Objects.requireNonNull(url, "url"));
            return this;
        }

        public Builder apiKey(String apiKey) {
            this.apiKey = apiKey;
            return this;
        }

        public Builder timeout(Duration timeout) {
            this.timeout = timeout;
            return this;
        }

        public Builder maxBytes(long maxBytes) {
            this.maxBytes = maxBytes;
            return this;
        }

        public Builder allowMimeTypes(Set<String> mimeTypes) {
            this.allowedMimeTypes.clear();
            this.allowedMimeTypes.addAll(mimeTypes);
            return this;
        }

        public Builder addHeader(String key, String value) {
            this.extraHeaders.put(key, value);
            return this;
        }

        public Image2UrlClient build() {
            return new Image2UrlClient(
                    uploadUri,
                    apiKey,
                    timeout,
                    maxBytes,
                    Collections.unmodifiableSet(new HashSet<>(allowedMimeTypes)),
                    Collections.unmodifiableMap(new HashMap<>(extraHeaders)));
        }
    }

    private static String defaultUploadUrl() {
        String base = System.getenv().getOrDefault("IMAGE2URL_BASE_URL", "https://www.image2url.com");
        String path = System.getenv().getOrDefault("IMAGE2URL_UPLOAD_PATH", "/api/upload");
        String uploadUrl = System.getenv().getOrDefault("IMAGE2URL_UPLOAD_URL", "");
        if (!uploadUrl.isBlank()) return uploadUrl;
        String sanitizedBase = base.endsWith("/") ? base.substring(0, base.length() - 1) : base;
        return sanitizedBase + path;
    }
}
