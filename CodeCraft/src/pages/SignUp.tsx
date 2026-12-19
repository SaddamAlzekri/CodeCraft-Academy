import React, { useState, useRef } from "react";
import { Link, useNavigate } from "react-router";
import { users } from "../api/users";
import "./SignUp.css";

export const AUTH_CHANGE_EVENT = "codecraft_auth_change";
export const USER_STORAGE_KEY = "codecraft_user";

export default function SignUp() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    setError(null);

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
      const allUsers = await users.getAll();
      const determinedRole = allUsers.length === 0 ? "admin" : "user";

      const newUser = await users.create({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password_hash: password,
        avatar_url: avatarPreview || "/default-avatar.png",
        role: determinedRole,
      });

      if (!newUser || !newUser.email) {
        throw new Error("لم يتم استلام بيانات المستخدم بعد الإنشاء.");
      }

      // حفظ بيانات الجلسة (بدون password_hash) في localStorage
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser));

      // إشعار الهيدر والمكونات الأخرى فوراً داخل نفس التبويب
      window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
      window.dispatchEvent(new Event("storage"));

      navigate("/");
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
