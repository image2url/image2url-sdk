package com.image2url;

import java.util.Objects;

public final class UploadResult {
    private final String url;
    private final String rawResponse;

    public UploadResult(String url, String rawResponse) {
        this.url = Objects.requireNonNull(url, "url");
        this.rawResponse = rawResponse;
    }

    public String getUrl() {
        return url;
    }

    public String getRawResponse() {
        return rawResponse;
    }
}
