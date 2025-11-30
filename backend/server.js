const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = "social_network_secret_key_2024_nosql_project";

mongoose.connect(
  "mongodb+srv://davidaliev664_db_user:R9so1TgA2NgeS6LC@unisocialnetwork.uhbajsl.mongodb.net/?retryWrites=true&w=majority&appName=UniSocialNetwork",
  {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  }
);

const cacheRepo = require("./DAL/redis/repositories/cacheRepository");

// Імпорт сервісів BLL
const UserService = require("./BLL/userService");
const FriendshipService = require("./BLL/friendshipService");
const PostService = require("./BLL/postService");

const reactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    type: String,
  },
  { _id: false }
);

// User Schema
const userSchema = new mongoose.Schema({
  email: String,
  password: String,
  firstName: String,
  lastName: String,
  interests: [String],
  friends: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  createdAt: { type: Date, default: Date.now },
});

// Post Schema
const postSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  content: String,
  reactions: [reactionSchema],
  createdAt: { type: Date, default: Date.now },
  lastModifiedDateTime: { type: Date },
  editCount: { type: Number, default: 0 },
  isEdited: { type: Boolean, default: false },
});

// Comment Schema
const commentSchema = new mongoose.Schema({
  post: { type: mongoose.Schema.Types.ObjectId, ref: "Post" },
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  content: String,
  reactions: [reactionSchema],
  createdAt: { type: Date, default: Date.now },
  lastModifiedDateTime: { type: Date },
  editCount: { type: Number, default: 0 },
  isEdited: { type: Boolean, default: false },
});

const User = mongoose.model("User", userSchema);
const Post = mongoose.model("Post", postSchema);
const Comment = mongoose.model("Comment", commentSchema);

const userService = new UserService(User);
const friendshipService = new FriendshipService(User);
const postService = new PostService(Post, Comment);

// Middleware для перевірки токену
const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ error: "No token provided" });

    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ error: "Invalid token" });
  }
};

// AUTH ROUTES

