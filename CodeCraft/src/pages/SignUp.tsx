import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import "./SignUp.css";

export const AUTH_CHANGE_EVENT = "codecraft_auth_change";
export const USER_STORAGE_KEY = "codecraft_user";

const API_BASE_URL = "https://localhost:7015";
const DEFAULT_AVATAR = "/default-avatar.png";

type UserRole = "user" | "admin";

interface ApiUser {
  id?: number;
  fullName?: string;
  full_name?: string;
  email: string;
  password?: string | null;
  avatarUrl?: string;
  avatar_url?: string;
  role?: string;
  createdAt?: string;
}

// هذا الشكل يطابق SessionUser داخل Header.tsx حرفياً
interface HeaderSessionUser {
  id?: string | number;
  full_name: string;
  email: string;
  avatar_url: string;
  role: UserRole;
}

function toHeaderSessionUser(
  raw: ApiUser,
  fallbackFullName: string,
  fallbackAvatar: string,
  fallbackRole: UserRole
): HeaderSessionUser {
  const roleValue = (raw.role ?? fallbackRole).toLowerCase() === "admin" ? "admin" : "user";
  return {
    id: raw.id,
    full_name: (raw.full_name ?? raw.fullName ?? fallbackFullName).trim(),
    email: raw.email,
    avatar_url: (raw.avatar_url ?? raw.avatarUrl ?? fallbackAvatar).trim() || DEFAULT_AVATAR,
    role: roleValue,
  };
}

async function createUserInSignUp(payload: {
  fullName: string;
  email: string;
  password: string;
  avatarUrl: string;
  role: UserRole;
}): Promise<HeaderSessionUser> {
  // 1) التحقق من وجود الإيميل مسبقاً (404 يعني غير موجود)
  const checkRes = await fetch(
    `${API_BASE_URL}/api/Users/get-user-by-email?email=${encodeURIComponent(payload.email)}`,
    { method: "GET", headers: { Accept: "application/json" } }
  );

  if (checkRes.ok) {
    throw new Error("هذا البريد الإلكتروني مسجل مسبقاً.");
  }
  if (checkRes.status !== 404) {
    throw new Error(`تعذر التحقق من البريد الإلكتروني (${checkRes.status}).`);
  }

  // 2) إضافة المستخدم الجديد في الـ API
  const response = await fetch(`${API_BASE_URL}/api/Users/create-user`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      id: 0,
      fullName: payload.fullName,
      email: payload.email,
      password: payload.password,
      avatarUrl: payload.avatarUrl,
      role: payload.role,
      createdAt: new Date().toISOString(),
    }),
  });

  const rawText = await response.text();
  let parsed: unknown = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = rawText;
    }
  }

  if (!response.ok) {
    const obj =
      typeof parsed === "object" && parsed !== null
        ? (parsed as { message?: string; inner?: string; title?: string })
        : null;
    const msg =
      obj?.inner ||
      obj?.message ||
      obj?.title ||
      (typeof parsed === "string" ? parsed : "") ||
      `فشل إنشاء الحساب (${response.status}).`;
    throw new Error(msg);
  }

  const created =
    parsed && typeof parsed === "object" && "data" in parsed
      ? (parsed as { data: ApiUser }).data
      : (parsed as ApiUser);

  if (!created || !created.email) {
    throw new Error("لم يتم استلام بيانات المستخدم بعد الإنشاء.");
  }

  return toHeaderSessionUser(created, payload.fullName, payload.avatarUrl, payload.role);
}

