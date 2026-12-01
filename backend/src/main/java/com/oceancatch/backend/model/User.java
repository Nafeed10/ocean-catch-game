package com.oceancatch.backend.model;

import com.fasterxml.jackson.annotation.JsonProperty;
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

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Column(nullable = false, length = 255)
    private String password;

    @Column(name = "coins")
    private Integer coins = 0;

    @Column(name = "total_score")
    private Integer totalScore = 0;

    @Column(name = "high_score")
    private Integer highScore = 0;

    @Column(name = "vaults_decoded")
    private Integer vaultsDecoded = 0;

    @Column(name = "items_salvaged")
    private Integer itemsSalvaged = 0;
}