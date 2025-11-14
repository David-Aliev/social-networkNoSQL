const driver = require("../connection");

class UserGraphRepository {
  // Створити користувача в графі
  async createUser(userId, email, firstName, lastName) {
    const session = driver.session();
    try {
      await session.run(
        `CREATE (u:User {
          id: $userId,
          email: $email,
          firstName: $firstName,
          lastName: $lastName
        })`,
        { userId: userId.toString(), email, firstName, lastName }
      );
      console.log(`✅ Created user node: ${firstName} ${lastName}`);
    } catch (error) {
      console.error("Error creating user node:", error);
      throw error;
    } finally {
      await session.close();
    }
  }

  // Видалити користувача з графу
  async deleteUser(userId) {
    const session = driver.session();
    try {
      await session.run(
        `MATCH (u:User {id: $userId})
         DETACH DELETE u`,
        { userId: userId.toString() }
      );
      console.log(`✅ Deleted user node: ${userId}`);
    } catch (error) {
      console.error("Error deleting user node:", error);
      throw error;
    } finally {
      await session.close();
    }
  }

  // Створити зв'язок дружби (двосторонній)
  async createFriendship(userId1, userId2) {
    const session = driver.session();
    try {
      await session.run(
        `MATCH (u1:User {id: $userId1}), (u2:User {id: $userId2})
         MERGE (u1)-[:FRIENDS_WITH]->(u2)
         MERGE (u2)-[:FRIENDS_WITH]->(u1)`,
        { userId1: userId1.toString(), userId2: userId2.toString() }
      );
      console.log(`✅ Created friendship: ${userId1} <-> ${userId2}`);
    } catch (error) {
      console.error("Error creating friendship:", error);
      throw error;
    } finally {
      await session.close();
    }
  }

  // Видалити зв'язок дружби
  async deleteFriendship(userId1, userId2) {
    const session = driver.session();
    try {
      await session.run(
        `MATCH (u1:User {id: $userId1})-[r:FRIENDS_WITH]-(u2:User {id: $userId2})
         DELETE r`,
        { userId1: userId1.toString(), userId2: userId2.toString() }
      );
      console.log(`✅ Deleted friendship: ${userId1} <-> ${userId2}`);
    } catch (error) {
      console.error("Error deleting friendship:", error);
      throw error;
    } finally {
      await session.close();
    }
  }

  // Перевірити чи є користувачі друзями
  async areFriends(userId1, userId2) {
    const session = driver.session();
    try {
      const result = await session.run(
        `MATCH (u1:User {id: $userId1})-[:FRIENDS_WITH]-(u2:User {id: $userId2})
         RETURN COUNT(*) > 0 as areFriends`,
        { userId1: userId1.toString(), userId2: userId2.toString() }
      );
      return result.records[0].get("areFriends");
    } catch (error) {
      console.error("Error checking friendship:", error);
      return false;
    } finally {
      await session.close();
    }
  }

  // Знайти найкоротший шлях між користувачами (відстань)
  async getShortestPath(userId1, userId2) {
    const session = driver.session();
    try {
      const result = await session.run(
        `MATCH (u1:User {id: $userId1}), (u2:User {id: $userId2})
         MATCH path = shortestPath((u1)-[:FRIENDS_WITH*]-(u2))
         RETURN length(path) as distance`,
        { userId1: userId1.toString(), userId2: userId2.toString() }
      );

      if (result.records.length === 0) {
        return null; // Немає зв'язку
      }

      return result.records[0].get("distance").toInt();
    } catch (error) {
      console.error("Error finding shortest path:", error);
      return null;
    } finally {
      await session.close();
    }
  }

  // Отримати спільних друзів
  async getMutualFriends(userId1, userId2) {
    const session = driver.session();
    try {
      const result = await session.run(
        `MATCH (u1:User {id: $userId1})-[:FRIENDS_WITH]-(mutual)-[:FRIENDS_WITH]-(u2:User {id: $userId2})
         WHERE u1 <> u2
         RETURN mutual.id as id, mutual.firstName as firstName, mutual.lastName as lastName`,
        { userId1: userId1.toString(), userId2: userId2.toString() }
      );

      return result.records.map((record) => ({
        id: record.get("id"),
        firstName: record.get("firstName"),
        lastName: record.get("lastName"),
      }));
    } catch (error) {
      console.error("Error getting mutual friends:", error);
      return [];
    } finally {
      await session.close();
    }
  }

  // Отримати всіх друзів користувача
  async getFriends(userId) {
    const session = driver.session();
    try {
      const result = await session.run(
        `MATCH (u:User {id: $userId})-[:FRIENDS_WITH]-(friend:User)
         RETURN friend.id as id, friend.firstName as firstName, friend.lastName as lastName, friend.email as email`,
        { userId: userId.toString() }
      );

      return result.records.map((record) => ({
        id: record.get("id"),
        firstName: record.get("firstName"),
        lastName: record.get("lastName"),
        email: record.get("email"),
      }));
    } catch (error) {
      console.error("Error getting friends:", error);
      return [];
    } finally {
      await session.close();
    }
  }

  // Рекомендації друзів (друзі друзів, які не є моїми друзями)
  async getFriendRecommendations(userId, limit = 5) {
    const session = driver.session();
    try {
      const result = await session.run(
        `MATCH (u:User {id: $userId})-[:FRIENDS_WITH]-()-[:FRIENDS_WITH]-(recommended:User)
         WHERE u <> recommended AND NOT (u)-[:FRIENDS_WITH]-(recommended)
         RETURN recommended.id as id, 
                recommended.firstName as firstName, 
                recommended.lastName as lastName,
                recommended.email as email,
                COUNT(*) as mutualFriends
         ORDER BY mutualFriends DESC
         LIMIT $limit`,
        { userId: userId.toString(), limit: neo4j.int(limit) }
      );

      return result.records.map((record) => ({
        id: record.get("id"),
        firstName: record.get("firstName"),
        lastName: record.get("lastName"),
        email: record.get("email"),
        mutualFriendsCount: record.get("mutualFriends").toInt(),
      }));
    } catch (error) {
      console.error("Error getting friend recommendations:", error);
      return [];
    } finally {
      await session.close();
    }
  }

  // Очистити весь граф (для тестування)
  async clearAll() {
    const session = driver.session();
    try {
      await session.run("MATCH (n) DETACH DELETE n");
      console.log("✅ Cleared all nodes from Neo4j");
    } catch (error) {
      console.error("Error clearing graph:", error);
    } finally {
      await session.close();
    }
  }
}

module.exports = new UserGraphRepository();
