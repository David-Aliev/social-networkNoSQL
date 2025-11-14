"use client";
import { useState, useEffect } from "react";
import {
  Heart,
  MessageCircle,
  Search,
  UserPlus,
  UserMinus,
  LogOut,
  Home,
  User,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

export default function SocialNetwork() {
  const [token, setToken] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [view, setView] = useState("login");
  const [posts, setPosts] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [comments, setComments] = useState({});
  const [showComments, setShowComments] = useState({});

  // Auth forms
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [registerForm, setRegisterForm] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    interests: "",
  });
  const [newPost, setNewPost] = useState("");
  const [newComment, setNewComment] = useState({});

  //neo4j
  const [friendshipStatus, setFriendshipStatus] = useState<{
    [key: string]: boolean;
  }>({});
  const [userDistances, setUserDistances] = useState<{
    [key: string]: number | null;
  }>({});
  const [mutualFriends, setMutualFriends] = useState<{ [key: string]: any[] }>(
    {}
  );
  const [recommendations, setRecommendations] = useState<any[]>([]);

  useEffect(() => {
    const savedToken = localStorage.getItem("token");
    if (savedToken) {
      setToken(savedToken);
      fetchCurrentUser(savedToken);
      setView("stream");
    }
  }, []);

  useEffect(() => {
    if (token && view === "stream") {
      fetchStream();
    }
  }, [token, view]);

  const fetchCurrentUser = async (authToken) => {
    try {
      const res = await fetch(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      setCurrentUser(data);
    } catch (error) {
      console.error(error);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (data.token) {
        setToken(data.token);
        localStorage.setItem("token", data.token);
        setCurrentUser(data.user);
        setView("stream");
      } else {
        alert(data.error);
      }
    } catch (error) {
      alert("Login failed");
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const interests = registerForm.interests
        .split(",")
        .map((i) => i.trim())
        .filter((i) => i);
      const res = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...registerForm, interests }),
      });
      const data = await res.json();
      if (data.token) {
        setToken(data.token);
        localStorage.setItem("token", data.token);
        setCurrentUser(data.user);
        setView("stream");
      } else {
        alert(data.error);
      }
    } catch (error) {
      alert("Registration failed");
    }
  };

  const handleLogout = () => {
    setToken("");
    setCurrentUser(null);
    localStorage.removeItem("token");
    setView("login");
  };

  const fetchStream = async () => {
    try {
      const res = await fetch(`${API_URL}/posts/stream`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setPosts(data);
    } catch (error) {
      console.error(error);
    }
  };

  const searchUsers = async () => {
    if (!searchQuery.trim()) return;
    try {
      const res = await fetch(`${API_URL}/users/search?query=${searchQuery}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setUsers(data);
    } catch (error) {
      console.error(error);
    }
  };

  const viewUserProfile = async (userId: string) => {
    try {
      const [userRes, postsRes] = await Promise.all([
        fetch(`${API_URL}/users/${userId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/posts/user/${userId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      const userData = await userRes.json();
      const postsData = await postsRes.json();
      setSelectedUser(userData);
      setPosts(postsData);

      await checkFriendshipStatus(userId);
      await getUserDistance(userId);
      await getMutualFriends(userId);

      setView("profile");
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (token && view === "stream") {
      fetchStream();
      getFriendRecommendations();
    }
  }, [token, view]);

  const addFriend = async (userId) => {
    try {
      await fetch(`${API_URL}/users/${userId}/friend`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      alert("Friend added!");
    } catch (error) {
      console.error(error);
    }
  };

  const removeFriend = async (userId) => {
    try {
      await fetch(`${API_URL}/users/${userId}/friend`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      alert("Friend removed!");
    } catch (error) {
      console.error(error);
    }
  };

  const createPost = async (e) => {
    e.preventDefault();
    if (!newPost.trim()) return;
    try {
      await fetch(`${API_URL}/posts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content: newPost }),
      });
      setNewPost("");
      fetchStream();
    } catch (error) {
      console.error(error);
    }
  };

  const reactToPost = async (postId, type) => {
    try {
      await fetch(`${API_URL}/posts/${postId}/react`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ type }),
      });
      fetchStream();
    } catch (error) {
      console.error(error);
    }
  };

  const fetchComments = async (postId) => {
    try {
      const res = await fetch(`${API_URL}/posts/${postId}/comments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setComments((prev) => ({ ...prev, [postId]: data }));
    } catch (error) {
      console.error(error);
    }
  };

  const toggleComments = (postId) => {
    if (!showComments[postId]) {
      fetchComments(postId);
    }
    setShowComments((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const createComment = async (postId) => {
    if (!newComment[postId]?.trim()) return;
    try {
      await fetch(`${API_URL}/posts/${postId}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content: newComment[postId] }),
      });
      setNewComment((prev) => ({ ...prev, [postId]: "" }));
      fetchComments(postId);
    } catch (error) {
      console.error(error);
    }
  };

  const reactToComment = async (commentId, postId, type) => {
    try {
      await fetch(`${API_URL}/comments/${commentId}/react`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ type }),
      });
      fetchComments(postId);
    } catch (error) {
      console.error(error);
    }
  };

  //neo4j
  // Перевірити статус дружби (Neo4j)
  const checkFriendshipStatus = async (userId: string) => {
    try {
      const res = await fetch(`${API_URL}/users/${userId}/friendship-status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setFriendshipStatus((prev) => ({ ...prev, [userId]: data.areFriends }));
      return data.areFriends;
    } catch (error) {
      console.error(error);
      return false;
    }
  };

  // Отримати відстань до користувача (Neo4j)
  const getUserDistance = async (userId: string) => {
    try {
      const res = await fetch(`${API_URL}/users/${userId}/distance`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setUserDistances((prev) => ({ ...prev, [userId]: data.distance }));
      return data.distance;
    } catch (error) {
      console.error(error);
      return null;
    }
  };

  // Отримати спільних друзів (Neo4j)
  const getMutualFriends = async (userId: string) => {
    try {
      const res = await fetch(`${API_URL}/users/${userId}/mutual-friends`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setMutualFriends((prev) => ({ ...prev, [userId]: data }));
      return data;
    } catch (error) {
      console.error(error);
      return [];
    }
  };

  // Отримати рекомендації друзів (Neo4j)
  const getFriendRecommendations = async () => {
    try {
      const res = await fetch(`${API_URL}/friends/recommendations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setRecommendations(data);
    } catch (error) {
      console.error(error);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <h1 className="text-3xl font-bold text-indigo-600 mb-6 text-center">
            Social Network
          </h1>

          {view === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  value={loginForm.email}
                  onChange={(e) =>
                    setLoginForm({ ...loginForm, email: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  value={loginForm.password}
                  onChange={(e) =>
                    setLoginForm({ ...loginForm, password: e.target.value })
                  }
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 font-medium transition"
              >
                Login
              </button>
              <p className="text-center text-sm text-gray-600">
                Don't have an account?{" "}
                <button
                  type="button"
                  onClick={() => setView("register")}
                  className="text-indigo-600 hover:underline font-medium"
                >
                  Register
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  value={registerForm.email}
                  onChange={(e) =>
                    setRegisterForm({ ...registerForm, email: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  value={registerForm.password}
                  onChange={(e) =>
                    setRegisterForm({
                      ...registerForm,
                      password: e.target.value,
                    })
                  }
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    value={registerForm.firstName}
                    onChange={(e) =>
                      setRegisterForm({
                        ...registerForm,
                        firstName: e.target.value,
                      })
                    }
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    value={registerForm.lastName}
                    onChange={(e) =>
                      setRegisterForm({
                        ...registerForm,
                        lastName: e.target.value,
                      })
                    }
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Interests (comma separated)
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  value={registerForm.interests}
                  onChange={(e) =>
                    setRegisterForm({
                      ...registerForm,
                      interests: e.target.value,
                    })
                  }
                  placeholder="coding, music, sports"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 font-medium transition"
              >
                Register
              </button>
              <p className="text-center text-sm text-gray-600">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => setView("login")}
                  className="text-indigo-600 hover:underline font-medium"
                >
                  Login
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-indigo-600">Social Network</h1>
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                setView("stream");
                fetchStream();
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                view === "stream"
                  ? "bg-indigo-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Home size={20} />
              <span>Stream</span>
            </button>
            <button
              onClick={() => setView("search")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                view === "search"
                  ? "bg-indigo-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Search size={20} />
              <span>Search</span>
            </button>
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <User size={20} />
              <span>
                {currentUser?.firstName} {currentUser?.lastName}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-red-600 hover:bg-red-50 transition"
            >
              <LogOut size={20} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Stream View */}
        {view === "stream" && (
          <div className="space-y-6">
            {/* Create Post */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <form onSubmit={createPost}>
                <textarea
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                  rows="3"
                  placeholder="What's on your mind?"
                  value={newPost}
                  onChange={(e) => setNewPost(e.target.value)}
                />
                <button
                  type="submit"
                  className="mt-3 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium transition"
                >
                  Post
                </button>
              </form>
            </div>

            {recommendations.length > 0 && (
              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="text-2xl">💡</span>
                  Люди, яких ви можете знати
                </h3>
                <div className="space-y-3">
                  {recommendations.slice(0, 3).map((rec: any) => (
                    <div
                      key={rec.id}
                      className="flex items-center justify-between bg-white rounded-lg p-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                          {rec.firstName[0]}
                          {rec.lastName[0]}
                        </div>
                        <div>
                          <button
                            onClick={() => viewUserProfile(rec.id)}
                            className="font-semibold text-gray-900 hover:text-indigo-600"
                          >
                            {rec.firstName} {rec.lastName}
                          </button>
                          <p className="text-sm text-gray-500">
                            {rec.mutualFriendsCount} спільних{" "}
                            {rec.mutualFriendsCount === 1 ? "друг" : "друзів"}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => addFriend(rec.id)}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-sm"
                      >
                        Додати
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {/* Posts Feed */}
            {posts.map((post) => (
              <div key={post._id} className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center text-white font-bold">
                      {post.author.firstName[0]}
                      {post.author.lastName[0]}
                    </div>
                    <div>
                      <button
                        onClick={() => viewUserProfile(post.author._id)}
                        className="font-semibold text-gray-900 hover:text-indigo-600"
                      >
                        {post.author.firstName} {post.author.lastName}
                      </button>
                      <p className="text-sm text-gray-500">
                        {new Date(post.createdAt).toLocaleDateString("uk-UA", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-gray-800 mb-4 whitespace-pre-wrap">
                  {post.content}
                </p>

                {/* Reactions */}
                <div className="flex items-center gap-4 mb-4 pb-4 border-b">
                  <button
                    onClick={() => reactToPost(post._id, "like")}
                    className="flex items-center gap-2 text-gray-600 hover:text-red-500 transition"
                  >
                    <Heart
                      size={20}
                      className={
                        post.reactions.some(
                          (r) => r.user._id === currentUser.id
                        )
                          ? "fill-red-500 text-red-500"
                          : ""
                      }
                    />
                    <span>{post.reactions.length}</span>
                  </button>
                  <button
                    onClick={() => toggleComments(post._id)}
                    className="flex items-center gap-2 text-gray-600 hover:text-indigo-500 transition"
                  >
                    <MessageCircle size={20} />
                    <span>Comments</span>
                  </button>
                </div>

                {/* Comments Section */}
                {showComments[post._id] && (
                  <div className="space-y-4">
                    {/* Add Comment */}
                    <div className="flex gap-3">
                      <input
                        type="text"
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder="Write a comment..."
                        value={newComment[post._id] || ""}
                        onChange={(e) =>
                          setNewComment((prev) => ({
                            ...prev,
                            [post._id]: e.target.value,
                          }))
                        }
                        onKeyPress={(e) => {
                          if (e.key === "Enter") {
                            createComment(post._id);
                          }
                        }}
                      />
                      <button
                        onClick={() => createComment(post._id)}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                      >
                        Send
                      </button>
                    </div>

                    {/* Comments List */}
                    {comments[post._id]?.map((comment) => (
                      <div
                        key={comment._id}
                        className="flex gap-3 pl-4 border-l-2 border-gray-200"
                      >
                        <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                          {comment.author.firstName[0]}
                          {comment.author.lastName[0]}
                        </div>
                        <div className="flex-1">
                          <div className="bg-gray-100 rounded-lg px-4 py-2">
                            <p className="font-semibold text-sm text-gray-900">
                              {comment.author.firstName}{" "}
                              {comment.author.lastName}
                            </p>
                            <p className="text-gray-800 text-sm">
                              {comment.content}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 mt-1">
                            <button
                              onClick={() =>
                                reactToComment(comment._id, post._id, "like")
                              }
                              className="text-xs text-gray-600 hover:text-red-500 flex items-center gap-1"
                            >
                              <Heart
                                size={14}
                                className={
                                  comment.reactions.some(
                                    (r) => r.user._id === currentUser.id
                                  )
                                    ? "fill-red-500 text-red-500"
                                    : ""
                                }
                              />
                              {comment.reactions.length > 0 && (
                                <span>{comment.reactions.length}</span>
                              )}
                            </button>
                            <span className="text-xs text-gray-500">
                              {new Date(comment.createdAt).toLocaleDateString(
                                "uk-UA"
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Search View */}
        {view === "search" && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex gap-3">
                <input
                  type="text"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Search users by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      searchUsers();
                    }
                  }}
                />
                <button
                  onClick={searchUsers}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium transition flex items-center gap-2"
                >
                  <Search size={20} />
                  Search
                </button>
              </div>
            </div>

            {users.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm divide-y">
                {users.map((user) => (
                  <div
                    key={user._id}
                    className="p-6 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-indigo-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                        {user.firstName[0]}
                        {user.lastName[0]}
                      </div>
                      <div>
                        <button
                          onClick={() => viewUserProfile(user._id)}
                          className="font-semibold text-gray-900 hover:text-indigo-600 text-left"
                        >
                          {user.firstName} {user.lastName}
                        </button>
                        <p className="text-sm text-gray-500">{user.email}</p>
                        {user.interests && user.interests.length > 0 && (
                          <div className="flex gap-2 mt-2">
                            {user.interests.map((interest, idx) => (
                              <span
                                key={idx}
                                className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded"
                              >
                                {interest}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => addFriend(user._id)}
                        className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                      >
                        <UserPlus size={18} />
                        Add Friend
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Profile View */}
        {view === "profile" && selectedUser && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 bg-indigo-500 rounded-full flex items-center justify-center text-white font-bold text-2xl">
                    {selectedUser.firstName[0]}
                    {selectedUser.lastName[0]}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      {selectedUser.firstName} {selectedUser.lastName}
                    </h2>
                    <p className="text-gray-500">{selectedUser.email}</p>

                    {selectedUser._id !== currentUser?.id && (
                      <div className="mt-3 space-y-2">
                        {/* Статус дружби */}
                        {friendshipStatus[selectedUser._id] ? (
                          <div className="flex items-center gap-2 text-green-600">
                            <span className="text-xl">✅</span>
                            <span className="font-semibold">Ви друзі</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-gray-500">
                            <span className="text-xl">👋</span>
                            <span>Не друзі</span>
                          </div>
                        )}

                        {userDistances[selectedUser._id] !== undefined &&
                          userDistances[selectedUser._id] !== null && (
                            <div className="flex items-center gap-2 text-indigo-600">
                              {userDistances[selectedUser._id] === 1 && (
                                <>
                                  <span className="text-xl">🔗</span>
                                  <span className="font-semibold">
                                    Прямий зв'язок
                                  </span>
                                </>
                              )}
                              {userDistances[selectedUser._id] === 2 && (
                                <>
                                  <span className="text-xl">🔗</span>
                                  <span className="font-semibold">
                                    Друг вашого друга
                                  </span>
                                </>
                              )}
                              {userDistances[selectedUser._id] > 2 && (
                                <>
                                  <span className="text-xl">🌐</span>
                                  <span className="font-semibold">
                                    Відстань: {userDistances[selectedUser._id]}{" "}
                                    людини
                                  </span>
                                </>
                              )}
                            </div>
                          )}
                        {userDistances[selectedUser._id] === null && (
                          <div className="flex items-center gap-2 text-gray-400">
                            <span className="text-xl">❌</span>
                            <span>Немає зв'язку в мережі</span>
                          </div>
                        )}

                        {/* Спільні друзі */}
                        {mutualFriends[selectedUser._id]?.length > 0 && (
                          <div className="mt-2 p-3 bg-blue-50 rounded-lg">
                            <p className="text-sm font-semibold text-blue-900 mb-2">
                              👥 Спільні друзі (
                              {mutualFriends[selectedUser._id].length}):
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {mutualFriends[selectedUser._id].map(
                                (friend: any) => (
                                  <span
                                    key={friend.id}
                                    className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded"
                                  >
                                    {friend.firstName} {friend.lastName}
                                  </span>
                                )
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {selectedUser.interests &&
                      selectedUser.interests.length > 0 && (
                        <div className="flex gap-2 mt-3">
                          {selectedUser.interests.map((interest, idx) => (
                            <span
                              key={idx}
                              className="text-sm bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full"
                            >
                              {interest}
                            </span>
                          ))}
                        </div>
                      )}
                  </div>
                </div>
                {selectedUser._id !== currentUser.id && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => addFriend(selectedUser._id)}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                    >
                      <UserPlus size={18} />
                      Add Friend
                    </button>
                    <button
                      onClick={() => removeFriend(selectedUser._id)}
                      className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                    >
                      <UserMinus size={18} />
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* User Posts */}
            <h3 className="text-xl font-bold text-gray-900">Posts</h3>
            {posts.map((post) => (
              <div key={post._id} className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center text-white font-bold">
                      {post.author.firstName[0]}
                      {post.author.lastName[0]}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">
                        {post.author.firstName} {post.author.lastName}
                      </p>
                      <p className="text-sm text-gray-500">
                        {new Date(post.createdAt).toLocaleDateString("uk-UA", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-gray-800 mb-4 whitespace-pre-wrap">
                  {post.content}
                </p>

                <div className="flex items-center gap-4">
                  <button
                    onClick={() => reactToPost(post._id, "like")}
                    className="flex items-center gap-2 text-gray-600 hover:text-red-500 transition"
                  >
                    <Heart
                      size={20}
                      className={
                        post.reactions.some(
                          (r) => r.user._id === currentUser.id
                        )
                          ? "fill-red-500 text-red-500"
                          : ""
                      }
                    />
                    <span>{post.reactions.length}</span>
                  </button>
                  <button
                    onClick={() => toggleComments(post._id)}
                    className="flex items-center gap-2 text-gray-600 hover:text-indigo-500 transition"
                  >
                    <MessageCircle size={20} />
                    Comments
                  </button>
                </div>

                {showComments[post._id] && (
                  <div className="mt-4 space-y-4 pt-4 border-t">
                    <div className="flex gap-3">
                      <input
                        type="text"
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder="Write a comment..."
                        value={newComment[post._id] || ""}
                        onChange={(e) =>
                          setNewComment((prev) => ({
                            ...prev,
                            [post._id]: e.target.value,
                          }))
                        }
                        onKeyPress={(e) => {
                          if (e.key === "Enter") {
                            createComment(post._id);
                          }
                        }}
                      />
                      <button
                        onClick={() => createComment(post._id)}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                      >
                        Send
                      </button>
                    </div>

                    {comments[post._id]?.map((comment) => (
                      <div
                        key={comment._id}
                        className="flex gap-3 pl-4 border-l-2 border-gray-200"
                      >
                        <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                          {comment.author.firstName[0]}
                          {comment.author.lastName[0]}
                        </div>
                        <div className="flex-1">
                          <div className="bg-gray-100 rounded-lg px-4 py-2">
                            <p className="font-semibold text-sm text-gray-900">
                              {comment.author.firstName}{" "}
                              {comment.author.lastName}
                            </p>
                            <p className="text-gray-800 text-sm">
                              {comment.content}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 mt-1">
                            <button
                              onClick={() =>
                                reactToComment(comment._id, post._id, "like")
                              }
                              className="text-xs text-gray-600 hover:text-red-500 flex items-center gap-1"
                            >
                              <Heart
                                size={14}
                                className={
                                  comment.reactions.some(
                                    (r) => r.user._id === currentUser.id
                                  )
                                    ? "fill-red-500 text-red-500"
                                    : ""
                                }
                              />
                              {comment.reactions.length > 0 && (
                                <span>{comment.reactions.length}</span>
                              )}
                            </button>
                            <span className="text-xs text-gray-500">
                              {new Date(comment.createdAt).toLocaleDateString(
                                "uk-UA"
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
