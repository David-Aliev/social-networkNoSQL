const editHistoryRepo = require("./repositories/editHistoryRepository");
const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "..", "..", ".env"),
});

async function test() {
  console.log("Testing DynamoDB connection...\n");

  try {
    const testItemId = "test_post_" + Date.now();

    console.log("1. Saving edit to DynamoDB...");
    await editHistoryRepo.saveEdit(
      testItemId,
      "post",
      "Test content v1",
      "user_123"
    );

    await new Promise((resolve) => setTimeout(resolve, 100));

    console.log("2. Saving second edit...");
    await editHistoryRepo.saveEdit(
      testItemId,
      "post",
      "Test content v2",
      "user_123"
    );

    await new Promise((resolve) => setTimeout(resolve, 100));

    console.log("3. Getting edit history...");
    const history = await editHistoryRepo.getEditHistory(testItemId);
    console.log("History:", history);

    console.log("4. Getting latest edit...");
    const latest = await editHistoryRepo.getLatestEdit(testItemId);
    console.log("Latest edit content:", latest.content);

    console.log("5. Getting user edits...");
    const userEdits = await editHistoryRepo.getUserEdits("user_123", 5);
    console.log(`User has ${userEdits.length} edits`);

    console.log("\nAll DynamoDB tests passed");
    process.exit(0);
  } catch (error) {
    console.error("Test failed:", error);
    process.exit(1);
  }
}

test();
