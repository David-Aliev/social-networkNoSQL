const cacheRepo = require("./repositories/cacheRepository");

async function test() {
  console.log("🧪 Testing Redis connection...\n");

  try {
    console.log("1. Setting value in cache...");
    await cacheRepo.set(
      "test:key",
      JSON.stringify({ message: "Hello Redis!" }),
      60
    );

    console.log("2. Getting value from cache...");
    const value = await cacheRepo.get("test:key");
    console.log("   Value:", JSON.parse(value));

    console.log("3. Checking TTL...");
    const ttl = await cacheRepo.ttl("test:key");
    console.log(`   TTL: ${ttl} seconds`);

    console.log("4. Deleting key...");
    await cacheRepo.del("test:key");

    console.log("5. Getting deleted key...");
    const deleted = await cacheRepo.get("test:key");
    console.log("   Value:", deleted);

    console.log("\n✅ All Redis tests passed!");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Redis test failed:", error);
    process.exit(1);
  }
}

test();
