import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";

// ========== 在这里修改配置 ==========
const NEW_USERNAME: string = "admin"; // 改成你想要的用户名
const NEW_PASSWORD: string = "xdd2123"; // 改成你想要的密码
const DELETE_TEST = true; // true=删除test账号，false=保留
// ===================================

const DB_CONFIG = {
  host: "mysql6.sqlpub.com",
  port: 3311,
  database: "gfhfshsdf_dsyr",
  user: "dcyd_xdd",
  password: "BDD5Z9QubuKvUHcK",
};

async function main() {
  const conn = await mysql.createConnection(DB_CONFIG);
  try {
    // 添加新账号
    if (NEW_USERNAME && NEW_PASSWORD && NEW_USERNAME !== "你的用户名") {
      const hashed = await bcrypt.hash(NEW_PASSWORD, 10);
      await conn.query(
        "INSERT INTO users (username, password) VALUES (?, ?) ON DUPLICATE KEY UPDATE password = ?",
        [NEW_USERNAME, hashed, hashed]
      );
      console.log(`✅ 账号 [${NEW_USERNAME}] 已添加/更新`);
    } else {
      console.log("⚠️ 请先在文件里修改 NEW_USERNAME 和 NEW_PASSWORD");
    }

    // 删除test账号
    if (DELETE_TEST) {
      await conn.query("DELETE FROM users WHERE username = ?", ["test"]);
      console.log("✅ test 账号已删除");
    }

    // 列出当前所有账号
    const [rows] = await conn.query<mysql.RowDataPacket[]>(
      "SELECT id, username, created_at FROM users"
    );
    console.log("\n当前账号列表：");
    for (const row of rows) {
      console.log(`  - ${row.username} (创建于 ${row.created_at})`);
    }
  } catch (err) {
    console.error("❌ 错误:", (err as Error).message);
  } finally {
    await conn.end();
  }
}

main();
