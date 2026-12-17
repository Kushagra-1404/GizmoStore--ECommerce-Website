package com.gizmostore.common;

/**
 * Throw this from any service when a record doesn't exist.
 * GlobalExceptionHandler turns it into a 404 response.
 */
public class NotFoundException extends RuntimeException {

    public NotFoundException(String message) {
        super(message);
    }

    public static NotFoundException of(String entity, Object id) {
        return new NotFoundException(entity + " with id " + id + " not found");
    }
}
