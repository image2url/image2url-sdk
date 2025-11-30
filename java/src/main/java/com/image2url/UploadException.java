package com.image2url;

public class UploadException extends Exception {
    public enum Code {
        TYPE_NOT_ALLOWED,
        SIZE_EXCEEDED,
        VALIDATION_FAILED,
        NETWORK_ERROR,
        SERVER_ERROR,
        PARSE_ERROR
    }

    private final Code code;

    public UploadException(String message, Code code) {
        super(message);
        this.code = code;
    }

    public UploadException(String message, Code code, Throwable cause) {
        super(message, cause);
        this.code = code;
    }

    public Code getCode() {
        return code;
    }
}
