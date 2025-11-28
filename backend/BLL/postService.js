const cacheRepo = require("../DAL/redis/repositories/cacheRepository");

class PostService {
  constructor(PostModel, CommentModel) {
    this.Post = PostModel;
    this.Comment = CommentModel;
  }

  async getStream(page = 1, limit = 20) {
    try {
      const cacheKey = `stream:page:${page}`;

      if (page === 1) {
        const cached = await cacheRepo.get(cacheKey);
        if (cached) {
          return JSON.parse(cached);
        }
      }

      const posts = await this.Post.find()
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip((page - 1) * limit)
        .populate("author", "firstName lastName email")
        .populate("reactions.user", "firstName lastName");

      if (page === 1) {
        await cacheRepo.set(cacheKey, JSON.stringify(posts), 60);
      }

      return posts;
    } catch (error) {
      console.error("Error getting stream:", error);
      throw error;
    }
  }

  async getUserPosts(userId, limit = 20) {
    try {
      const cacheKey = `user:${userId}:posts`;

      // Спробувати з кешу
      const cached = await cacheRepo.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      const posts = await this.Post.find({ author: userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate("author", "firstName lastName email")
        .populate("reactions.user", "firstName lastName");

      // Зберегти в кеш (TTL: 120 секунд)
      await cacheRepo.set(cacheKey, JSON.stringify(posts), 120);

      return posts;
    } catch (error) {
      console.error("Error getting user posts:", error);
      throw error;
    }
  }

  async createPost(userId, content) {
    try {
      const post = new this.Post({
        author: userId,
        content,
      });

      await post.save();
      await post.populate("author", "firstName lastName email");

      // Інвалідувати кеш
      await this.invalidatePostCaches(userId);

      console.log(`✅ Post created and caches invalidated`);
      return post;
    } catch (error) {
      console.error("Error creating post:", error);
      throw error;
    }
  }

  async addReaction(postId, userId, reactionType) {
    try {
      const post = await this.Post.findById(postId);
      if (!post) {
        throw new Error("Post not found");
      }

      // Перевірити чи вже є реакція від цього користувача
      const existingReaction = post.reactions.find(
        (r) => r.user.toString() === userId
      );

      if (existingReaction) {
        existingReaction.type = reactionType;
      } else {
        post.reactions.push({ user: userId, type: reactionType });
      }

      await post.save();
      await post.populate("author", "firstName lastName email");
      await post.populate("reactions.user", "firstName lastName");

      // Інвалідувати кеш
      await this.invalidatePostCaches(post.author._id.toString());

      return post;
    } catch (error) {
      console.error("Error adding reaction:", error);
      throw error;
    }
  }

  async removeReaction(postId, userId) {
    try {
      const post = await this.Post.findById(postId);
      if (!post) {
        throw new Error("Post not found");
      }

      post.reactions = post.reactions.filter(
        (r) => r.user.toString() !== userId
      );

      await post.save();
      await post.populate("author", "firstName lastName email");
      await post.populate("reactions.user", "firstName lastName");

      // Інвалідувати кеш
      await this.invalidatePostCaches(post.author._id.toString());

      return post;
    } catch (error) {
      console.error("Error removing reaction:", error);
      throw error;
    }
  }

  async getComments(postId) {
    try {
      const comments = await this.Comment.find({ post: postId })
        .sort({ createdAt: 1 })
        .populate("author", "firstName lastName email")
        .populate("reactions.user", "firstName lastName");

      return comments;
    } catch (error) {
      console.error("Error getting comments:", error);
      throw error;
    }
  }

  async createComment(postId, userId, content) {
    try {
      const comment = new this.Comment({
        post: postId,
        author: userId,
        content,
      });

      await comment.save();
      await comment.populate("author", "firstName lastName email");

      // Отримати автора поста для інвалідації кешу
      const post = await this.Post.findById(postId);
      if (post) {
        await this.invalidatePostCaches(post.author.toString());
      }

      return comment;
    } catch (error) {
      console.error("Error creating comment:", error);
      throw error;
    }
  }

  async invalidatePostCaches(userId) {
    try {
      // Інвалідувати stream (перша сторінка)
      await cacheRepo.del("stream:page:1");

      // Інвалідувати пости користувача
      await cacheRepo.del(`user:${userId}:posts`);

      console.log(`🗑️  Invalidated post caches for user ${userId}`);
    } catch (error) {
      console.error("Error invalidating post caches:", error);
    }
  }
}

module.exports = PostService;