export default function SignUp() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const redirectTimerRef = useRef<number | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setError("حجم الصورة كبير جداً، يرجى اختيار صورة أقل من 2 ميجابايت.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result as string);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setError(null);
    setSuccessMessage(null);

    if (!fullName.trim() || !email.trim() || !password.trim()) {
      setError("يرجى ملء جميع الحقول المطلوبة.");
      return;
    }

    if (password !== confirmPassword) {
      setError("كلمتا المرور غير متطابقتين.");
      return;
    }

    if (password.length < 6) {
      setError("يجب أن تكون كلمة المرور 6 أحرف على الأقل.");
      return;
    }

    setLoading(true);

    try {
      // تحديد الدور: أول مستخدم فقط admin والباقي user
      const usersRes = await fetch(`${API_BASE_URL}/api/Users/get-all-users`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      const usersData = usersRes.ok ? await usersRes.json() : [];
      const list = Array.isArray(usersData) ? usersData : usersData?.data ?? [];
      const determinedRole: UserRole = list.length === 0 ? "admin" : "user";

      const avatarToSend = avatarPreview || DEFAULT_AVATAR;

      const sessionUser = await createUserInSignUp({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        avatarUrl: avatarToSend,
        role: determinedRole,
      });

      // الحفظ بنفس المفاتيح التي يقرأها Header.tsx
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(sessionUser));

      // تحديث الهيدر فوراً داخل نفس التبويب
      window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
      window.dispatchEvent(new Event("storage"));

      // إظهار إشعار النجاح لمدة 3 ثوانٍ ثم الانتقال للرئيسية
      setSuccessMessage("تم إنشاء الحساب بنجاح! سيتم تحويلك إلى الصفحة الرئيسية...");
      redirectTimerRef.current = window.setTimeout(() => {
        navigate("/");
      }, 3000);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "حدث خطأ أثناء إنشاء الحساب، يرجى المحاولة لاحقاً.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page-container">
      <div className="signup-card">
        <div className="signup-header">
          <div className="signup-logo">
            <span className="logo-icon">&lt;/&gt;</span>
            <span className="logo-text">
              CodeCraft <strong>Academy</strong>
            </span>
          </div>
          <h1>إنشاء حساب جديد</h1>
          <p className="signup-subtitle">Sign Up</p>
        </div>

        {successMessage && (
          <div
            className="signup-success-toast"
            style={{
              position: "fixed",
              top: "20px",
              right: "20px",
              zIndex: 9999,
              background: "#16a34a",
              color: "#fff",
              padding: "12px 18px",
              borderRadius: "10px",
              boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
              fontWeight: 600,
            }}
          >
            {successMessage}
          </div>
        )}

        {error && <div className="signup-error-alert">{error}</div>}

        <form onSubmit={handleSignUpSubmit} className="signup-form">
          <div className="avatar-upload-section">
            <div className="avatar-preview-box" onClick={handleUploadClick}>
              {avatarPreview ? (
                <img src={avatarPreview} alt="Avatar Preview" className="avatar-img" />
              ) : (
                <div className="avatar-placeholder">
                  <span className="upload-icon">👤</span>
                  <span className="camera-badge">📷</span>
                </div>
              )}
            </div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageChange}
              accept="image/*"
              style={{ display: "none" }}
            />
            <button
              type="button"
              className="upload-btn-trigger"
              onClick={handleUploadClick}
            >
              {avatarPreview ? "تغيير الصورة" : "رفع صورة شخصية"}
            </button>
          </div>

          <div className="form-group">
            <label htmlFor="fullName">الاسم الكامل</label>
            <div className="input-wrapper">
              <span className="input-icon">👤</span>
              <input
                id="fullName"
                type="text"
                placeholder="أدخل اسمك الكامل"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="email">البريد الإلكتروني</label>
            <div className="input-wrapper">
              <span className="input-icon">✉️</span>
              <input
                id="email"
                type="email"
                placeholder="example@codecraft.dev"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">كلمة المرور</label>
            <div className="input-wrapper">
              <span className="input-icon">🔒</span>
              <input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">تأكيد كلمة المرور</label>
            <div className="input-wrapper">
              <span className="input-icon">🔒</span>
              <input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="signup-submit-btn" disabled={loading}>
            {loading ? "جاري إنشاء الحساب..." : "تسجيل الحساب"}
          </button>
        </form>

        <div className="signup-footer">
          <span>لديك حساب بالفعل؟ </span>
          <Link to="/login" className="login-link">
            تسجيل الدخول
          </Link>
        </div>
      </div>
    </div>
  );
}