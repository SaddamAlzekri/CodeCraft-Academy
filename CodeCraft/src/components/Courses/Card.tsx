import { useEffect, useState } from "react";
import { Link } from "react-router";

const COURSE_VIEWS_KEY = "course_views";
const USER_STORAGE_KEY = "codecraft_user";
const AUTH_CHANGE_EVENT = "codecraft_auth_change";

interface CardProps {
  id: string | number;
  title: string;
  lessons?: number;
  price?: number;
  challenges?: string;
  isSpecial?: boolean;
  description?: string;
  level?: string;
  category?: string;
  theme?: string;
  userRole?: string;
  onEdit?: (id: string | number) => void;
}

function readRoleFromStorage(): string {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return "";
    const parsed = JSON.parse(raw);
    const source =
      parsed?.user && typeof parsed.user === "object"
        ? parsed.user
        : parsed?.data && typeof parsed.data === "object"
        ? parsed.data
        : parsed;

    return String(source?.role ?? source?.Role ?? "").toLowerCase().trim();
  } catch {
    return "";
  }
}

function incrementCourseViews(courseId: string | number) {
  const key = String(courseId);

  try {
    const raw = localStorage.getItem(COURSE_VIEWS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const viewsMap: Record<string, number> =
      parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : {};

    viewsMap[key] = (Number(viewsMap[key]) || 0) + 1;
    localStorage.setItem(COURSE_VIEWS_KEY, JSON.stringify(viewsMap));
  } catch {
    // تجاهل أخطاء التخزين أو JSON التالف
  }
}

function Card({
  id,
  title,
  lessons,
  price = 0,
  challenges,
  isSpecial = false,
  description,
  level = "Beginner",
  category = "Programming",
  theme = "ocean",
  userRole,
  onEdit,
}: CardProps) {
  const [role, setRole] = useState<string>(() =>
    (userRole ?? readRoleFromStorage()).toLowerCase().trim()
  );

  useEffect(() => {
    if (userRole !== undefined) {
      setRole(String(userRole).toLowerCase().trim());
      return;
    }

    const syncRole = () => setRole(readRoleFromStorage());
    syncRole();

    window.addEventListener(AUTH_CHANGE_EVENT, syncRole);
    window.addEventListener("storage", syncRole);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncRole);
      window.removeEventListener("storage", syncRole);
    };
  }, [userRole]);

  const canEdit = role === "admin";

  return (
    <article
      className="course-card"
      id={`card-${id}`}
      data-theme={theme}
    >
      <style>{`
        .course-edit-btn {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 38px;
          height: 38px;
          border-radius: 999px;
          border: 1.5px solid rgba(255, 255, 255, 0.72);
          background: linear-gradient(135deg, #6366f1 0%, #7c3aed 100%);
          color: #ffffff;
          cursor: pointer;
          box-shadow: 0 6px 18px rgba(79, 70, 229, 0.42);
          transition: transform 0.18s ease, box-shadow 0.18s ease, filter 0.18s ease;
          flex-shrink: 0;
        }
        .course-edit-btn:hover {
          transform: translateY(-1px) scale(1.05);
          box-shadow: 0 10px 22px rgba(99, 102, 241, 0.55);
          filter: brightness(1.06);
        }
        .course-edit-btn:active {
          transform: scale(0.95);
        }
        .course-edit-btn svg {
          width: 17px;
          height: 17px;
          stroke: currentColor;
          fill: none;
          stroke-width: 2.1;
          stroke-linecap: round;
          stroke-linejoin: round;
        }
      `}</style>

      {/* Hero Section */}
      <div className="course-card-hero">
        <div className="course-card-glow" />

        <div className="course-card-top">
          <span className="course-category">
            <span className="category-icon">⌘</span>
            {category}
          </span>

          {isSpecial && (
            <span className="special">
              <span>★</span> Special
            </span>
          )}

          {canEdit && (
            <button
              type="button"
              className="course-edit-btn"
              aria-label={`تعديل الكورس ${title}`}
              title="تعديل / Edit"
              onClick={(e) => {
                e.stopPropagation();
                onEdit?.(id);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </button>
          )}
        </div>

        <div className="course-hero-content">
          <div className="course-title-area">
            <span className="course-id">COURSE #{id}</span>

            <h2 className="course-title">
              {title}
            </h2>

            <p className="course-tagline">
              Learn <span>•</span> Practice <span>•</span> Build
            </p>

            <p className="course-description">
              {description}
            </p>
          </div>

          <div className="course-visual" aria-hidden="true">
            <div className="visual-orbit orbit-one" />
            <div className="visual-orbit orbit-two" />

            <div className="visual-code-window">
              <div className="visual-window-dots">
                <i />
                <i />
                <i />
              </div>

              <span className="visual-code-symbol">
                {"</>"}
              </span>

              <div className="visual-code-lines">
                <i />
                <i />
                <i />
              </div>
            </div>

            <div className="visual-main-icon">
              {"</>"}
            </div>
          </div>
        </div>

        <div className="hero-decoration decoration-one" />
        <div className="hero-decoration decoration-two" />
      </div>

      {/* Course Information */}
      <div className="course-card-body">
        <div className="course-stats">
          <div className="course-stat lessons-stat">
            <span className="stat-icon">▶</span>
            <strong>
              {lessons === undefined ? "—" : lessons}
            </strong>
            <span className="stat-label">Lessons</span>
          </div>

          <div className="course-stat challenges-stat">
            <span className="stat-icon">🏆</span>
            <strong className="challenge-value">
              {challenges === "Yes" ? "Available" : "No"}
            </strong>
            <span className="stat-label">Challenges</span>
          </div>

          <div className="course-stat price-stat">
            <span className="stat-icon">◆</span>
            <strong>
              {price === 0 ? "Free" : `${price} EGP`}
            </strong>
            <span className="stat-label">Course Price</span>
          </div>
        </div>

        {/* Footer */}
        <div className="course-card-footer">
          <div className="course-level">
            <span className="level-dot" />
            <span>{level}</span>
            <span className="level-label">Level</span>
          </div>

          <Link
            to={`/courses/${id}`}
            className="description-toggle"
            onClick={() => incrementCourseViews(id)}
          >
            <span>View Course</span>
            <span className="view-arrow">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

export default Card;