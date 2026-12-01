package com.oceancatch.backend.controller;

import com.oceancatch.backend.model.User;
import com.oceancatch.backend.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api/profile")
@CrossOrigin(originPatterns = {"http://localhost:*", "http://127.0.0.1:*"}, allowCredentials = "true")
public class ProfileController {

    @Autowired
    private UserService userService;

    @GetMapping("/{username}")
    public ResponseEntity<?> getUserProfile(@PathVariable String username) {
        User user = userService.findByUsername(username);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(user);
    }

    @PutMapping("/update-username")
    public ResponseEntity<?> updateUsername(@RequestBody Map<String, String> request) {
        String oldUsername = request.get("oldUsername");
        String newUsername = request.get("newUsername");

        boolean updated = userService.updateUsername(oldUsername, newUsername);
        if (updated) {
            String encodedUsername = URLEncoder.encode(newUsername, StandardCharsets.UTF_8);
            ResponseCookie updatedCookie = ResponseCookie.from("oceanCatchUser", encodedUsername)
                    .path("/")
                    .maxAge(86400)
                    .sameSite("Lax")
                    .httpOnly(false)
                    .build();

            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, updatedCookie.toString())
                    .body(Map.of("message", "Username updated successfully", "username", newUsername));
        }
        return ResponseEntity.badRequest().body(Map.of("message", "Username already taken or invalid"));
    }

    @PutMapping("/update-password")
    public ResponseEntity<?> updatePassword(@RequestBody Map<String, String> request) {
        String username = request.get("username");
        String newPassword = request.get("newPassword");

        if (newPassword == null || newPassword.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Password cannot be empty"));
        }

        boolean updated = userService.updatePassword(username, newPassword);
        if (updated) {
            return ResponseEntity.ok(Map.of("message", "Password updated successfully"));
        }
        return ResponseEntity.badRequest().body(Map.of("message", "Failed to update password"));
    }

    @DeleteMapping("/clear-data/{username}")
    public ResponseEntity<?> clearUserData(@PathVariable String username) {
        boolean reset = userService.clearUserData(username);
        if (reset) {
            return ResponseEntity.ok(Map.of("message", "Game stats reset successfully"));
        }
        return ResponseEntity.badRequest().body(Map.of("message", "User not found"));
    }
}