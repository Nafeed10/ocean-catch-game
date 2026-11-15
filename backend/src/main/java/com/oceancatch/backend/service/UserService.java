package com.oceancatch.backend.service;

/**
 *
 * Acknowledgement: Generative AI (LLM) was utilized under university guidelines
 * to assist in drafting and structuring initial boilerplate service methods for
 * authentication and registration. All business logic, architectural placement,
 * and integration have been individually reviewed and tested.
 */

import com.oceancatch.backend.model.User;
import com.oceancatch.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    public User registerUser(User user) {
        if (userRepository.findByUsername(user.getUsername()).isPresent()) {
            throw new RuntimeException("Error: Username is already taken!");
        }
        return userRepository.save(user);
    }

    public User loginUser(String username, String password) {
        Optional<User> userOpt = userRepository.findByUsername(username);

        if (userOpt.isPresent() && userOpt.get().getPassword().equals(password)) {
            return userOpt.get();
        }

        throw new RuntimeException("Error: Invalid username or password!");
    }

    public User updateUserProgress(User updateData) {
        Optional<User> userOpt = userRepository.findByUsername(updateData.getUsername());
        if (userOpt.isPresent()) {
            User user = userOpt.get();

            // Update fields safely
            if (updateData.getCoins() != null) user.setCoins(updateData.getCoins());
            if (updateData.getTotalScore() != null) user.setTotalScore(updateData.getTotalScore());

            if (updateData.getHighScore() != null && updateData.getHighScore() > (user.getHighScore() != null ? user.getHighScore() : 0)) {
                user.setHighScore(updateData.getHighScore());
            }

            if (updateData.getVaultsDecoded() != null) user.setVaultsDecoded(updateData.getVaultsDecoded());
            if (updateData.getItemsSalvaged() != null) user. setItemsSalvaged(updateData.getItemsSalvaged());

            return userRepository.save(user);
        }
        throw new RuntimeException("Error: User not found in database!");
    }

}