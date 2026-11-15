package com.oceancatch.backend.repository;

import com.oceancatch.backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    // High cohesion query method to isolate user lookup for authentication & registration workflows
    Optional<User> findByUsername(String username);

    // Explicit query to sort strictly by high_score descending, putting highest first
    @Query("SELECT u FROM User u ORDER BY u.highScore DESC NULLS LAST")
    List<User> findAllSortedByHighScore();
}