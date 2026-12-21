import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import "./AddNewCourse.css";

export enum CourseFormMode {
  Create = "create",
  Edit = "edit",
}

export interface CoursePayload {
  id?: number;
  title: string;
  lessons: number;
  price: number;
  challenges: "Yes" | "No";
  isSpecial: boolean;
  description: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  requirements: string;
  category: string;
  theme: string;
  downloadUrl: string;
  createdBy?: number;
}

interface AddCourseNavigationState {
  mode?: CourseFormMode;
  courseId?: number;
  course?: Partial<CoursePayload>;
}

interface AddCourseProps {
  mode?: CourseFormMode;
  courseId?: number;
  initialCourse?: Partial<CoursePayload>;
  onSuccess?: (course: CoursePayload) => void;
}

const API_BASE_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env
    ?.VITE_API_BASE_URL || "https://localhost:7015";

const THEME_OPTIONS = [
  { id: "ocean", label: "Ocean", icon: "🌊", active: true },
  { id: "violet", label: "Violet", icon: "💎" },
  { id: "emerald", label: "Emerald", icon: "🍃" },
  { id: "sunset", label: "Sunset", icon: "☀️" },
  { id: "ruby", label: "Ruby", icon: "♦️" },
  { id: "cyan", label: "Cyan", icon: "💧" },
  { id: "midnight", label: "Midnight", icon: "🌙" },
] as const;

const LEVEL_OPTIONS: Array<{
  value: "Beginner" | "Intermediate" | "Advanced";
  label: string;
}> = [
  { value: "Beginner", label: "Beginner" },
  { value: "Intermediate", label: "Intermediate" },
  { value: "Advanced", label: "Advanced" },
];

const CATEGORY_OPTIONS = [
  "Programming",
  "Frontend",
  "Backend",
  "Database",
  "DevOps",
  "UI/UX",
];

const INITIAL_FORM: CoursePayload = {
  title: "",
  lessons: 0,
  price: 0,
  challenges: "Yes",
  isSpecial: false,
  description: "",
  level: "Beginner",
  requirements: "",
  category: "Programming",
  theme: "ocean",
  downloadUrl: "",
};

function readStoredUserId(): number | undefined {
  try {
    const raw = localStorage.getItem("codecraft_user");
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    const source = parsed?.user ?? parsed?.data ?? parsed;
    const id = Number(source?.id ?? source?.Id);
    return Number.isFinite(id) && id > 0 ? id : undefined;
  } catch {
    return undefined;
  }
}

