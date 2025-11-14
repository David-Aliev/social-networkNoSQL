const mongoose = require("mongoose");
const userGraphRepo = require("./DAL/neo4j/repositories/userGraphRepository");

const MONGODB_URI =
  "mongodb+srv://davidaliev664_db_user:R9so1TgA2NgeS6LC@unisocialnetwork.uhbajsl.mongodb.net/?retryWrites=true&w=majority&appName=UniSocialNetwork";

// User Schema
const userSchema = new mongoose.Schema({
  email: String,
  password: String,
  firstName: String,
  lastName: String,
  interests: [String],
  friends: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model("User", userSchema);

async function migrate() {
  console.log("🚀 Starting migration from MongoDB to Neo4j...\n");

  try {
    // Підключення до MongoDB
    console.log("📦 Connecting to MongoDB...");
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("✅ Connected to MongoDB\n");

    // Очистити Neo4j перед міграцією (опціонально)
    console.log("🧹 Clearing existing Neo4j data...");
    await userGraphRepo.clearAll();
    console.log("✅ Neo4j cleared\n");

    // Крок 1: Отримати всіх користувачів з MongoDB
    console.log("📥 Fetching users from MongoDB...");
    const users = await User.find({});
    console.log(`✅ Found ${users.length} users\n`);

    if (users.length === 0) {
      console.log('⚠️  No users found in MongoDB. Run "npm run seed" first.');
      process.exit(0);
    }

    // Крок 2: Створити вузли користувачів в Neo4j
    console.log("👤 Creating user nodes in Neo4j...");
    for (const user of users) {
      try {
        await userGraphRepo.createUser(
          user._id.toString(),
          user.email,
          user.firstName,
          user.lastName
        );
        console.log(`   ✓ ${user.firstName} ${user.lastName}`);
      } catch (error) {
        console.error(
          `   ✗ Error creating ${user.firstName}: ${error.message}`
        );
      }
    }
    console.log(`✅ Created ${users.length} user nodes\n`);

    // Крок 3: Створити зв'язки дружби в Neo4j
    console.log("🤝 Creating friendship relationships in Neo4j...");
    let friendshipCount = 0;
    const processedPairs = new Set(); // Щоб не дублювати зв'язки

    for (const user of users) {
      if (user.friends && user.friends.length > 0) {
        for (const friendId of user.friends) {
          const userId1 = user._id.toString();
          const userId2 = friendId.toString();

          // Створюємо унікальний ключ для пари (щоб не створювати двічі)
          const pairKey = [userId1, userId2].sort().join("-");

          if (!processedPairs.has(pairKey)) {
            processedPairs.add(pairKey);

            try {
              await userGraphRepo.createFriendship(userId1, userId2);
              friendshipCount++;
              console.log(
                `   ✓ ${user.firstName} <-> ${friendId
                  .toString()
                  .substring(0, 8)}...`
              );
            } catch (error) {
              console.error(`   ✗ Error creating friendship: ${error.message}`);
            }
          }
        }
      }
    }
    console.log(`✅ Created ${friendshipCount} friendships\n`);

    // Статистика
    console.log("📊 Migration Summary:");
    console.log(`   Users migrated: ${users.length}`);
    console.log(`   Friendships created: ${friendshipCount}`);
    console.log("\n✅ Migration completed successfully!\n");

    // Тестовий запит для перевірки
    console.log("🔍 Testing Neo4j data...");
    const firstUser = users[0];
    const friends = await userGraphRepo.getFriends(firstUser._id.toString());
    console.log(
      `   ${firstUser.firstName} has ${friends.length} friends in Neo4j graph`
    );

    if (users.length > 1) {
      const distance = await userGraphRepo.getShortestPath(
        users[0]._id.toString(),
        users[1]._id.toString()
      );
      console.log(
        `   Distance between ${users[0].firstName} and ${users[1].firstName}: ${
          distance || "no connection"
        }`
      );
    }

    console.log(
      "\n🎉 All done! You can now use Neo4j Browser to visualize your social graph."
    );
    console.log("   Run this query in Neo4j Browser to see the graph:");
    console.log(
      "   MATCH (n:User)-[r:FRIENDS_WITH]->(m:User) RETURN n, r, m LIMIT 50\n"
    );
  } catch (error) {
    console.error("\n❌ Migration failed:", error);
  } finally {
    await mongoose.connection.close();
    console.log("👋 MongoDB connection closed");
    process.exit(0);
  }
}

// Запуск міграції
migrate();
