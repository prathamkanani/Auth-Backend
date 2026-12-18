import { jwtVerify, SignJWT } from "jose";
import { env } from "../config/env.js";
import { randomUUID } from "node:crypto";

// [#] LEARNING:
// The jose library works with cryptographic key material represented as bytes.
//
// TextEncoder converts our configured string into a byte array.
//
// We're using the Base64 representation of the 32 random bytes as the
// secret value. Its randomness still comes from those original 32 bytes.

// Convert the configured secret into bytes.
const secret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);

export async function createAccessToken(userId: string): Promise<string> {
    const now = Math.floor(Date.now() / 1000);

    // [#] LEARNING:
    // This creates a new JWT builder.
    //
    // The empty object means we are not adding arbitrary custom payload
    // claims. We'll add the claims we need through the following methods.
    const token = await new SignJWT({})
        // This sets the JWT header.
        .setProtectedHeader({
            alg: "HS256",
            typ: "JWT"
        })

        // This sets the sub claim.
        .setSubject(userId)

        // This sets the issuer.
        // Our backend is declaring: I issued this token.
        .setIssuer(env.JWT_ISSUER)

        // This identifies the intended recipient of the token.
        //
        // Why is that useful?
        // Imagine two separate applications:
        // - Authentication API
        // - Payment API
        // A token intended for one application shouldn't automatically be accepted by another.
        // The audience claim helps enforce that distinction, provided the receiving service checks it.
        .setAudience(env.JWT_AUDIENCE)

        // This records when the token was issued.
        .setIssuedAt(now)

        // This determines when the token expires.
        .setExpirationTime(now + env.ACCESS_TOKEN_TTL_SECONDS)

        // This assigns a unique identifier to the token.
        .setJti(randomUUID())

        // This actually signs the JWT using our secret key.
        .sign(secret);

    return token;
}

export async function verifyAccessToken(token: string): Promise<{ userId: string }> {
    const { payload } = await jwtVerify(token, secret, {
        algorithms: ["HS256"],
        issuer: env.JWT_ISSUER,
        audience: env.JWT_AUDIENCE
    });

    // [#] LEARNING:
    // A valid signature alone doesn't guarantee that the token contains the information our application expects.
    // We require a nonempty user ID.
    if (typeof payload.sub !== "string" || payload.sub.length === 0) {
        throw new Error("Invalid token subject");
    }

    return {
        userId: payload.sub
    };
}