// Register
app.post("/api/auth/register", async (req, res) => {
  try {
    const { email, password, firstName, lastName, interests } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await userService.createUser({
      email,
      password: hashedPassword,
      firstName,
      lastName,
      interests: interests || [],
    });

    await user.save();
    const token = jwt.sign({ userId: user._id }, JWT_SECRET);

    res.json({
      token,
      user: {
        id: user._id,
        email,
        firstName,
        lastName,
        interests: user.interests,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign({ userId: user._id }, JWT_SECRET);

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        interests: user.interests,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get current user
app.get("/api/auth/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password");
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// USER ROUTES

// Search users
app.get("/api/users/search", authMiddleware, async (req, res) => {
  try {
    const { query } = req.query;
    const users = await User.find({
      $or: [
        { firstName: { $regex: query, $options: "i" } },
        { lastName: { $regex: query, $options: "i" } },
        { email: { $regex: query, $options: "i" } },
      ],
      _id: { $ne: req.userId },
    })
      .select("-password")
      .limit(20);

    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user by ID
app.get("/api/users/:id", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-password")
      .populate("friends", "firstName lastName email");
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add friend
app.post("/api/users/:id/friend", authMiddleware, async (req, res) => {
  try {
    const result = await friendshipService.addFriend(req.userId, req.params.id);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Remove friend
app.delete("/api/users/:id/friend", authMiddleware, async (req, res) => {
  try {
    const result = await friendshipService.removeFriend(
      req.userId,
      req.params.id
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST ROUTES

// Get stream (all posts)
app.get("/api/posts/stream", authMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const posts = await postService.getStream(page, 20);
    res.json(posts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user posts
app.get("/api/posts/user/:userId", authMiddleware, async (req, res) => {
  try {
    const posts = await postService.getUserPosts(req.params.userId, 20);
    res.json(posts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create post
app.post("/api/posts", authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    const post = await postService.createPost(req.userId, content);
    res.json(post);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add/Update reaction to post
app.post("/api/posts/:id/react", authMiddleware, async (req, res) => {
  try {
    const { type } = req.body;
    const post = await postService.addReaction(req.params.id, req.userId, type);
    res.json(post);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Remove reaction from post
app.delete("/api/posts/:id/react", authMiddleware, async (req, res) => {
  try {
    const post = await postService.removeReaction(req.params.id, req.userId);
    res.json(post);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// COMMENT ROUTES

// Get comments for post
app.get("/api/posts/:id/comments", authMiddleware, async (req, res) => {
  try {
    const comments = await Comment.find({ post: req.params.id })
      .sort({ createdAt: 1 })
      .populate("author", "firstName lastName email")
      .populate("reactions.user", "firstName lastName");

    res.json(comments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create comment
app.post("/api/posts/:id/comments", authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    const comment = new Comment({
      post: req.params.id,
      author: req.userId,
      content,
    });

    await comment.save();
    await comment.populate("author", "firstName lastName email");

    res.json(comment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add/Update reaction to comment
app.post("/api/comments/:id/react", authMiddleware, async (req, res) => {
  try {
    const { type } = req.body;
    const comment = await Comment.findById(req.params.id);

    if (!comment) return res.status(404).json({ error: "Comment not found" });

    const existingReaction = comment.reactions.find(
      (r) => r.user.toString() === req.userId
    );

    if (existingReaction) {
      existingReaction.type = type;
    } else {
      comment.reactions.push({ user: req.userId, type });
    }

    await comment.save();
    await comment.populate("author", "firstName lastName email");
    await comment.populate("reactions.user", "firstName lastName");

    res.json(comment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Remove reaction from comment
app.delete("/api/comments/:id/react", authMiddleware, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) return res.status(404).json({ error: "Comment not found" });

    comment.reactions = comment.reactions.filter(
      (r) => r.user.toString() !== req.userId
    );

    await comment.save();
    await comment.populate("author", "firstName lastName email");
    await comment.populate("reactions.user", "firstName lastName");

    res.json(comment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

//neo4j

// Перевірити статус дружби (Neo4j)
app.get(
  "/api/users/:id/friendship-status",
  authMiddleware,
  async (req, res) => {
    try {
      const result = await friendshipService.checkFriendship(
        req.userId,
        req.params.id
      );
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Отримати відстань до користувача (Neo4j)
app.get("/api/users/:id/distance", authMiddleware, async (req, res) => {
  try {
    const result = await friendshipService.getDistance(
      req.userId,
      req.params.id
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Отримати спільних друзів (Neo4j)
app.get("/api/users/:id/mutual-friends", authMiddleware, async (req, res) => {
  try {
    const mutualFriends = await friendshipService.getMutualFriends(
      req.userId,
      req.params.id
    );
    res.json(mutualFriends);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Рекомендації друзів (Neo4j)
app.get("/api/friends/recommendations", authMiddleware, async (req, res) => {
  try {
    const recommendations = await friendshipService.getFriendRecommendations(
      req.userId
    );
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/cache/stats", authMiddleware, async (req, res) => {
  try {
    const stats = await cacheRepo.getStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Очистити весь кеш (тільки для розробки!)
app.delete("/api/cache/clear", authMiddleware, async (req, res) => {
  try {
    await cacheRepo.flushAll();
    res.json({ message: "All cache cleared" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Видалити конкретний ключ
app.delete("/api/cache/:key", authMiddleware, async (req, res) => {
  try {
    await cacheRepo.del(req.params.key);
    res.json({ message: `Cache key ${req.params.key} deleted` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/api/posts/:id", authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    const post = await postService.editPost(req.params.id, req.userId, content);
    res.json(post);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/posts/:id/history", authMiddleware, async (req, res) => {
  try {
    const history = await postService.getPostEditHistory(req.params.id);
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/api/comments/:id", authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    const comment = await postService.editComment(
      req.params.id,
      req.userId,
      content
    );
    res.json(comment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/comments/:id/history", authMiddleware, async (req, res) => {
  try {
    const history = await postService.getCommentEditHistory(req.params.id);
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/posts/:id/comments/sorted", authMiddleware, async (req, res) => {
  try {
    const sortOrder = req.query.order || "asc";
    const comments = await postService.getCommentsSorted(
      req.params.id,
      sortOrder
    );
    res.json(comments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
