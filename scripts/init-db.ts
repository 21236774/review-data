import mysql from "mysql2/promise";
import * as dotenv from "dotenv";
import * as fs from "fs";

// 加载 .env.local
if (fs.existsSync(".env.local")) {
  dotenv.config({ path: ".env.local" });
}

async function run() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    waitForConnections: true,
    connectionLimit: 5,
    ssl: undefined,
  });

  const conn = await pool.getConnection();
  try {
    console.log("正在创建 trading_notes 表...");
    await conn.query(`
      CREATE TABLE IF NOT EXISTS trading_notes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        visibility ENUM('public', 'private') DEFAULT 'public',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log("trading_notes 表创建成功！");
  } finally {
    conn.release();
    await pool.end();
  }
}

run().catch((e) => {
  console.error("失败：", e.message);
  process.exit(1);
});
