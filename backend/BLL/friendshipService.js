const userGraphRepo = require("../DAL/neo4j/repositories/userGraphRepository");
const cacheRepo = require("../DAL/redis/repositories/cacheRepository");

class FriendshipService {
  constructor(UserModel) {
    this.User = UserModel;
  }

  // Додати друга (MongoDB + Neo4j + інвалідація кешу)
  async addFriend(currentUserId, targetUserId) {
    try {
      // Перевірити чи користувачі існують
      const currentUser = await this.User.findById(currentUserId);
      const targetUser = await this.User.findById(targetUserId);

      if (!currentUser || !targetUser) {
        throw new Error("User not found");
      }

      // Перевірити чи вже друзі
      if (currentUser.friends.includes(targetUserId)) {
        return { message: "Already friends", alreadyFriends: true };
      }

      // 1. Додати в MongoDB (двосторонній зв'язок)
      currentUser.friends.push(targetUserId);
      targetUser.friends.push(currentUserId);

      await currentUser.save();
      await targetUser.save();

      // 2. Створити зв'язок в Neo4j
      await userGraphRepo.createFriendship(currentUserId, targetUserId);

      // 3. Інвалідувати кеш друзів обох користувачів
      await this.invalidateFriendCaches(currentUserId, targetUserId);

      console.log(
        `✅ Friendship created: ${currentUserId} <-> ${targetUserId}`
      );
      return { message: "Friend added", success: true };
    } catch (error) {
      console.error("Error adding friend:", error);
      throw error;
    }
  }

  // Видалити друга (MongoDB + Neo4j + інвалідація кешу)
  async removeFriend(currentUserId, targetUserId) {
    try {
      // 1. Видалити з MongoDB
      const currentUser = await this.User.findById(currentUserId);
      const targetUser = await this.User.findById(targetUserId);

      if (!currentUser || !targetUser) {
        throw new Error("User not found");
      }

      currentUser.friends = currentUser.friends.filter(
        (id) => id.toString() !== targetUserId
      );
      targetUser.friends = targetUser.friends.filter(
        (id) => id.toString() !== currentUserId
      );

      await currentUser.save();
      await targetUser.save();

      // 2. Видалити зв'язок з Neo4j
      await userGraphRepo.deleteFriendship(currentUserId, targetUserId);

      // 3. Інвалідувати кеш
      await this.invalidateFriendCaches(currentUserId, targetUserId);

      console.log(
        `✅ Friendship removed: ${currentUserId} <-> ${targetUserId}`
      );
      return { message: "Friend removed", success: true };
    } catch (error) {
      console.error("Error removing friend:", error);
      throw error;
    }
  }

  // Перевірити чи друзі (Neo4j)
  async checkFriendship(userId1, userId2) {
    try {
      const areFriends = await userGraphRepo.areFriends(userId1, userId2);
      return { areFriends };
    } catch (error) {
      console.error("Error checking friendship:", error);
      return { areFriends: false };
    }
  }

  // Отримати відстань між користувачами (Neo4j)
  async getDistance(userId1, userId2) {
    try {
      // Якщо це той самий користувач
      if (userId1 === userId2) {
        return { distance: 0 };
      }

      const distance = await userGraphRepo.getShortestPath(userId1, userId2);
      return { distance };
    } catch (error) {
      console.error("Error getting distance:", error);
      return { distance: null };
    }
  }

  // Отримати спільних друзів (Neo4j)
  async getMutualFriends(userId1, userId2) {
    try {
      const mutualFriends = await userGraphRepo.getMutualFriends(
        userId1,
        userId2
      );
      return mutualFriends;
    } catch (error) {
      console.error("Error getting mutual friends:", error);
      return [];
    }
  }

  // Отримати друзів користувача з Neo4j
  async getFriendsFromGraph(userId) {
    try {
      const friends = await userGraphRepo.getFriends(userId);
      return friends;
    } catch (error) {
      console.error("Error getting friends from graph:", error);
      return [];
    }
  }

  // Отримати друзів користувача з кешуванням (Neo4j)
  async getFriendsFromGraph(userId) {
    try {
      const cacheKey = `user:${userId}:friends`;

      // Спробувати з кешу
      const cached = await cacheRepo.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // З Neo4j
      const friends = await userGraphRepo.getFriends(userId);

      // Зберегти в кеш (TTL: 300 секунд = 5 хвилин)
      await cacheRepo.set(cacheKey, JSON.stringify(friends), 300);

      return friends;
    } catch (error) {
      console.error("Error getting friends from graph:", error);
      return [];
    }
  }

  // Рекомендації друзів з кешуванням (Neo4j)
  async getFriendRecommendations(userId, limit = 5) {
    try {
      const cacheKey = `user:${userId}:recommendations`;

      // Спробувати з кешу
      const cached = await cacheRepo.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // З Neo4j
      const recommendations = await userGraphRepo.getFriendRecommendations(
        userId,
        limit
      );

      // Зберегти в кеш (TTL: 300 секунд)
      await cacheRepo.set(cacheKey, JSON.stringify(recommendations), 300);

      return recommendations;
    } catch (error) {
      console.error("Error getting friend recommendations:", error);
      return [];
    }
  }

  /**
   * Інвалідувати кеші друзів
   */
  async invalidateFriendCaches(userId1, userId2) {
    try {
      // Інвалідувати список друзів обох користувачів
      await cacheRepo.del(`user:${userId1}:friends`);
      await cacheRepo.del(`user:${userId2}:friends`);

      // Інвалідувати рекомендації (бо вони залежать від списку друзів)
      await cacheRepo.del(`user:${userId1}:recommendations`);
      await cacheRepo.del(`user:${userId2}:recommendations`);

      // Інвалідувати рекомендації для всіх спільних друзів
      // (складніша логіка, але для повноти)
      const friends1 = await userGraphRepo.getFriends(userId1);
      const friends2 = await userGraphRepo.getFriends(userId2);

      for (const friend of [...friends1, ...friends2]) {
        await cacheRepo.del(`user:${friend.id}:recommendations`);
      }

      console.log(
        `🗑️  Invalidated friend caches for users ${userId1} and ${userId2}`
      );
    } catch (error) {
      console.error("Error invalidating friend caches:", error);
    }
  }
}

module.exports = FriendshipService;
