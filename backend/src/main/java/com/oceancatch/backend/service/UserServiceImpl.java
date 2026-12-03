// Initial code generated with AI assistance; debugged, refined, and integrated into the app by me.

package com.oceancatch.backend.service;

import com.oceancatch.backend.model.User;
import com.oceancatch.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class UserServiceImpl implements UserService {

    @Autowired
    private UserRepository userRepository;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    private boolean isBcryptHash(String value) {
        return value != null && value.matches("^\\$2[aby]\\$\\d{2}\\$.{53}$");
    }

    private boolean matchesStoredPassword(String rawPassword, String storedPassword) {
        if (rawPassword == null || storedPassword == null) {
            return false;
        }
        if (isBcryptHash(storedPassword)) {
            return passwordEncoder.matches(rawPassword, storedPassword);
        }
        return storedPassword.equals(rawPassword);
    }

    @Override
    public User registerUser(User user) {
        if (user == null || user.getUsername() == null || user.getUsername().isBlank()) {
            throw new RuntimeException("Error: Username is required!");
        }
        if (user.getPassword() == null || user.getPassword().isBlank()) {
            throw new RuntimeException("Error: Password is required!");
        }
        if (userRepository.findByUsername(user.getUsername()).isPresent()) {
            throw new RuntimeException("Error: Username is already taken!");
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return userRepository.save(user);
    }

    @Override
    public User loginUser(String username, String password) {
        if (username == null || password == null) {
            throw new RuntimeException("Error: Invalid username or password!");
        }

        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            String storedPassword = user.getPassword();

            if (isBcryptHash(storedPassword)) {
                if (passwordEncoder.matches(password, storedPassword)) {
                    return user;
                }
            } else if (storedPassword != null && storedPassword.equals(password)) {
                user.setPassword(passwordEncoder.encode(password));
                return userRepository.save(user);
            }
        }

        throw new RuntimeException("Error: Invalid username or password!");
    }

    @Override
    public User updateUserProgress(User updateData) {
        Optional<User> userOpt = userRepository.findByUsername(updateData.getUsername());
        if (userOpt.isPresent()) {
            User user = userOpt.get();

            if (updateData.getCoins() != null) user.setCoins(updateData.getCoins());
            if (updateData.getTotalScore() != null) user.setTotalScore(updateData.getTotalScore());

            if (updateData.getHighScore() != null && updateData.getHighScore() > (user.getHighScore() != null ? user.getHighScore() : 0)) {
                user.setHighScore(updateData.getHighScore());
            }

            if (updateData.getVaultsDecoded() != null) user.setVaultsDecoded(updateData.getVaultsDecoded());
            if (updateData.getItemsSalvaged() != null) user.setItemsSalvaged(updateData.getItemsSalvaged());

            return userRepository.save(user);
        }
        throw new RuntimeException("Error: User not found in database!");
    }

    @Override
    public boolean updateUsername(String oldUsername, String newUsername) {
        if (oldUsername == null || newUsername == null || newUsername.isBlank()) {
            return false;
        }
        Optional<User> optionalUser = userRepository.findByUsername(oldUsername);
        if (optionalUser.isPresent() && userRepository.findByUsername(newUsername).isEmpty()) {
            User user = optionalUser.get();
            user.setUsername(newUsername);
            userRepository.save(user);
            return true;
        }
        return false;
    }

    @Override
    public boolean updatePassword(String username, String newPassword) {
        if (username == null || newPassword == null || newPassword.isBlank()) {
            return false;
        }
        Optional<User> optionalUser = userRepository.findByUsername(username);
        if (optionalUser.isPresent()) {
            User user = optionalUser.get();
            if (matchesStoredPassword(newPassword, user.getPassword())) {
                throw new IllegalArgumentException("Please type a new password");
            }
            user.setPassword(passwordEncoder.encode(newPassword));
            userRepository.save(user);
            return true;
        }
        return false;
    }

    @Override
    public User findByUsername(String username) {
        return userRepository.findByUsername(username).orElse(null);
    }

    @Override
    public boolean clearUserData(String username) {
        Optional<User> optionalUser = userRepository.findByUsername(username);
        if (optionalUser.isPresent()) {
            User user = optionalUser.get();
            user.setTotalScore(0);
            user.setHighScore(0);
            user.setCoins(0);
            user.setVaultsDecoded(0);
            user.setItemsSalvaged(0);
            userRepository.save(user);
            return true;
        }
        return false;
    }
}