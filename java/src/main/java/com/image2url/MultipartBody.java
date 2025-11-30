package com.image2url;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

final class MultipartBody {
    private static final String CRLF = "\r\n";
    private final String boundary = "----image2url-" + UUID.randomUUID();
    private final ByteArrayOutputStream buffer = new ByteArrayOutputStream();
    private boolean closed = false;

    public String getBoundary() {
        return boundary;
    }

    public void addFile(String fieldName, String filename, String contentType, byte[] data) throws IOException {
        if (closed) {
            throw new IllegalStateException("Multipart body already built");
        }
        buffer.write(("--" + boundary + CRLF).getBytes(StandardCharsets.UTF_8));
        buffer.write(
                ("Content-Disposition: form-data; name=\"" + fieldName + "\"; filename=\"" + filename + "\"" + CRLF)
                        .getBytes(StandardCharsets.UTF_8));
        buffer.write(("Content-Type: " + contentType + CRLF).getBytes(StandardCharsets.UTF_8));
        buffer.write(CRLF.getBytes(StandardCharsets.UTF_8));
        buffer.write(data);
        buffer.write(CRLF.getBytes(StandardCharsets.UTF_8));
    }

    public byte[] build() throws IOException {
        if (!closed) {
            buffer.write(("--" + boundary + "--" + CRLF).getBytes(StandardCharsets.UTF_8));
            closed = true;
        }
        return buffer.toByteArray();
    }
}
