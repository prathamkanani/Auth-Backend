import {
  hashPassword,
  verifyPassword
} from "./utils/password.js";

async function testPasswordHashing() {
  const password = "StrongPassword123!";

  // Generate two hashes for the same password.
  const hash1 = await hashPassword(password);
  const hash2 = await hashPassword(password);

  console.log("Hash 1:", hash1);
  console.log("Hash 2:", hash2);

  console.log(
    "Are hashes identical?",
    hash1 === hash2
  );

  // Verify the correct password.
  const correctPassword1 = await verifyPassword(
    password,
    hash1
  );

  const correctPassword2 = await verifyPassword(
    password,
    hash2
  );

  console.log(
    "Correct password1:",
    correctPassword1
  );

  console.log(
    "Correct password2:",
    correctPassword2
  );

  // Verify an incorrect password.
  const incorrectPassword = await verifyPassword(
    "WrongPassword123!",
    hash1
  );

  console.log(
    "Incorrect password:",
    incorrectPassword
  );
}

void testPasswordHashing();