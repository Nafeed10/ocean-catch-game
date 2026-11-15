package com.oceancatch.backend.service;

import com.oceancatch.backend.model.User;
import com.oceancatch.backend.repository.UserRepository;
import com.oceancatch.backend.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class UserServiceImpl implements UserService {

    @Autowired
    private UserRepository userRepository;

    @Override
    public User registerUser(User user) {
        if (userRepository.findByUsername(user.getUsername()).isPresent()) {
            throw new RuntimeException("Error: Username is already taken!");
        }
        return userRepository.save(user);
    }

    @Override
    public User loginUser(String username, String password) {
        Optional<User> userOpt = userRepository.findByUsername(username);

        if (userOpt.isPresent() && userOpt.get().getPassword().equals(password)) {
            return userOpt.get();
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
        Optional<User> optionalUser = userRepository.findByUsername(username);
        if (optionalUser.isPresent()) {
            User user = optionalUser.get();
            user.setPassword(newPassword);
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