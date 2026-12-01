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
@RequestMapping("/api/auth")
@CrossOrigin(originPatterns = {"http://localhost:*", "http://127.0.0.1:*"}, allowCredentials = "true")
public class AuthController {

    @Autowired
    private UserService userService;

    private ResponseCookie buildSessionCookie(String username, long maxAgeSeconds) {
        String encodedValue = (username == null || username.isEmpty())
                ? ""
                : URLEncoder.encode(username, StandardCharsets.UTF_8);

        return ResponseCookie.from("oceanCatchUser", encodedValue)
                .path("/")
                .maxAge(maxAgeSeconds)
                .sameSite("Lax")
                .httpOnly(false) // Readable by both HTTP requests and frontend cookieHelper.js
                .build();
    }

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@RequestBody User user) {
        try {
            User registeredUser = userService.registerUser(user);
            ResponseCookie cookie = buildSessionCookie(registeredUser.getUsername(), 86400);
            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, cookie.toString())
                    .body(registeredUser);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> loginUser(@RequestBody User loginRequest) {
        try {
            User authenticatedUser = userService.loginUser(loginRequest.getUsername(), loginRequest.getPassword());
            ResponseCookie cookie = buildSessionCookie(authenticatedUser.getUsername(), 86400);
            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, cookie.toString())
                    .body(authenticatedUser);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logoutUser() {
        ResponseCookie clearCookie = buildSessionCookie("", 0);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, clearCookie.toString())
                .body(Map.of("message", "Logged out successfully"));
    }
}