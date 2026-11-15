package com.oceancatch.backend.controller;

import com.oceancatch.backend.model.User;
import com.oceancatch.backend.repository.UserRepository;
import com.oceancatch.backend.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/game")
@CrossOrigin(origins = "*")
public class LeaderboardController {

    @Autowired
    private UserService userService;

    @Autowired
    private UserRepository userRepository;

    /**
     * Endpoint to update player scores and stats: PUT /api/game/update-score
     */
    @PutMapping("/update-score")
    public ResponseEntity<?> updateScore(@RequestBody User updateData) {
        try {
            User updatedUser = userService.updateUserProgress(updateData);
            return ResponseEntity.ok(updatedUser);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * Endpoint to fetch the global high score leaderboard: GET /api/game/leaderboard
     */
    @GetMapping("/leaderboard")
    public ResponseEntity<List<User>> getLeaderboard() {
        List<User> topPlayers = userRepository.findAllSortedByHighScore();
        return ResponseEntity.ok(topPlayers);
    }
}