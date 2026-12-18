import { useEffect, useState } from "react";
import { Link } from "react-router";
import { course, type CourseItem } from "../api";
import heroImg from "../assets/Home2.png";
import "./Home.css";

interface PopularCourse {
  id: number;
  title: string;
  totalViews: number;
}

// تنسيقات ألوان مخصصة حسب اسم الكورس
const courseBadgeStyles: Record<
  string,
  { backgroundColor: string; color: string; borderColor: string }
> = {
  HTML: {
    backgroundColor: "#fff3e6",
    color: "#ea580c",
    borderColor: "#fdba74",
  },
  GitHub: {
    backgroundColor: "#1f2937",
    color: "#f9fafb",
    borderColor: "#111827",
  },
  CSS: {
    backgroundColor: "#e0f2fe",
    color: "#0284c7",
    borderColor: "#7dd3fc",
  },
  JS: {
    backgroundColor: "#fef9c3",
    color: "#854d0e",
    borderColor: "#fde047",
  },
  React: {
    backgroundColor: "#cffafe",
    color: "#0e7490",
    borderColor: "#67e8f9",
  },
};

const defaultBadgeStyle = {
  backgroundColor: "#f1f5f9",
  color: "#1e293b",
  borderColor: "#cbd5e1",
};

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

        const savedViews: Record<string, number> = JSON.parse(
          localStorage.getItem("course_views") || "{}"
        );

        const sortedTopFour = [...data]
          .map((item) => ({
            id: item.id,
            title: item.title,
            totalViews:
              (item.ViewCount ?? item.viewCount ?? 0) +
              (savedViews[item.id] || 0),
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
              const style = courseBadgeStyles[item.title] || defaultBadgeStyle;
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
