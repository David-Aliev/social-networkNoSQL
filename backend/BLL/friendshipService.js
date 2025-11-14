const userGraphRepo = require("../DAL/neo4j/repositories/userGraphRepository");

class FriendshipService {
  constructor(UserModel) {
    this.User = UserModel;
  }

  // Додати друга (MongoDB + Neo4j)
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

      console.log(
        `✅ Friendship created: ${currentUserId} <-> ${targetUserId}`
      );
      return { message: "Friend added", success: true };
    } catch (error) {
      console.error("Error adding friend:", error);
      throw error;
    }
  }

  // Видалити друга (MongoDB + Neo4j)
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

  // Рекомендації друзів (Neo4j)
  async getFriendRecommendations(userId, limit = 5) {
    try {
      const recommendations = await userGraphRepo.getFriendRecommendations(
        userId,
        limit
      );
      return recommendations;
    } catch (error) {
      console.error("Error getting friend recommendations:", error);
      return [];
    }
  }
}

module.exports = FriendshipService;
