import React, { useState } from "react";
import { Link, useNavigate } from "react-router";
import { users } from "../api/users"; // تأكد من مطابقة مسار ملف users.tsx لديك
import "./Login.css";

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

    if (!email.trim() || !password.trim()) {
      setError("يرجى إدخال البريد الإلكتروني وكلمة المرور.");
      return;
    }

    setLoading(true);

    try {
      const authenticatedUser = await users.login({
        email: email.trim().toLowerCase(),
        password,
      });

      if (!authenticatedUser) {
        setError("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
        return;
      }

      // حفظ بيانات الجلسة في localStorage
      localStorage.setItem("codecraft_user", JSON.stringify(authenticatedUser));
      
      // إطلاق حدث storage لتحديث الهيدر فوراً في نفس الصفحة
      window.dispatchEvent(new Event("storage"));

      // التوجيه إلى الصفحة الرئيسية
      navigate("/");
    } catch (err: any) {
      setError(err.message || "تعذر تسجيل الدخول، يرجى المحاولة لاحقاً.");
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
