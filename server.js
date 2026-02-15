// Express REST API for Northwind News.
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");
const { getDb } = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

// Serve the frontend in production or for quick local demos.
app.use(express.static(path.join(__dirname, "..", "frontend")));

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/api/categories", async (req, res) => {
  const db = await getDb();
  const categories = await db.all("SELECT * FROM categories ORDER BY name ASC");
  res.json({ data: categories });
});

app.get("/api/authors", async (req, res) => {
  const db = await getDb();
  const authors = await db.all("SELECT * FROM authors ORDER BY name ASC");
  res.json({ data: authors });
});

app.post("/api/categories", async (req, res) => {
  const db = await getDb();
  const name = (req.body.name || "").trim();
  const description = (req.body.description || "").trim();
  const slug = slugify(req.body.slug || name);

  if (!name) {
    return res.status(400).json({ error: "Category name is required" });
  }
  if (!slug) {
    return res.status(400).json({ error: "Unable to generate slug" });
  }

  try {
    const result = await db.run(
      `INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)`,
      name,
      slug,
      description
    );
    const category = await db.get("SELECT * FROM categories WHERE id = ?", result.lastID);
    res.status(201).json({ data: category });
  } catch (error) {
    res.status(400).json({ error: "Category slug already exists" });
  }
});

app.post("/api/authors", async (req, res) => {
  const db = await getDb();
  const name = (req.body.name || "").trim();
  const email = (req.body.email || "").trim();
  const bio = (req.body.bio || "").trim();
  const avatar = (req.body.avatar || "").trim();
  const twitter = (req.body.twitter || "").trim();

  if (!name || !email) {
    return res.status(400).json({ error: "Author name and email are required" });
  }

  const result = await db.run(
    `INSERT INTO authors (name, bio, avatar, email, twitter) VALUES (?, ?, ?, ?, ?)`,
    name,
    bio,
    avatar,
    email,
    twitter
  );
  const author = await db.get("SELECT * FROM authors WHERE id = ?", result.lastID);
  res.status(201).json({ data: author });
});

app.get("/api/authors/:id", async (req, res) => {
  const db = await getDb();
  const author = await db.get("SELECT * FROM authors WHERE id = ?", req.params.id);
  if (!author) {
    return res.status(404).json({ error: "Author not found" });
  }
  const articles = await db.all(
    `SELECT a.*, c.name as category_name, c.slug as category_slug
     FROM articles a
     JOIN categories c ON a.category_id = c.id
     WHERE a.author_id = ?
     ORDER BY datetime(a.published_at) DESC`,
    req.params.id
  );
  res.json({ data: { author, articles } });
});

