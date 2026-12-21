import React, { useState } from "react";
import { Link, useNavigate } from "react-router";
import "./Login.css";

const AUTH_CHANGE_EVENT = "codecraft_auth_change";
const USER_STORAGE_KEY = "codecraft_user";
const DEFAULT_AVATAR = "/default-avatar.png";

const API_BASE_URL =
  (import.meta as any).env?.VITE_API_BASE_URL || "https://localhost:7015";

type UserRole = "user" | "admin";

type LoginUserPayload = {
  id?: number | string;
  Id?: number | string;
  fullName?: string;
  FullName?: string;
  full_name?: string;
  name?: string;
  email?: string;
  Email?: string;
  role?: string;
  Role?: string;
  avatarUrl?: string;
  AvatarUrl?: string;
  avatar_url?: string;
  avatar?: string;
  [key: string]: unknown;
};

interface HeaderSessionUser {
  id?: string | number;
  full_name: string;
  email: string;
  avatar_url: string;
  role: UserRole;
}

function normalizeToHeaderSession(raw: any): HeaderSessionUser | null {
  if (!raw || typeof raw !== "object") return null;

  const source: LoginUserPayload =
    raw.user && typeof raw.user === "object"
      ? raw.user
      : raw.data && typeof raw.data === "object"
      ? raw.data
      : raw;

  const id = source.id ?? source.Id;
  const email = String(source.email ?? source.Email ?? "").trim();
  const fullName = String(
    source.full_name ?? source.fullName ?? source.FullName ?? source.name ?? ""
  ).trim();

  if (!email && !fullName && (id === undefined || id === null)) {
    return null;
  }

  const rawAvatar = String(
    source.avatar_url ??
      source.avatarUrl ??
      source.AvatarUrl ??
      source.avatar ??
      ""
  ).trim();

  const roleValue: UserRole =
    String(source.role ?? source.Role ?? "user").toLowerCase() === "admin"
      ? "admin"
      : "user";

  return {
    id: id ?? undefined,
    full_name: fullName,
    email,
    avatar_url: rawAvatar || DEFAULT_AVATAR,
    role: roleValue,
  };
}

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password.trim()) {
      setError("يرجى إدخال البريد الإلكتروني وكلمة المرور.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/Users/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/plain",
        },
        body: JSON.stringify({
          email: normalizedEmail,
          password,
        }),
      });

      const rawText = await response.text();
      let parsedBody: any = null;
      if (rawText) {
        try {
          parsedBody = JSON.parse(rawText);
        } catch {
          parsedBody = { message: rawText };
        }
      }

      if (!response.ok) {
        const serverMessage =
          parsedBody?.message ||
          parsedBody?.title ||
          "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
        setError(serverMessage);
        return;
      }

      const sessionUser = normalizeToHeaderSession(parsedBody);
      if (!sessionUser) {
        setError("تعذر قراءة بيانات المستخدم من الخادم.");
        return;
      }

      // استبدال بيانات المستخدم القديمة بالكامل ببيانات المستخدم الجديد
      localStorage.removeItem(USER_STORAGE_KEY);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(sessionUser));

      // تحديث الهيدر فوراً داخل نفس التبويب
      window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
      window.dispatchEvent(new Event("storage"));

      // لا يتم التحويل إلا بعد نجاح التحقق وحفظ المستخدم الجديد
      navigate("/", { replace: true });
    } catch (err: any) {
      if (err?.name === "TypeError") {
        setError(
          "تعذر الاتصال بالخادم. تأكد من تشغيل السيرفر على المنفذ الصحيح، وشهادة HTTPS، وإعدادات CORS."
        );
      } else {
        setError(err?.message || "تعذر تسجيل الدخول، يرجى المحاولة لاحقاً.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-container">
      <div className="login-card">
        {/* شارة الأكاديمية بالأعلى */}
        <div className="login-badge-container">
          <div className="login-brand-badge">
            <span className="badge-icon">&lt;/&gt;</span>
            <span className="badge-text">
              CodeCraft <strong>Academy</strong>
            </span>
          </div>
        </div>

        {/* عنوان الصفحة */}
        <div className="login-heading-section">
          <h1>تسجيل الدخول</h1>
          <p className="login-sub">Login</p>
        </div>

        {/* تنبيه الخطأ */}
        {error && <div className="login-alert-danger">{error}</div>}

        <form onSubmit={handleSubmit} className="login-form">
          {/* حقل البريد الإلكتروني */}
          <div className="form-group">
            <label htmlFor="email">البريد الإلكتروني</label>
            <div className="input-wrapper">
              <input
                id="email"
                type="email"
                placeholder="example@codecraft.dev"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
              <span className="input-icon">✉️</span>
            </div>
          </div>

          {/* حقل كلمة المرور */}
          <div className="form-group">
            <label htmlFor="password">كلمة المرور</label>
            <div className="input-wrapper">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <span className="input-icon">🔒</span>
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          {/* رابط نسيت كلمة المرور */}
          <div className="forgot-password-link">
            <Link to="/forgot-password">نسيت كلمة المرور؟</Link>
          </div>

          {/* زر تسجيل الدخول */}
          <button type="submit" className="login-btn-submit" disabled={loading}>
            {loading ? "جاري التحقق..." : "تسجيل الدخول"}
          </button>
        </form>

        {/* التذييل */}
        <div className="login-card-footer">
          <span>ليس لديك حساب؟ </span>
          <Link to="/signup" className="signup-link-btn">
            إنشاء حساب جديد
          </Link>
        </div>
      </div>
    </div>
  );
}