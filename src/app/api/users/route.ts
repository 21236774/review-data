import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { RowDataPacket, ResultSetHeader } from "mysql2/promise";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin)
    return NextResponse.json(
      { success: false, message: "无权限" },
      { status: 403 }
    );

  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id, username, created_at FROM users ORDER BY id"
  );
  return NextResponse.json({ success: true, data: rows });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin)
    return NextResponse.json(
      { success: false, message: "无权限" },
      { status: 403 }
    );

  const { username, password } = await req.json();
  if (!username || !password) {
    return NextResponse.json(
      { success: false, message: "用户名和密码必填" },
      { status: 400 }
    );
  }

  const [existing] = await pool.query(
    "SELECT id FROM users WHERE username = ?",
    [username]
  );
  if (Array.isArray(existing) && existing.length > 0) {
    return NextResponse.json(
      { success: false, message: "用户名已存在" },
      { status: 400 }
    );
  }

  const hashed = await bcrypt.hash(password, 10);
  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO users (username, password) VALUES (?, ?)",
    [username, hashed]
  );
  return NextResponse.json({
    success: true,
    data: { id: result.insertId, username },
  });
}

export async function PUT(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin)
    return NextResponse.json(
      { success: false, message: "无权限" },
      { status: 403 }
    );

  const { id, username, password } = await req.json();
  if (!id || !username) {
    return NextResponse.json(
      { success: false, message: "参数错误" },
      { status: 400 }
    );
  }

  if (password) {
    const hashed = await bcrypt.hash(password, 10);
    await pool.query(
      "UPDATE users SET username = ?, password = ? WHERE id = ?",
      [username, hashed, id]
    );
  } else {
    await pool.query("UPDATE users SET username = ? WHERE id = ?", [
      username,
      id,
    ]);
  }
  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin)
    return NextResponse.json(
      { success: false, message: "无权限" },
      { status: 403 }
    );

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id)
    return NextResponse.json(
      { success: false, message: "ID必填" },
      { status: 400 }
    );

  await pool.query("DELETE FROM users WHERE id = ?", [id]);
  return NextResponse.json({ success: true });
}
