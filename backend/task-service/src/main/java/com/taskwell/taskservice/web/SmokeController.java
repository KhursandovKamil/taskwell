package com.taskwell.taskservice.web;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Smoke endpoint used to prove end-to-end audit logging.
 * Contains zero logging code - the aspect is fully transparent.
 */
@RestController
@RequestMapping("/tasks")
public class SmokeController {

    @GetMapping("/smoke")
    public ResponseEntity<String> smoke() {
        return ResponseEntity.ok("smoke");
    }

    @GetMapping("/ping")
    public ResponseEntity<String> ping() {
        return ResponseEntity.ok("ping");
    }
}
