package tn.esprit.msindemnisation.exception;

import tn.esprit.msindemnisation.controller.CompensationController;
import feign.FeignException;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import static org.springframework.http.HttpStatus.*;

@RestControllerAdvice(assignableTypes = CompensationController.class)
public class CompensationExceptionHandler {
    @ExceptionHandler(EntityNotFoundException.class)
    @ResponseStatus(NOT_FOUND)
    void missing() {}

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(BAD_REQUEST)
    void invalidRequest() {}

    @ExceptionHandler({CompensationConflict.class, DataIntegrityViolationException.class,
            OptimisticLockingFailureException.class})
    @ResponseStatus(CONFLICT)
    void conflict() {}

    @ExceptionHandler(FeignException.class)
    void upstream(FeignException error) {
        throw new ResponseStatusException(switch (error.status()) {
            case 401 -> UNAUTHORIZED;
            case 403 -> FORBIDDEN;
            case 404 -> NOT_FOUND;
            default -> SERVICE_UNAVAILABLE;
        }, "Upstream request failed");
    }
}
