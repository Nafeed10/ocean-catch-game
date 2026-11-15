package com.oceancatch.backend.controller;

import com.oceancatch.backend.model.User;
import com.oceancatch.backend.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/profile")
@CrossOrigin(origins = "*")
public class ProfileController {

    @Autowired
    private UserService userService;

    // Fetch user profile stats and details
    @GetMapping("/{username}")
    public ResponseEntity<?> getUserProfile(@PathVariable String username) {
        User user = userService.findByUsername(username);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(user);
    }

    // Update Username
    @PutMapping("/update-username")
    public ResponseEntity<?> updateUsername(@RequestBody Map<String, String> request) {
        String oldUsername = request.get("oldUsername");
        String newUsername = request.get("newUsername");

        boolean updated = userService.updateUsername(oldUsername, newUsername);
        if (updated) {
            return ResponseEntity.ok(Map.of("message", "Username updated successfully", "username", newUsername));
        }
        return ResponseEntity.badRequest().body(Map.of("message", "Username already taken or invalid"));
    }

    // Update Password
    @PutMapping("/update-password")
    public ResponseEntity<?> updatePassword(@RequestBody Map<String, String> request) {
        String username = request.get("username");
        String newPassword = request.get("newPassword");

        boolean updated = userService.updatePassword(username, newPassword);
        if (updated) {
            return ResponseEntity.ok(Map.of("message", "Password updated successfully"));
        }
        return ResponseEntity.badRequest().body(Map.of("message", "Failed to update password"));
    }

    // Clear / Reset Game Stats only
    @DeleteMapping("/clear-data/{username}")
    public ResponseEntity<?> clearUserData(@PathVariable String username) {
        boolean reset = userService.clearUserData(username);
        if (reset) {
            return ResponseEntity.ok(Map.of("message", "Game stats reset successfully"));
        }
        return ResponseEntity.badRequest().body(Map.of("message", "User not found"));
    }
}