package com.resolvenow.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.resolvenow.entity.User;
import com.resolvenow.exception.ApiException;
import com.resolvenow.repository.UserRepository;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminRegistrationSecret;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${admin.registration.secret}") String adminRegistrationSecret) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminRegistrationSecret = adminRegistrationSecret;
    }

    // Register a new employee
    public User registerUser(User user) {

        if (userRepository.existsByEmail(user.getEmail())) {
            throw ApiException.conflict("Email is already registered");
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));
        user.setRole(ComplaintRules.ROLE_EMPLOYEE);

        return userRepository.save(user);
    }

    // Register a new admin after verifying the secret key
    public User registerAdmin(User user, String secretKey) {

        boolean validKey = MessageDigest.isEqual(
                adminRegistrationSecret.getBytes(StandardCharsets.UTF_8),
                secretKey.getBytes(StandardCharsets.UTF_8)
        );

        if (!validKey) {
            throw ApiException.forbidden("Invalid admin secret key");
        }

        if (userRepository.existsByEmail(user.getEmail())) {
            throw ApiException.conflict("Email is already registered");
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));
        user.setRole(ComplaintRules.ROLE_ADMIN);

        return userRepository.save(user);
    }

    // Authenticate an existing user
    public User authenticateUser(String email, String password) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        ApiException.unauthorized("Invalid email or password"));

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw ApiException.unauthorized("Invalid email or password");
        }

        return user;
    }
}
