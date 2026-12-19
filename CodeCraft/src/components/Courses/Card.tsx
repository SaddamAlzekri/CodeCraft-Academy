import { Link } from "react-router";

const COURSE_VIEWS_KEY = "course_views";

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
}) {
  return (
    <article
      className="course-card"
      id={`card-${id}`}
      data-theme={theme}
    >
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
