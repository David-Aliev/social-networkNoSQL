const userGraphRepo = require("../DAL/neo4j/repositories/userGraphRepository");

class UserService {
  constructor(UserModel) {
    this.User = UserModel;
  }

  // Створити користувача (MongoDB + Neo4j)
  async createUser(userData) {
    try {
      // 1. Створити в MongoDB
      const user = new this.User(userData);
      await user.save();

      // 2. Створити вузол в Neo4j
      await userGraphRepo.createUser(
        user._id.toString(),
        user.email,
        user.firstName,
        user.lastName
      );

      console.log(
        `✅ User created in both databases: ${user.firstName} ${user.lastName}`
      );
      return user;
    } catch (error) {
      console.error("Error creating user:", error);
      throw error;
    }
  }

  // Видалити користувача (MongoDB + Neo4j)
  async deleteUser(userId) {
    try {
      // 1. Видалити з MongoDB
      await this.User.findByIdAndDelete(userId);

      // 2. Видалити з Neo4j (включаючи всі зв'язки)
      await userGraphRepo.deleteUser(userId);

      console.log(`✅ User deleted from both databases: ${userId}`);
      return { success: true };
    } catch (error) {
      console.error("Error deleting user:", error);
      throw error;
    }
  }

  // Отримати користувача з MongoDB
  async getUserById(userId) {
    return await this.User.findById(userId).select("-password");
  }

  // Пошук користувачів
  async searchUsers(query, currentUserId) {
    return await this.User.find({
      $or: [
        { firstName: { $regex: query, $options: "i" } },
        { lastName: { $regex: query, $options: "i" } },
        { email: { $regex: query, $options: "i" } },
      ],
      _id: { $ne: currentUserId },
    })
      .select("-password")
      .limit(20);
  }
}

module.exports = UserService;
