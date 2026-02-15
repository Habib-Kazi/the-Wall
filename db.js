// SQLite database initialization and seeding.
const path = require("path");
const sqlite3 = require("sqlite3");
const { open } = require("sqlite");
const sampleData = require("./data/sample-data");

let db;

async function initialize(database) {
  await database.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS authors (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      bio TEXT,
      avatar TEXT,
      email TEXT,
      twitter TEXT
    );

    CREATE TABLE IF NOT EXISTS articles (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      excerpt TEXT,
      content TEXT,
      category_id INTEGER NOT NULL,
      author_id INTEGER NOT NULL,
      hero_image TEXT,
      published_at TEXT NOT NULL,
      views INTEGER DEFAULT 0,
      FOREIGN KEY (category_id) REFERENCES categories(id),
      FOREIGN KEY (author_id) REFERENCES authors(id)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY,
      article_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (article_id) REFERENCES articles(id)
    );
  `);

  const row = await database.get("SELECT COUNT(*) as count FROM categories");
  if (row.count === 0) {
    await seed(database);
  }
}

async function seed(database) {
  await database.exec("BEGIN");
  try {
    for (const category of sampleData.categories) {
      await database.run(
        `INSERT INTO categories (id, name, slug, description) VALUES (?, ?, ?, ?)` ,
        category.id,
        category.name,
        category.slug,
        category.description
      );
    }

    for (const author of sampleData.authors) {
      await database.run(
        `INSERT INTO authors (id, name, bio, avatar, email, twitter) VALUES (?, ?, ?, ?, ?, ?)`,
        author.id,
        author.name,
        author.bio,
        author.avatar,
        author.email,
        author.twitter
      );
    }

    for (const article of sampleData.articles) {
      await database.run(
        `INSERT INTO articles
          (id, title, slug, excerpt, content, category_id, author_id, hero_image, published_at, views)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        article.id,
        article.title,
        article.slug,
        article.excerpt,
        article.content,
        article.category_id,
        article.author_id,
        article.hero_image,
        article.published_at,
        article.views
      );
    }

    for (const comment of sampleData.comments) {
      await database.run(
        `INSERT INTO comments (id, article_id, name, email, body, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        comment.id,
        comment.article_id,
        comment.name,
        comment.email,
        comment.body,
        comment.created_at
      );
    }

    await database.exec("COMMIT");
  } catch (error) {
    await database.exec("ROLLBACK");
    throw error;
  }
}

async function getDb() {
  if (!db) {
    db = await open({
      filename: path.join(__dirname, "data", "news.db"),
      driver: sqlite3.Database,
    });
    await initialize(db);
  }
  return db;
}

module.exports = {
  getDb
};

