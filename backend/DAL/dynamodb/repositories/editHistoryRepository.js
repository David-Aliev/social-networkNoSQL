const {
  PutCommand,
  QueryCommand,
  GetCommand,
} = require("@aws-sdk/lib-dynamodb");
const { docClient } = require("../connection");

const TABLE_NAME = "myDynamoDb";

class EditHistoryRepository {
  async saveEdit(itemId, itemType, content, authorId) {
    const timeValue = Date.now();

    const item = {
      ItemId: itemId,
      modifiedDatetime: timeValue,
      itemType,
      content,
      authorId,
      timestamp: new Date(timeValue).toISOString(),
    };

    console.log("Item being saved:", JSON.stringify(item));

    const command = new PutCommand({
      TableName: TABLE_NAME,
      Item: item,
    });

    try {
      await docClient.send(command);
      console.log(`Edit saved to DynamoDB: ${itemType} ${itemId}`);
      return item;
    } catch (error) {
      console.error("Error saving edit to DynamoDB:", error);
      throw error;
    }
  }

  async getEditHistory(itemId, limit = 50) {
    const command = new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "ItemId = :itemId",
      ExpressionAttributeValues: {
        ":itemId": itemId,
      },
      ScanIndexForward: true,
      Limit: limit,
    });

    try {
      const response = await docClient.send(command);
      console.log(`Retrieved ${response.Items.length} edits for ${itemId}`);
      return response.Items || [];
    } catch (error) {
      console.error("Error getting edit history:", error);
      throw error;
    }
  }

  async getLatestEdit(itemId) {
    const command = new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "ItemId = :itemId",
      ExpressionAttributeValues: {
        ":itemId": itemId,
      },
      ScanIndexForward: false,
      Limit: 1,
    });

    try {
      const response = await docClient.send(command);
      return response.Items && response.Items.length > 0
        ? response.Items[0]
        : null;
    } catch (error) {
      console.error("Error getting latest edit:", error);
      throw error;
    }
  }

  async getUserEdits(authorId, limit = 50) {
    const command = new QueryCommand({
      TableName: TABLE_NAME,
      IndexName: "AuthorIndex",
      KeyConditionExpression: "authorId = :authorId",
      ExpressionAttributeValues: {
        ":authorId": authorId,
      },
      ScanIndexForward: false,
      Limit: limit,
    });

    try {
      const response = await docClient.send(command);
      console.log(
        `Retrieved ${response.Items.length} edits by user ${authorId}`
      );
      return response.Items || [];
    } catch (error) {
      console.error("Error getting user edits:", error);
      throw error;
    }
  }

  async getCommentEditsByPost(postId, limit = 100) {
    const command = new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "begins_with(ItemId, :prefix)",
      ExpressionAttributeValues: {
        ":prefix": `comment_${postId}_`,
      },
      ScanIndexForward: true,
      Limit: limit,
    });

    try {
      const response = await docClient.send(command);
      return response.Items || [];
    } catch (error) {
      console.error("Error getting comment edits:", error);
      return [];
    }
  }

  async deleteEditHistory(itemId) {
    const edits = await this.getEditHistory(itemId);

    for (const edit of edits) {
      const command = new DeleteCommand({
        TableName: TABLE_NAME,
        Key: {
          ItemId: edit.ItemId,
          modifiedDatetime: edit.modifiedDatetime,
        },
      });
      await docClient.send(command);
    }

    console.log(`Deleted ${edits.length} edits for ${itemId}`);
  }
}

module.exports = new EditHistoryRepository();