export default function AddCourse({
  mode: propMode,
  courseId: propCourseId,
  initialCourse,
  onSuccess,
}: AddCourseProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as AddCourseNavigationState | null) ?? null;

  const activeMode: CourseFormMode = useMemo(() => {
    const candidate = propMode ?? navState?.mode;
    return candidate === CourseFormMode.Edit
      ? CourseFormMode.Edit
      : CourseFormMode.Create;
  }, [propMode, navState?.mode]);

  const isEditMode = activeMode === CourseFormMode.Edit;
  const targetCourseId =
    propCourseId ?? navState?.courseId ?? initialCourse?.id ?? navState?.course?.id;

  const mergedInitial = useMemo<CoursePayload>(() => {
    const source = initialCourse ?? navState?.course;
    if (!isEditMode || !source) return INITIAL_FORM;

    const normalizedChallenges: "Yes" | "No" =
      source.challenges === "No" ? "No" : "Yes";

    return {
      ...INITIAL_FORM,
      ...source,
      challenges: normalizedChallenges,
      level:
        source.level === "Intermediate" || source.level === "Advanced"
          ? source.level
          : "Beginner",
      theme: source.theme || "ocean",
      category: source.category || "Programming",
    };
  }, [isEditMode, initialCourse, navState?.course]);

  const [form, setForm] = useState<CoursePayload>(mergedInitial);
  const [submitting, setSubmitting] = useState(false);
  const [loadingCourse, setLoadingCourse] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setForm(mergedInitial);
  }, [mergedInitial]);

  useEffect(() => {
    document.title = isEditMode ? "Edit Course" : "Add New Course";
  }, [isEditMode]);

  useEffect(() => {
    if (!isEditMode || !targetCourseId || initialCourse || navState?.course) {
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoadingCourse(true);
    setError(null);

    fetch(`${API_BASE_URL}/api/Courses/${targetCourseId}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Failed to load course (${res.status})`);
        }
        return res.json();
      })
      .then((data: Partial<CoursePayload>) => {
        setForm({
          ...INITIAL_FORM,
          ...data,
          challenges: data.challenges === "No" ? "No" : "Yes",
          level:
            data.level === "Intermediate" || data.level === "Advanced"
              ? data.level
              : "Beginner",
          theme: data.theme || "ocean",
          category: data.category || "Programming",
        });
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError((err as Error)?.message || "Unable to load course data.");
      })
      .finally(() => {
        setLoadingCourse(false);
      });

    return () => controller.abort();
  }, [isEditMode, targetCourseId, initialCourse, navState?.course]);

  const handleReset = () => {
    setError(null);
    setSuccessMsg(null);
    setForm(isEditMode ? mergedInitial : INITIAL_FORM);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!form.title.trim() || !form.description.trim()) {
      setError("Please fill in the required fields (Title and Description).");
      return;
    }

    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const payload: CoursePayload = {
      ...form,
      id: isEditMode ? Number(targetCourseId) : 0,
      title: form.title.trim(),
      description: form.description.trim(),
      requirements: form.requirements.trim(),
      downloadUrl: form.downloadUrl.trim(),
      price: Number(form.price) || 0,
      lessons: Number(form.lessons) || 0,
      createdBy: form.createdBy ?? readStoredUserId(),
    };

    try {
      const url = isEditMode
        ? `${API_BASE_URL}/api/Courses/update-course/${targetCourseId}`
        : `${API_BASE_URL}/api/Courses`;
      const method = isEditMode ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const msg = await response.text();
        throw new Error(msg || `Request failed (${response.status})`);
      }

      setSuccessMsg(
        isEditMode
          ? "Course updated successfully."
          : "Course added successfully."
      );
      onSuccess?.(payload);
      navigate("/courses", { replace: true });
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setError((err as Error)?.message || "Something went wrong while saving.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="add-course-page" dir="ltr">
      <div className="add-course-card">
        {/* Header */}
        <header className="add-course-header">
          <div className="add-course-brand-icon" aria-hidden="true">
            <span>+</span>
          </div>
          <div className="add-course-header-text">
            <h1>{isEditMode ? "Edit Course" : "Add New Course"}</h1>
            <p>
              {isEditMode
                ? "Update the course details below to save changes"
                : "Fill in the details below to add a new course to the academy"}
            </p>
          </div>
        </header>

        <div className="add-course-divider" />

        {error && (
          <div className="add-course-alert add-course-alert--error" role="alert">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="add-course-alert add-course-alert--success">
            {successMsg}
          </div>
        )}

        {loadingCourse ? (
          <div className="add-course-loading">Loading course details...</div>
        ) : (
          <form className="add-course-form" onSubmit={handleSubmit} noValidate>
            <div className="add-course-body">
              {/* Left Illustration Panel (Desktop) */}
              <aside className="add-course-illustration" aria-hidden="true">
                <div className="illustration-blob" />
                <div className="illustration-rays">
                  <span />
                  <span />
                  <span />
                </div>

                {/* Graduation Cap */}
                <div className="grad-cap">
                  <div className="grad-cap-top" />
                  <div className="grad-cap-base" />
                  <div className="grad-tassel" />
                </div>

                {/* Laptop */}
                <div className="laptop-mock">
                  <div className="laptop-screen">
                    <span className="laptop-code">&lt;/&gt;</span>
                  </div>
                  <div className="laptop-base" />
                </div>

                {/* Stacked Books */}
                <div className="books-stack">
                  <div className="book-top" />
                  <div className="book-bottom" />
                </div>
              </aside>

              {/* Fields Grid */}
              <div className="add-course-fields">
                {/* Row 1: Course ID & Title */}
                <div className="field-group">
                  <label className="field-label" htmlFor="course-id">
                    <span className="label-icon label-icon--slate">#</span>
                    <span>Course ID</span>
                  </label>
                  <div className="input-shell input-shell--locked">
                    <span className="shell-icon" aria-hidden="true">
                      🔒
                    </span>
                    <input
                      id="course-id"
                      type="text"
                      readOnly
                      value={
                        isEditMode && targetCourseId
                          ? `#${targetCourseId}`
                          : "Auto-generated"
                      }
                    />
                    <span className="shell-trailing" aria-hidden="true">
                      🔒
                    </span>
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="course-title">
                    <span className="label-icon label-icon--indigo">T</span>
                    <span>
                      Title <em className="required-star">*</em>
                    </span>
                  </label>
                  <div className="input-shell">
                    <input
                      id="course-title"
                      name="title"
                      type="text"
                      placeholder="Enter course title"
                      value={form.title}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, title: e.target.value }))
                      }
                      required
                    />
                    <span className="shell-trailing" aria-hidden="true">
                      ✏️
                    </span>
                  </div>
                </div>

                {/* Row 2: Category & Theme */}
                <div className="field-group">
                  <label className="field-label" htmlFor="course-category">
                    <span className="label-icon label-icon--indigo">❖</span>
                    <span>
                      Category <em className="required-star">*</em>
                    </span>
                  </label>
                  <div className="input-shell input-shell--select">
                    <span className="category-badge" aria-hidden="true">
                      &lt;/&gt;
                    </span>
                    <select
                      id="course-category"
                      name="category"
                      value={form.category}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          category: e.target.value,
                        }))
                      }
                    >
                      {CATEGORY_OPTIONS.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field-group">
                  <span className="field-label">
                    <span className="label-icon label-icon--rose">🎨</span>
                    <span>
                      Theme <em className="required-star">*</em>
                    </span>
                  </span>
                  <div className="theme-pills" role="radiogroup" aria-label="Theme">
                    {THEME_OPTIONS.map((item) => {
                      const selected = form.theme === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          className={`theme-pill theme-pill--${item.id} ${
                            selected ? "is-selected" : ""
                          }`}
                          onClick={() =>
                            setForm((prev) => ({ ...prev, theme: item.id }))
                          }
                        >
                          <span className="theme-pill-icon">{item.icon}</span>
                          <span>{item.label}</span>
                          {selected && (
                            <span className="theme-pill-check" aria-hidden="true">
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 3: Price & Challenges */}
                <div className="field-group">
                  <label className="field-label" htmlFor="course-price">
                    <span className="label-icon label-icon--blue">🏷️</span>
                    <span>Price (EGP)</span>
                  </label>
                  <div className="input-shell">
                    <input
                      id="course-price"
                      name="price"
                      type="number"
                      min={0}
                      step="1"
                      value={form.price}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          price: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                    />
                    <span className="currency-tag">EGP</span>
                  </div>
                </div>

                <div className="field-group">
                  <span className="field-label">
                    <span className="label-icon label-icon--amber">🏆</span>
                    <span>Challenges</span>
                  </span>
                  <div className="segmented-row" role="group" aria-label="Challenges">
                    {(["No", "Yes"] as const).map((opt) => {
                      const active = form.challenges === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={`seg-btn ${active ? "is-active" : ""}`}
                          onClick={() =>
                            setForm((prev) => ({ ...prev, challenges: opt }))
                          }
                        >
                          {active && <span aria-hidden="true">✓</span>}
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 4: Level (Full width) */}
                <div className="field-group field-group--full">
                  <span className="field-label">
                    <span className="label-icon label-icon--indigo">📊</span>
                    <span>
                      Level <em className="required-star">*</em>
                    </span>
                  </span>
                  <div className="level-pills" role="radiogroup" aria-label="Level">
                    {LEVEL_OPTIONS.map((lvl) => {
                      const active = form.level === lvl.value;
                      return (
                        <button
                          key={lvl.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`level-pill ${active ? "is-active" : ""}`}
                          onClick={() =>
                            setForm((prev) => ({ ...prev, level: lvl.value }))
                          }
                        >
                          <span className="level-star" aria-hidden="true">
                            ★
                          </span>
                          <span>{lvl.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 5: Description (Full width) */}
                <div className="field-group field-group--full">
                  <label className="field-label" htmlFor="course-description">
                    <span className="label-icon label-icon--sky">📄</span>
                    <span>
                      Description <em className="required-star">*</em>
                    </span>
                  </label>
                  <div className="textarea-shell">
                    <textarea
                      id="course-description"
                      name="description"
                      rows={3}
                      maxLength={1000}
                      placeholder="Enter course description..."
                      value={form.description}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      required
                    />
                    <span className="char-counter">
                      {form.description.length}/1000
                    </span>
                  </div>
                </div>

                 {/* Row 6: Requirements & Is Special */}
                <div className="field-group">
                  <label className="field-label" htmlFor="course-requirements">
                    <span className="label-icon label-icon--sky">📄</span>
                    <span>Requirements</span>
                  </label>
                  <div className="textarea-shell textarea-shell--compact">
                    <input
                      id="course-requirements"
                      name="requirements"
                      type="text"
                      maxLength={500}
                      placeholder="Enter course requirements..."
                      value={form.requirements}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          requirements: e.target.value,
                        }))
                      }
                    />
                    <span className="char-counter">
                      {form.requirements.length}/500
                    </span>
                  </div>
                </div>

                <div className="field-group">
                  <span className="field-label">
                    <span className="label-icon label-icon--blue">★</span>
                    <span>Is Special</span>
                  </span>
                  <div className="special-toggle-row">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={form.isSpecial}
                      className={`switch-track ${form.isSpecial ? "is-on" : ""}`}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          isSpecial: !prev.isSpecial,
                        }))
                      }
                    >
                      <span className="switch-thumb" />
                    </button>
                    <span className="special-toggle-text">
                      Mark as special course
                    </span>
                  </div>
                </div>

                {/* Row 7: Download URL (Full width) */}
                <div className="field-group field-group--full">
                  <label className="field-label" htmlFor="course-download-url">
                    <span className="label-icon label-icon--indigo">🔗</span>
                    <span>Download URL (Optional)</span>
                  </label>
                  <div className="input-shell">
                    <input
                      id="course-download-url"
                      name="downloadUrl"
                      type="url"
                      placeholder="https://example.com/course.zip"
                      value={form.downloadUrl}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          downloadUrl: e.target.value,
                        }))
                      }
                    />
                    <span className="shell-trailing" aria-hidden="true">
                      🔗
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="add-course-divider" />

            {/* Footer Actions */}
            <footer className="add-course-footer">
              <button
                type="button"
                className="btn-reset-form"
                onClick={handleReset}
                disabled={submitting}
              >
                <span aria-hidden="true">↺</span>
                <span>Reset Form</span>
              </button>

              <button
                type="submit"
                className="btn-submit-course"
                disabled={submitting}
              >
                <span aria-hidden="true">💾</span>
                <span>
                  {submitting
                    ? isEditMode
                      ? "Saving..."
                      : "Adding..."
                    : isEditMode
                    ? "Save Changes"
                    : "Add Course"}
                </span>
              </button>
            </footer>
          </form>
        )}
      </div>
    </section>
  );
}