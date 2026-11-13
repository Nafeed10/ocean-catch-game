package com.oceancatch.backend.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String username;

    @Column(nullable = false)
    private String password;

    @Column(name = "coins")
    private int coins = 0;

    @Column(name = "total_score")
    private int totalScore = 0;

    @Column(name = "high_score")
    private int highScore = 0;

    @Column(name = "vaults_decoded")
    private int vaultsDecoded = 0;

    @Column(name = "items_salvaged")
    private int itemsSalvaged = 0;
}