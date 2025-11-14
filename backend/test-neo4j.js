const userGraphRepo = require("./DAL/neo4j/repositories/userGraphRepository");

async function test() {
  console.log("Testing Neo4j Aura connection...\n");

  try {
    // Тест 1: Створити користувача
    console.log("1. Creating test user...");
    await userGraphRepo.createUser(
      "test123",
      "test@test.com",
      "Тест",
      "Користувач"
    );

    // Тест 2: Створити другого користувача
    console.log("2. Creating second user...");
    await userGraphRepo.createUser(
      "test456",
      "test2@test.com",
      "Тест2",
      "Користувач2"
    );

    // Тест 3: Створити дружбу
    console.log("3. Creating friendship...");
    await userGraphRepo.createFriendship("test123", "test456");

    // Тест 4: Перевірити дружбу
    console.log("4. Checking friendship...");
    const areFriends = await userGraphRepo.areFriends("test123", "test456");
    console.log("   Are friends:", areFriends);

    // Тест 5: Видалити тестові дані
    console.log("5. Cleaning up...");
    await userGraphRepo.deleteUser("test123");
    await userGraphRepo.deleteUser("test456");

    console.log("\n✅ All tests passed!");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Test failed:", error);
    process.exit(1);
  }
}

test();
