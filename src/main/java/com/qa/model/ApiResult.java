package com.qa.model;

/**
 * 统一 API 响应封装
 */
public class ApiResult<T> {

    private boolean success;
    private String message;
    private T data;
    private boolean degraded;

    public ApiResult() {
    }

    public static <T> ApiResult<T> ok(T data) {
        ApiResult<T> r = new ApiResult<>();
        r.setSuccess(true);
        r.setMessage("OK");
        r.setData(data);
        return r;
    }

    public static <T> ApiResult<T> ok(String message, T data) {
        ApiResult<T> r = new ApiResult<>();
        r.setSuccess(true);
        r.setMessage(message);
        r.setData(data);
        return r;
    }

    public static <T> ApiResult<T> fail(String message) {
        ApiResult<T> r = new ApiResult<>();
        r.setSuccess(false);
        r.setMessage(message);
        return r;
    }

    public static <T> ApiResult<T> degraded(String message, T data) {
        ApiResult<T> r = new ApiResult<>();
        r.setSuccess(false);
        r.setMessage(message);
        r.setData(data);
        r.setDegraded(true);
        return r;
    }

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public T getData() {
        return data;
    }

    public void setData(T data) {
        this.data = data;
    }

    public boolean isDegraded() {
        return degraded;
    }

    public void setDegraded(boolean degraded) {
        this.degraded = degraded;
    }
}
