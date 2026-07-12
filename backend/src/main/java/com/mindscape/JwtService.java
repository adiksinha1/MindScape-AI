package com.mindscape;

import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTVerificationException;
import com.auth0.jwt.interfaces.DecodedJWT;
import com.auth0.jwt.interfaces.JWTVerifier;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

public final class JwtService {
    private static final String SECRET = Config.env("JWT_SECRET", "mindscape-local-secret-change-me");
    private static final Algorithm ALGORITHM = Algorithm.HMAC256(SECRET);
    private static final JWTVerifier VERIFIER = JWT.require(ALGORITHM).withIssuer("mindscape-ai").build();

    private JwtService() {
    }

    public static String createToken(String userId, String email) {
        Instant now = Instant.now();
        return JWT.create()
            .withIssuer("mindscape-ai")
            .withSubject(userId)
            .withClaim("email", email)
            .withIssuedAt(now)
            .withExpiresAt(now.plus(7, ChronoUnit.DAYS))
            .sign(ALGORITHM);
    }

    public static DecodedJWT verify(String token) {
        try {
            return VERIFIER.verify(token);
        } catch (JWTVerificationException ex) {
            return null;
        }
    }
}

