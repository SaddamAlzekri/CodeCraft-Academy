import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import Navbar from "./Navbar";

type UserRole = "user" | "admin";

interface SessionUser {
  id?: string | number | null;
  full_name?: string;
  email?: string;
  avatar_url?: string;
  role?: UserRole;
}

const USER_STORAGE_KEY = "codecraft_user";
const AUTH_CHANGE_EVENT = "codecraft_auth_change";
const DEFAULT_AVATAR_URL = "/default-avatar.png";
const DEFAULT_USER_NAME = "Default User";
const DEFAULT_USER_ROLE: UserRole = "user";

const DEFAULT_SESSION_USER: SessionUser = {
  id: null,
  full_name: DEFAULT_USER_NAME,
  avatar_url: DEFAULT_AVATAR_URL,
  role: DEFAULT_USER_ROLE,
};

function readStoredUser(): SessionUser {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return DEFAULT_SESSION_USER;
    const parsed = JSON.parse(raw) as SessionUser;
    if (!parsed || typeof parsed !== "object") return DEFAULT_SESSION_USER;
    return {
      ...DEFAULT_SESSION_USER,
      ...parsed,
    };
  } catch {
    return DEFAULT_SESSION_USER;
  }
}

function Header() {
  const { pathname } = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [sessionUser, setSessionUser] = useState<SessionUser>(() =>
    readStoredUser()
  );
  const [avatarError, setAvatarError] = useState(false);

  const user = {
    name: sessionUser.full_name?.trim() || DEFAULT_USER_NAME,
    avatar: sessionUser.avatar_url?.trim() || DEFAULT_AVATAR_URL,
    role: (sessionUser.role === "admin" ? "admin" : "user") as UserRole,
  };

  useEffect(() => {
    setSessionUser(readStoredUser());
    setAvatarError(false);
  }, [pathname]);

  useEffect(() => {
    const syncUser = () => {
      setSessionUser(readStoredUser());
      setAvatarError(false);
    };
    window.addEventListener("storage", syncUser);
    window.addEventListener(AUTH_CHANGE_EVENT, syncUser);
    return () => {
      window.removeEventListener("storage", syncUser);
      window.removeEventListener(AUTH_CHANGE_EVENT, syncUser);
    };
  }, []);

  const closeMenu = () => {
    setMenuOpen(false);
    setProfileOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(DEFAULT_SESSION_USER));
    setSessionUser(DEFAULT_SESSION_USER);
    setAvatarError(false);
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  };

  const renderAvatar = (variant: "desktop" | "mobile") => {
    if (user.avatar && !avatarError) {
      return (
        <img
          className={variant === "mobile" ? "mobile-avatar-img" : undefined}
          src={user.avatar}
          alt={user.name}
          onError={() => setAvatarError(true)}
        />
      );
    }
    return <span className="avatar-placeholder">{user.name.charAt(0)}</span>;
  };

  return (
    <header className="site-header">
      {/* Top Header */}
      <div className="header-main">
        <Link to="/" className="site-logo" onClick={closeMenu}>
          <span className="logo-icon">&lt;/&gt;</span>
          <span className="logo-text">
            CodeCraft <strong>Academy</strong>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="desktop-navigation">
          <Navbar />

          <div className="header-auth">
            <Link to="/login" className="login-btn">
              Login
            </Link>

            <Link to="/signup" className="signup-btn">
              Sign Up
            </Link>
          </div>

          <div className="desktop-profile">
            <button
              className="profile-trigger"
              onClick={() => setProfileOpen(!profileOpen)}
              aria-expanded={profileOpen}
            >
              {renderAvatar("desktop")}
              <span className="header-user-name">{user.name}</span>
              <span className="header-user-role">
                {user.role === "admin" ? "Admin" : "User"}
              </span>
              <span className="online-indicator" />
              <span className="profile-arrow">⌄</span>
            </button>

            {profileOpen && (
              <div className="profile-dropdown">
                <Link to="/profile">My Profile</Link>
                <Link to="/my-courses">My Courses</Link>
                <Link to="/settings">Settings</Link>
                <button className="logout-btn" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Menu Button */}
        <button
          className={`mobile-menu-btn ${menuOpen ? "open" : ""}`}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      {/* Mobile Navigation Panel */}
      <div className={`mobile-menu ${menuOpen ? "show" : ""}`}>
        <Navbar onNavigate={closeMenu} />

        <div className="mobile-profile">
          <div className="mobile-user-info">
            {renderAvatar("mobile")}

            <div>
              <strong>{user.name}</strong>
              <span>{user.role === "admin" ? "Admin" : "User"}</span>
            </div>
          </div>

          <div className="mobile-profile-links">
            <Link to="/profile" onClick={closeMenu}>
              My Profile
            </Link>

            <Link to="/my-courses" onClick={closeMenu}>
              My Courses
            </Link>

            <Link to="/settings" onClick={closeMenu}>
              Settings
            </Link>

            <button className="logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>

        <div className="mobile-auth">
          <Link to="/login" onClick={closeMenu}>
            Login
          </Link>

          <Link to="/signup" onClick={closeMenu}>
            Sign Up
          </Link>
        </div>
      </div>
    </header>
  );
}

export default Header;