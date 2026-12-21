import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import Stats from "../components/Courses/Stats";
import Filter from "../components/Courses/Filter";
import Card from "../components/Courses/Card";
import { course as coursesApi, type CourseItem } from "../api";
import "./courses.css";

const USER_STORAGE_KEY = "codecraft_user";
const AUTH_CHANGE_EVENT = "codecraft_auth_change";

interface NormalizedCourse extends CourseItem {
  isSpecial: boolean;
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

function normalizeCourse(item: CourseItem): NormalizedCourse {
  const raw = item as CourseItem & { is_special?: boolean };
  return {
    ...item,
    isSpecial: Boolean(raw.isSpecial ?? raw.is_special ?? false),
  };
}

function Courses() {
  const navigate = useNavigate();
  const [coursesList, setCoursesList] = useState<NormalizedCourse[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [specialOnly, setSpecialOnly] = useState(false);
  const [role, setRole] = useState<string>(() => readRoleFromStorage());

  useEffect(() => {
    const syncRole = () => setRole(readRoleFromStorage());
    syncRole();

    window.addEventListener(AUTH_CHANGE_EVENT, syncRole);
    window.addEventListener("storage", syncRole);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncRole);
      window.removeEventListener("storage", syncRole);
    };
  }, []);

  // بدّلها إلى: const canAddCourse = role === "admin"; بعد انتهاء الاختبار
  const canAddCourse = role === "admin";

  useEffect(() => {
    document.title = search === "" ? "Courses" : `Searching For ${search}`;
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCourses() {
      try {
        const data = await coursesApi.getAll(controller.signal);
        if (controller.signal.aborted) return;
        setCoursesList(data.map(normalizeCourse));
      } catch {
        if (controller.signal.aborted) return;
      }
    }

    loadCourses();

    return () => controller.abort();
  }, []);

  const allFilteredCourses = coursesList.filter((courseItem) => {
    if (!courseItem.title.toLowerCase().includes(search.toLowerCase()))
      return false;

    if (typeFilter === "free" && courseItem.price !== 0) return false;

    if (typeFilter === "paid" && courseItem.price === 0) return false;

    if (specialOnly && !courseItem.isSpecial) return false;

    return true;
  });

  const handleOpenEdit = (courseItem: NormalizedCourse) => {
    navigate(`/addnewcourse/${courseItem.id}`, {
      state: {
        mode: "edit",
        courseId: courseItem.id,
        course: courseItem,
      },
    });
  };

  return (
    <>
      <Stats courses={allFilteredCourses} />
      <Filter
        search={search}
        setSearch={setSearch}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        specialOnly={specialOnly}
        setSpecialOnly={setSpecialOnly}
      />

      {canAddCourse && (
        <button
          type="button"
          className="course-add-banner-btn"
          onClick={() =>
            navigate("/addnewcourse", {
              state: { mode: "create" },
            })
          }
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            width: "100%",
            margin: "0 0 18px",
            padding: "16px 20px",
            borderRadius: "18px",
            border: "1.5px solid rgba(255, 255, 255, 0.35)",
            background:
              "linear-gradient(135deg, #6366f1 0%, #7c3aed 55%, #4f46e5 100%)",
            color: "#ffffff",
            cursor: "pointer",
            boxShadow: "0 10px 24px rgba(79, 70, 229, 0.32)",
            textAlign: "left",
            transition:
              "transform 0.18s ease, box-shadow 0.18s ease, filter 0.18s ease",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "12px" }}>
            <span
              aria-hidden="true"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: "30px",
                height: "30px",
                borderRadius: "999px",
                background: "rgba(255, 255, 255, 0.18)",
                fontSize: "20px",
                fontWeight: 700,
                lineHeight: 1,
              }}
            >
              +
            </span>
            <span style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
              <strong style={{ fontSize: "15px", fontWeight: 700 }}>
                Add New Course / إضافة كورس جديد
              </strong>
            </span>
          </span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 14px",
              borderRadius: "999px",
              background: "rgba(255, 255, 255, 0.18)",
              fontSize: "13px",
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
          >
            <span>⚙</span>
            <span>{role === "admin" ? "admin" : "Admin Panel"}</span>
          </span>
        </button>
      )}

      <div className="courses" id="courses">
        {allFilteredCourses.map((courseItem) => (
          <Card
            key={courseItem.id}
            {...courseItem}
            onEdit={() => handleOpenEdit(courseItem)}
          />
        ))}
      </div>
    </>
  );
}

export default Courses;