package com.oceancatch.backend.service;

import com.oceancatch.backend.model.User;

public interface UserService {
    User registerUser(User user);
    User loginUser(String username, String password);
    User updateUserProgress(User updateData);
    boolean updateUsername(String oldUsername, String newUsername);
    boolean updatePassword(String username, String newPassword);
    User findByUsername(String username);
    boolean clearUserData(String username);
}