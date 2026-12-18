import { useEffect, useState } from "react";
import { Link } from "react-router";
import { course, type CourseItem } from "../api";
import heroImg from "../assets/Home2.png";
import "./Home.css";

interface PopularCourse {
  id: number | string;
  title: string;
  totalViews: number;
  theme?: string;
}

type BadgeStyle = {
  backgroundColor: string;
  color: string;
  borderColor: string;
};

const themeBadgeStyles: Record<string, BadgeStyle> = {
  orange: {
    backgroundColor: "#fff3e6",
    color: "#ea580c",
    borderColor: "#fdba74",
  },
  html: {
    backgroundColor: "#fff3e6",
    color: "#ea580c",
    borderColor: "#fdba74",
  },
  github: {
    backgroundColor: "#1f2937",
    color: "#f9fafb",
    borderColor: "#111827",
  },
  dark: {
    backgroundColor: "#1f2937",
    color: "#f9fafb",
    borderColor: "#111827",
  },
  blue: {
    backgroundColor: "#e0f2fe",
    color: "#0284c7",
    borderColor: "#7dd3fc",
  },
  css: {
    backgroundColor: "#e0f2fe",
    color: "#0284c7",
    borderColor: "#7dd3fc",
  },
  yellow: {
    backgroundColor: "#fef9c3",
    color: "#854d0e",
    borderColor: "#fde047",
  },
  js: {
    backgroundColor: "#fef9c3",
    color: "#854d0e",
    borderColor: "#fde047",
  },
  cyan: {
    backgroundColor: "#cffafe",
    color: "#0e7490",
    borderColor: "#67e8f9",
  },
  react: {
    backgroundColor: "#cffafe",
    color: "#0e7490",
    borderColor: "#67e8f9",
  },
  indigo: {
    backgroundColor: "#eef2ff",
    color: "#4338ca",
    borderColor: "#a5b4fc",
  },
  emerald: {
    backgroundColor: "#ecfdf5",
    color: "#047857",
    borderColor: "#6ee7b7",
  },
  slate: {
    backgroundColor: "#f8fafc",
    color: "#334155",
    borderColor: "#cbd5e1",
  },
};

const defaultBadgeStyle: BadgeStyle = {
  backgroundColor: "#f1f5f9",
  color: "#1e293b",
  borderColor: "#cbd5e1",
};

function getCourseBadgeStyle(item: PopularCourse): BadgeStyle {
  const normalizedTheme = item.theme?.trim().toLowerCase();
  if (normalizedTheme && themeBadgeStyles[normalizedTheme]) {
    return themeBadgeStyles[normalizedTheme];
  }

  const title = item.title.toLowerCase();
  if (title.includes("html")) return themeBadgeStyles.orange;
  if (title.includes("css") || title.includes("bootstrap")) {
    return themeBadgeStyles.blue;
  }
  if (title.includes("react")) return themeBadgeStyles.cyan;
  if (
    title.includes("js") ||
    title.includes("javascript") ||
    title.includes("typescript")
  ) {
    return themeBadgeStyles.yellow;
  }
  if (title.includes("github") || title.includes("git")) {
    return themeBadgeStyles.github;
  }
  if (title.includes("sql")) return themeBadgeStyles.slate;

  return defaultBadgeStyle;
}

function readCourseViewsFromStorage(): Record<string, number> {
  try {
    const raw = localStorage.getItem("course_views");
    if (!raw) return {};

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const normalized: Record<string, number> = {};

    for (const [key, value] of Object.entries(parsed)) {
      const num = Number(value);
      normalized[String(key)] = Number.isFinite(num) ? num : 0;
    }

    return normalized;
  } catch {
    return {};
  }
}

function Home() {
  const [coursesList, setCoursesList] = useState<CourseItem[]>([]);
  const [topCourses, setTopCourses] = useState<PopularCourse[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCourses() {
      try {
        const data = await course.getAll(controller.signal);
        if (controller.signal.aborted) return;

        setCoursesList(data);

        const savedViews = readCourseViewsFromStorage();

        const sortedTopFour = [...data]
          .map((item) => ({
            id: item.id,
            title: item.title,
            theme: item.theme,
            totalViews: savedViews[String(item.id)] ?? 0,
          }))
          .sort((a, b) => b.totalViews - a.totalViews)
          .slice(0, 4);

        setTopCourses(sortedTopFour);
      } catch {
        if (controller.signal.aborted) return;
      }
    }

    loadCourses();

    return () => controller.abort();
  }, []);

  const reliablePlusCount = Math.max(0, coursesList.length - 1);

  return (
    <section className="home-page">
      {/* Hero Section */}
      <div className="home-hero">
        <div className="home-hero-text">
          <h1>Master Web Development Today</h1>
          <p>
            Learn React, TypeScript, and modern web technologies with practical,
            hands-on courses designed for real-world developers.
          </p>
          <div className="home-hero-actions">
            <Link to="/courses" className="home-btn-primary">
              Explore Courses →
            </Link>
            <Link to="/about" className="home-btn-secondary">
              Learn More
            </Link>
          </div>
        </div>

        <div className="home-hero-image-wrap">
          <img
            src={heroImg}
            alt="CodeCraft Academy Hero"
            className="home-hero-image"
            loading="eager"
            decoding="sync"
          />
        </div>
      </div>

      {/* Key Highlights */}
      <div className="home-section">
        <h2 className="home-section-title">Key Highlights</h2>
        <div className="home-highlights-grid">
          <div className="home-highlight-card">
            <span className="home-highlight-value">
              {reliablePlusCount}+ Expert Courses
            </span>
            <span className="home-highlight-desc">
              Structured learning paths from basics to advanced
            </span>
          </div>

          <div className="home-highlight-card">
            <span className="home-highlight-value">Interactive Challenges</span>
            <span className="home-highlight-desc">
              Hands-on coding practice inside courses
            </span>
          </div>

          <div className="home-highlight-card">
            <span className="home-highlight-value">Community Support</span>
            <span className="home-highlight-desc">
              Learn and grow with fellow developers
            </span>
          </div>
        </div>
      </div>

      {/* Popular Courses Preview */}
      <div className="home-section">
        <h2 className="home-section-title">Popular Courses Preview</h2>
        <div className="home-popular-bar">
          <div className="home-popular-left">
            {topCourses.map((item) => {
              const style = getCourseBadgeStyle(item);
              return (
                <span
                  key={item.id}
                  className="home-popular-badge"
                  style={style}
                >
                  <span>{item.title}</span>
                  <span className="home-popular-views">
                    • {item.totalViews} views
                  </span>
                </span>
              );
            })}
          </div>

          <Link to="/courses" className="home-view-all">
            View All Courses →
          </Link>
        </div>
      </div>
    </section>
  );
}

export default Home;
