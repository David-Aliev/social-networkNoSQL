const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

mongoose.connect(
  "mongodb+srv://davidaliev664_db_user:R9so1TgA2NgeS6LC@unisocialnetwork.uhbajsl.mongodb.net/?retryWrites=true&w=majority&appName=UniSocialNetwork",
  {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  }
);

const reactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    type: String,
  },
  { _id: false }
);

const userSchema = new mongoose.Schema({
  email: String,
  password: String,
  firstName: String,
  lastName: String,
  interests: [String],
  friends: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  createdAt: { type: Date, default: Date.now },
});

const postSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  content: String,
  reactions: [reactionSchema],
  createdAt: { type: Date, default: Date.now },
});

const commentSchema = new mongoose.Schema({
  post: { type: mongoose.Schema.Types.ObjectId, ref: "Post" },
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  content: String,
  reactions: [reactionSchema],
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model("User", userSchema);
const Post = mongoose.model("Post", postSchema);
const Comment = mongoose.model("Comment", commentSchema);

const users = [
  {
    email: "olena.koval@example.com",
    password: "password123",
    firstName: "Олена",
    lastName: "Коваль",
    interests: ["programming", "travel", "photography"],
  },
  {
    email: "ivan.melnyk@example.com",
    password: "password123",
    firstName: "Іван",
    lastName: "Мельник",
    interests: ["music", "sports", "cooking"],
  },
  {
    email: "maria.shevchenko@example.com",
    password: "password123",
    firstName: "Марія",
    lastName: "Шевченко",
    interests: ["reading", "art", "yoga"],
  },
  {
    email: "petro.boyko@example.com",
    password: "password123",
    firstName: "Петро",
    lastName: "Бойко",
    interests: ["gaming", "technology", "movies"],
  },
  {
    email: "anna.lysenko@example.com",
    password: "password123",
    firstName: "Анна",
    lastName: "Лисенко",
    interests: ["fitness", "fashion", "travel"],
  },
  {
    email: "dmytro.bondar@example.com",
    password: "password123",
    firstName: "Дмитро",
    lastName: "Бондар",
    interests: ["football", "cars", "photography"],
  },
  {
    email: "kateryna.tkachenko@example.com",
    password: "password123",
    firstName: "Катерина",
    lastName: "Ткаченко",
    interests: ["dancing", "music", "design"],
  },
  {
    email: "andriy.kravchenko@example.com",
    password: "password123",
    firstName: "Андрій",
    lastName: "Кравченко",
    interests: ["hiking", "nature", "camping"],
  },
  {
    email: "yulia.moroz@example.com",
    password: "password123",
    firstName: "Юлія",
    lastName: "Мороз",
    interests: ["cooking", "baking", "food"],
  },
  {
    email: "vasyl.polishchuk@example.com",
    password: "password123",
    firstName: "Василь",
    lastName: "Поліщук",
    interests: ["science", "astronomy", "chess"],
  },
];

const posts = [
  {
    content:
      "Привіт усім! Щойно приєднався до цієї соціальної мережі. Раджу всім спробувати!",
  },
  {
    content:
      "Чудовий день для програмування! Хто працює над цікавими проєктами?",
  },
  { content: "Нещодавно відвідав Карпати. Неймовірні краєвиди! 🏔️" },
  { content: "Хто любить читати? Порадьте гарну книжку!" },
  {
    content:
      "Тільки що закінчив новий проєкт на React. Задоволений результатом!",
  },
  { content: "Сьогодні приготував смачну страву. Хтось хоче рецепт?" },
  { content: "Чи грає хтось у футбол? Шукаю команду для гри по вихідних." },
  { content: "Завтра йду в спортзал вперше за місяць. Хто зі мною? 💪" },
  { content: "MongoDB - чудова база даних! Хто ще використовує?" },
  { content: "Вечірні прогулянки по місту - найкраще, що можна придумати." },
  { content: "Хто дивився останній фільм Marvel? Вражає!" },
  { content: "Сьогодні весь день кодив. Node.js - це любов ❤️" },
  { content: "Шукаю нових друзів для подорожей. Хто любить мандрувати?" },
  { content: "Щойно закінчив онлайн-курс з веб-розробки. Рекомендую!" },
  {
    content: "Хто слухає українську музику? Поділіться улюбленими виконавцями!",
  },
  { content: "Сьогодні перший день на новій роботі. Трохи хвилююся!" },
  { content: "Хтось грає в шахи? Пограємо онлайн?" },
  { content: "Вчора був на концерті. Неймовірна атмосфера! 🎵" },
  { content: "Починаю вивчати TypeScript. Хто має досвід?" },
  {
    content: "Сьогодні гарний день для фотосесії. Сонце, небо - все ідеально!",
  },
  { content: "Хто любить готувати? Поділіться своїми фірмовими стравами!" },
  { content: "Завтра йду в похід. Хто був у Говерлі?" },
];

const comments = [
  "Дякую за пораду!",
  "Супер пост! Дуже цікаво",
  "Повністю згоден з тобою",
  "Це дійсно круто!",
  "Мені теж подобається",
  "Дякую за інформацію",
  "Чудова ідея!",
  "Обов'язково спробую",
  "Дуже корисно, дякую",
  "Цікаво дізнатися більше",
];

async function seed() {
  try {
    // Clear existing data
    await User.deleteMany({});
    await Post.deleteMany({});
    await Comment.deleteMany({});

    console.log("Creating users...");
    const createdUsers = [];
    for (let userData of users) {
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      const user = new User({
        ...userData,
        password: hashedPassword,
      });
      await user.save();
      createdUsers.push(user);
      console.log(`Created user: ${user.firstName} ${user.lastName}`);
    }

    // Add random friends
    console.log("\nAdding friends...");
    for (let i = 0; i < createdUsers.length; i++) {
      const numFriends = Math.floor(Math.random() * 4) + 2; // 2-5 friends
      const friendIndices = [];

      while (friendIndices.length < numFriends) {
        const randomIndex = Math.floor(Math.random() * createdUsers.length);
        if (randomIndex !== i && !friendIndices.includes(randomIndex)) {
          friendIndices.push(randomIndex);
        }
      }

      for (let friendIndex of friendIndices) {
        if (!createdUsers[i].friends.includes(createdUsers[friendIndex]._id)) {
          createdUsers[i].friends.push(createdUsers[friendIndex]._id);
          createdUsers[friendIndex].friends.push(createdUsers[i]._id);
        }
      }

      await createdUsers[i].save();
    }

    console.log("\nCreating posts...");
    const createdPosts = [];
    for (let i = 0; i < posts.length; i++) {
      const randomUser =
        createdUsers[Math.floor(Math.random() * createdUsers.length)];
      const daysAgo = Math.floor(Math.random() * 30);
      const post = new Post({
        author: randomUser._id,
        content: posts[i].content,
        createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
      });

      // Add random reactions
      const numReactions = Math.floor(Math.random() * 5) + 1;
      const reactedUsers = [];
      for (let j = 0; j < numReactions; j++) {
        const randomReactor =
          createdUsers[Math.floor(Math.random() * createdUsers.length)];
        if (!reactedUsers.includes(randomReactor._id.toString())) {
          post.reactions.push({
            user: randomReactor._id,
            type: ["like", "love", "haha", "wow"][
              Math.floor(Math.random() * 4)
            ],
          });
          reactedUsers.push(randomReactor._id.toString());
        }
      }

      await post.save();
      createdPosts.push(post);
      console.log(
        `Created post by ${randomUser.firstName}: "${post.content.substring(
          0,
          50
        )}..."`
      );
    }

    console.log("\nCreating comments...");
    for (let i = 0; i < 30; i++) {
      const randomPost =
        createdPosts[Math.floor(Math.random() * createdPosts.length)];
      const randomUser =
        createdUsers[Math.floor(Math.random() * createdUsers.length)];
      const randomComment =
        comments[Math.floor(Math.random() * comments.length)];

      const comment = new Comment({
        post: randomPost._id,
        author: randomUser._id,
        content: randomComment,
        createdAt: new Date(
          randomPost.createdAt.getTime() + Math.random() * 24 * 60 * 60 * 1000
        ),
      });

      // Add random reactions to comments
      const numReactions = Math.floor(Math.random() * 3);
      for (let j = 0; j < numReactions; j++) {
        const randomReactor =
          createdUsers[Math.floor(Math.random() * createdUsers.length)];
        comment.reactions.push({
          user: randomReactor._id,
          type: "like",
        });
      }

      await comment.save();
      console.log(`Created comment by ${randomUser.firstName} on post`);
    }

    console.log("\n✅ Database seeded successfully!");
    console.log(`\nCreated:`);
    console.log(`- ${createdUsers.length} users`);
    console.log(`- ${createdPosts.length} posts`);
    console.log(`- 30 comments`);
    console.log(`\nYou can login with any user using:`);
    console.log(`Email: olena.koval@example.com`);
    console.log(`Password: password123`);

    mongoose.connection.close();
  } catch (error) {
    console.error("Error seeding database:", error);
    mongoose.connection.close();
  }
}

seed();
