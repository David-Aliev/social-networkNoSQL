const redis = require("redis");

const REDIS_URL =
  "redis://default:GRDO3cSZ9rQW4X9rSgRcac3DiTxwuiHU@redis-16867.c15.us-east-1-2.ec2.cloud.redislabs.com:16867";

const client = redis.createClient({
  url: REDIS_URL,
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        console.error("❌ Too many Redis reconnection attempts");
        return new Error("Redis connection failed");
      }
      // Reconnect after 500ms
      return 500;
    },
  },
});

// Event handlers
client.on("error", (err) => {
  console.error("❌ Redis Error:", err.message);
});

client.on("connect", () => {
  console.log("🔄 Connecting to Redis...");
});

client.on("ready", () => {
  console.log("✅ Connected to Redis Cloud!");
});

client.on("reconnecting", () => {
  console.log("🔄 Reconnecting to Redis...");
});

client.on("end", () => {
  console.log("👋 Redis connection closed");
});

// Connect to Redis
(async () => {
  try {
    await client.connect();
  } catch (error) {
    console.error("❌ Failed to connect to Redis:", error.message);
  }
})();

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n⏹️  Closing Redis connection...");
  await client.quit();
  process.exit(0);
});

module.exports = client;
