import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import pool from "@/lib/db";
import { signToken } from "@/lib/auth";
import { cookies } from "next/headers";
import { RowDataPacket } from "mysql2/promise";

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();
    if (!username || !password) {
      return NextResponse.json(
        { success: false, message: "用户名和密码必填" },
        { status: 400 }
      );
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT id, password FROM users WHERE username = ?",
      [username]
    );
    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "用户名或密码错误" },
        { status: 400 }
      );
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return NextResponse.json(
        { success: false, message: "用户名或密码错误" },
        { status: 400 }
      );
    }

    const token = signToken({ userId: user.id, username });
    const cookieStore = await cookies();
    cookieStore.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return NextResponse.json({ success: true, message: "登录成功", token });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "登录失败";
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
