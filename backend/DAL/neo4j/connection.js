const neo4j = require("neo4j-driver");

const URI = "neo4j+s://4de2fd5e.databases.neo4j.io";
const USER = "neo4j";
const PASSWORD = "6enGG_ORx9ur2bZcrWTw0j5IPcH8WFmrRKL_zeHL9zQ";

const driver = neo4j.driver(URI, neo4j.auth.basic(USER, PASSWORD));

// Перевірка підключення
async function verifyConnection() {
  const session = driver.session();
  try {
    const result = await session.run(
      'RETURN "Connected to Neo4j Aura!" as message'
    );
    console.log("✅", result.records[0].get("message"));
  } catch (error) {
    console.error("❌ Neo4j connection error:", error);
  } finally {
    await session.close();
  }
}

verifyConnection();

module.exports = driver;
