package com.gizmostore.user;

import com.gizmostore.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * One table for both ways of logging in:
 *  - email + password  -> password is set (BCrypt hash)
 *  - Google (OAuth2)   -> googleId is set
 *  - both (linked)     -> both are set
 * "users" (plural) because "user" is a reserved word in PostgreSQL.
 */
@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
public class User extends BaseEntity {

    @Column(nullable = false)
    private String name;

    /** Always stored lowercase + trimmed (normalize in the service before saving). */
    @Column(nullable = false, unique = true)
    private String email;

    /** BCrypt hash, never the plain password. Null for Google-only accounts. */
    @Column
    private String password;

    /** Google's "sub" id. Null for email/password-only accounts. */
    @Column(unique = true)
    private String googleId;

    @Column(nullable = false)
    private boolean emailVerified = false;

    @Enumerated(EnumType.STRING) // store "USER"/"ADMIN", not 0/1
    @Column(nullable = false)
    private Role role = Role.USER;
}