function buildArticleQuery({ search, category, author, sort, limit, offset }) {
  const where = [];
  const params = [];

  if (search) {
    where.push("(a.title LIKE ? OR a.excerpt LIKE ? OR a.content LIKE ?)");
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  if (category) {
    where.push("(c.slug = ? OR c.id = ?)");
    params.push(category, category);
  }

  if (author) {
    where.push("(a.author_id = ?)");
    params.push(author);
  }

  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const orderBy = sort === "popular" ? "a.views DESC" : "datetime(a.published_at) DESC";

  const query = `
    SELECT a.*, c.name as category_name, c.slug as category_slug,
           au.name as author_name, au.avatar as author_avatar
    FROM articles a
    JOIN categories c ON a.category_id = c.id
    JOIN authors au ON a.author_id = au.id
    ${whereClause}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `;

  return { query, params: [...params, limit, offset] };
}

async function fetchArticles(db, options) {
  const { query, params } = buildArticleQuery(options);
  return db.all(query, params);
}

app.get("/api/articles", async (req, res) => {
  const db = await getDb();
  const articles = await fetchArticles(db, {
    search: req.query.search,
    category: req.query.category,
    author: req.query.author,
    sort: req.query.sort || "latest",
    limit: Math.min(parseInt(req.query.limit || "10", 10), 50),
    offset: parseInt(req.query.offset || "0", 10)
  });
  res.json({ data: articles });
});

app.post("/api/articles", async (req, res) => {
  const db = await getDb();
  const title = (req.body.title || "").trim();
  const excerpt = (req.body.excerpt || "").trim();
  const content = (req.body.content || "").trim();
  const categoryId = parseInt(req.body.category_id, 10);
  const authorId = parseInt(req.body.author_id, 10);
  const heroImage = (req.body.hero_image || "").trim();
  const publishedAt = req.body.published_at || new Date().toISOString();
  const slug = slugify(req.body.slug || title);
  const views = parseInt(req.body.views || "0", 10) || 0;

  if (!title || !excerpt || !content) {
    return res.status(400).json({ error: "Title, excerpt, and content are required" });
  }
  if (!categoryId || !authorId) {
    return res.status(400).json({ error: "Category and author are required" });
  }
  if (!slug) {
    return res.status(400).json({ error: "Unable to generate slug" });
  }

  const category = await db.get("SELECT id FROM categories WHERE id = ?", categoryId);
  const author = await db.get("SELECT id FROM authors WHERE id = ?", authorId);
  if (!category || !author) {
    return res.status(400).json({ error: "Invalid category or author" });
  }

  try {
    const result = await db.run(
      `INSERT INTO articles
        (title, slug, excerpt, content, category_id, author_id, hero_image, published_at, views)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      title,
      slug,
      excerpt,
      content,
      categoryId,
      authorId,
      heroImage,
      publishedAt,
      views
    );
    const article = await db.get(
      `SELECT a.*, c.name as category_name, c.slug as category_slug,
              au.name as author_name, au.avatar as author_avatar
       FROM articles a
       JOIN categories c ON a.category_id = c.id
       JOIN authors au ON a.author_id = au.id
       WHERE a.id = ?`,
      result.lastID
    );
    res.status(201).json({ data: article });
  } catch (error) {
    res.status(400).json({ error: "Article slug already exists" });
  }
});

app.get("/api/articles/:id", async (req, res) => {
  const db = await getDb();
  const article = await db.get(
    `SELECT a.*, c.name as category_name, c.slug as category_slug,
            au.name as author_name, au.avatar as author_avatar
     FROM articles a
     JOIN categories c ON a.category_id = c.id
     JOIN authors au ON a.author_id = au.id
     WHERE a.id = ?`,
    req.params.id
  );

  if (!article) {
    return res.status(404).json({ error: "Article not found" });
  }

  await db.run("UPDATE articles SET views = views + 1 WHERE id = ?", req.params.id);
  article.views += 1;

  res.json({ data: article });
});

app.get("/api/articles/:id/comments", async (req, res) => {
  const db = await getDb();
  const comments = await db.all(
    "SELECT * FROM comments WHERE article_id = ? ORDER BY datetime(created_at) DESC",
    req.params.id
  );
  res.json({ data: comments });
});

app.post("/api/articles/:id/comments", async (req, res) => {
  const db = await getDb();
  const { name, email, body } = req.body;

  if (!name || !email || !body) {
    return res.status(400).json({ error: "Name, email, and body are required" });
  }

  const createdAt = new Date().toISOString();
  const result = await db.run(
    `INSERT INTO comments (article_id, name, email, body, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    req.params.id,
    name.trim(),
    email.trim(),
    body.trim(),
    createdAt
  );

  res.status(201).json({
    data: {
      id: result.lastID,
      article_id: req.params.id,
      name,
      email,
      body,
      created_at: createdAt
    }
  });
});

app.get("/api/search", async (req, res) => {
  const query = req.query.q;
  if (!query) {
    return res.status(400).json({ error: "Query parameter q is required" });
  }
  const db = await getDb();
  const articles = await fetchArticles(db, {
    search: query,
    category: null,
    author: null,
    sort: "latest",
    limit: Math.min(parseInt(req.query.limit || "10", 10), 50),
    offset: parseInt(req.query.offset || "0", 10)
  });
  return res.json({ data: articles });
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

