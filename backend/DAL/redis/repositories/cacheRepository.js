const redisClient = require("../connection");

class CacheRepository {
  async set(key, value, ttl = 300) {
    try {
      await redisClient.setEx(key, ttl, value);
      console.log(`💾 Cache SET: ${key} (TTL: ${ttl}s)`);
      return true;
    } catch (error) {
      console.error(`❌ Cache SET error for ${key}:`, error.message);
      return false;
    }
  }

  async get(key) {
    try {
      const value = await redisClient.get(key);
      if (value) {
        console.log(`🎯 Cache HIT: ${key}`);
      } else {
        console.log(`💨 Cache MISS: ${key}`);
      }
      return value;
    } catch (error) {
      console.error(`❌ Cache GET error for ${key}:`, error.message);
      return null;
    }
  }

  async del(key) {
    try {
      const result = await redisClient.del(key);
      console.log(`🗑️  Cache DEL: ${key} (deleted: ${result})`);
      return result;
    } catch (error) {
      console.error(`❌ Cache DEL error for ${key}:`, error.message);
      return 0;
    }
  }

  async delPattern(pattern) {
    try {
      const keys = await redisClient.keys(pattern);
      if (keys.length === 0) {
        console.log(`🗑️  No keys found for pattern: ${pattern}`);
        return 0;
      }

      const result = await redisClient.del(keys);
      console.log(
        `🗑️  Cache DEL pattern: ${pattern} (deleted: ${result} keys)`
      );
      return result;
    } catch (error) {
      console.error(
        `❌ Cache DEL pattern error for ${pattern}:`,
        error.message
      );
      return 0;
    }
  }

  async exists(key) {
    try {
      const result = await redisClient.exists(key);
      return result === 1;
    } catch (error) {
      console.error(`❌ Cache EXISTS error for ${key}:`, error.message);
      return false;
    }
  }

  async ttl(key) {
    try {
      const ttl = await redisClient.ttl(key);
      return ttl;
    } catch (error) {
      console.error(`❌ Cache TTL error for ${key}:`, error.message);
      return -2;
    }
  }

  async flushAll() {
    try {
      await redisClient.flushAll();
      console.log("🧹 Cache cleared (FLUSHALL)");
      return true;
    } catch (error) {
      console.error("❌ Cache FLUSHALL error:", error.message);
      return false;
    }
  }

  async getStats() {
    try {
      const info = await redisClient.info("stats");
      const dbSize = await redisClient.dbSize();
      const memory = await redisClient.info("memory");

      return {
        dbSize,
        stats: info,
        memory,
      };
    } catch (error) {
      console.error("❌ Cache STATS error:", error.message);
      return null;
    }
  }

  async incr(key, increment = 1) {
    try {
      const result = await redisClient.incrBy(key, increment);
      return result;
    } catch (error) {
      console.error(`❌ Cache INCR error for ${key}:`, error.message);
      return null;
    }
  }
}

module.exports = new CacheRepository();
