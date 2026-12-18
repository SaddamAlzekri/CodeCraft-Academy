import { useEffect, useState, type CSSProperties } from "react";
import { Link, useParams } from "react-router";
import { course as coursesApi, type CourseItem } from "../api";
import "./course-details.css";
import "./courses.css";

const THEME_MAP: Record<
  string,
  {
    primary: string;
    secondary: string;
    dark: string;
    light: string;
    soft: string;
    glow: string;
    text: string;
  }
> = {
  ocean: {
    primary: "#087cff",
    secondary: "#04d8ed",
    dark: "#061638",
    light: "#e7f3ff",
    soft: "#d8eaff",
    glow: "rgb(0 132 255 / 35%)",
    text: "#10336d",
  },
  violet: {
    primary: "#842cff",
    secondary: "#d946ef",
    dark: "#200c46",
    light: "#f2eaff",
    soft: "#e8d9ff",
    glow: "rgb(168 85 247 / 35%)",
    text: "#54218f",
  },
  emerald: {
    primary: "#059669",
    secondary: "#34d399",
    dark: "#052e2b",
    light: "#e4fff3",
    soft: "#c9f7e5",
    glow: "rgb(16 185 129 / 35%)",
    text: "#075c45",
  },
  sunset: {
    primary: "#f97316",
    secondary: "#facc15",
    dark: "#431407",
    light: "#fff2e6",
    soft: "#ffe1c4",
    glow: "rgb(249 115 22 / 35%)",
    text: "#9a3412",
  },
  ruby: {
    primary: "#e11d48",
    secondary: "#fb7185",
    dark: "#3f0718",
    light: "#fff0f3",
    soft: "#ffdce5",
    glow: "rgb(225 29 72 / 35%)",
    text: "#9f1239",
  },
  cyan: {
    primary: "#0891b2",
    secondary: "#22d3ee",
    dark: "#083344",
    light: "#e5fbff",
    soft: "#c9f5fc",
    glow: "rgb(6 182 212 / 35%)",
    text: "#155e75",
  },
  midnight: {
    primary: "#64748b",
    secondary: "#38bdf8",
    dark: "#111827",
    light: "#edf2fa",
    soft: "#dce6f5",
    glow: "rgb(100 116 139 / 35%)",
    text: "#1e293b",
  },
};

interface NormalizedCourseDetails extends CourseItem {
  isSpecial: boolean;
}

function normalizeCourse(item: CourseItem): NormalizedCourseDetails {
  const raw = item as CourseItem & { is_special?: boolean };
  return {
    ...item,
    isSpecial: Boolean(raw.isSpecial ?? raw.is_special ?? false),
  };
}

function CourseDetails() {
  const { id } = useParams();

  const [currentCourse, setCurrentCourse] =
    useState<NormalizedCourseDetails | null>(null);
  const [allCourses, setAllCourses] = useState<NormalizedCourseDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) {
      setCurrentCourse(null);
      setNotFound(true);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadCourseDetails() {
      setLoading(true);
      setNotFound(false);

      try {
        const [courseData, listData] = await Promise.all([
          coursesApi.getById(id as string, controller.signal),
          coursesApi.getAll(controller.signal),
        ]);

        if (controller.signal.aborted) return;

        setCurrentCourse(normalizeCourse(courseData));
        setAllCourses(listData.map(normalizeCourse));
      } catch {
        if (controller.signal.aborted) return;
        setCurrentCourse(null);
        setNotFound(true);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadCourseDetails();

    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <div className="course-details-empty">
        <h1>Loading Course...</h1>
      </div>
    );
  }

  if (notFound || !currentCourse) {
    return (
      <div className="course-details-empty">
        <h1>Course Not Found</h1>
        <p>The Course You Are Looking For Is Not Found</p>
        <Link to="/courses">Back To Courses</Link>
      </div>
    );
  }

  const courseIndex = allCourses.findIndex(
    (item) => String(item.id) === String(currentCourse.id)
  );
  const prevCourse = courseIndex > 0 ? allCourses[courseIndex - 1] : undefined;
  const nextCourse =
    courseIndex >= 0 && courseIndex < allCourses.length - 1
      ? allCourses[courseIndex + 1]
      : undefined;

  const {
    title,
    description,
    lessons,
    price,
    level,
    requirements,
    challenges,
    isSpecial,
    theme = "ocean",
  } = currentCourse;

  const activeTheme = THEME_MAP[theme] ?? THEME_MAP.ocean;

  const themeStyle = {
    "--theme-primary": activeTheme.primary,
    "--theme-secondary": activeTheme.secondary,
    "--theme-dark": activeTheme.dark,
    "--theme-light": activeTheme.light,
    "--theme-soft": activeTheme.soft,
    "--theme-glow": activeTheme.glow,
    "--theme-text": activeTheme.text,
  } as CSSProperties;

  return (
    <article className="course-details" data-theme={theme} style={themeStyle}>
      <div className="course-details-header">
        <div className="course-details-badges">
          <span className="course-details-level">{level}</span>
          {isSpecial && (
            <span className="course-details-special">Special Course</span>
          )}
        </div>

        <h1>{title}</h1>
        <p className="course-details-description">{description}</p>
      </div>

      <div className="course-details-body">
        <div className="course-details-stats">
          <div className="course-details-stat">
            <span>Lessons</span>
            <strong>{lessons === undefined ? "Not Available" : lessons}</strong>
          </div>

          <div className="course-details-stat">
            <span>Price</span>
            <strong>{price === 0 ? "Free" : `${price} EGP`}</strong>
          </div>

          <div className="course-details-stat">
            <span>Challenges</span>
            <strong>{challenges === "Yes" ? "Included" : "Not Included"}</strong>
          </div>
        </div>

        <section className="course-details-requirements">
          <h2>Before You Start</h2>
          <p>{requirements}</p>
        </section>
      </div>

      <nav className="course-navigation" aria-label="Course Navigation">
        {prevCourse ? (
          <Link
            className="course-navigation-link course-navigation-prev"
            to={`/courses/${prevCourse.id}`}
          >
            <span>Previous Course</span>
            <strong>{prevCourse.title}</strong>
          </Link>
        ) : (
          <span className="course-navigation-disabled course-navigation-prev">
            No Previous Course
          </span>
        )}

        {nextCourse ? (
          <Link
            className="course-navigation-link course-navigation-next"
            to={`/courses/${nextCourse.id}`}
          >
            <span>Next Course</span>
            <strong>{nextCourse.title}</strong>
          </Link>
        ) : (
          <span className="course-navigation-disabled course-navigation-next">
            No Next Course
          </span>
        )}
      </nav>
    </article>
  );
}

export default CourseDetails;
