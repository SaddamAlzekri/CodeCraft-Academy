import { useEffect, useState, type CSSProperties } from "react";
import { Link, useParams } from "react-router";
import { course as coursesApi, type CourseItem } from "../api";
import "./course-details.css";
import "./courses.css";

const STRIPE_PUBLISHABLE_KEY =
  (import.meta as { env?: Record<string, string | undefined> }).env
    ?.VITE_STRIPE_PUBLISHABLE_KEY ||
  "pk_test_51UmI21GrrSPwA4dWealTtj9FfQDf8gIZ7rj6TNZeQzv1JTgp8IaU8Ps8KQdkaYxmP3BtTYyrWqQXcVipGOS6yVRk00E2rM4lLZ";

const USER_STORAGE_KEY = "codecraft_user";
const AUTH_CHANGE_EVENT = "codecraft_auth_change";
const PURCHASES_STORAGE_KEY = "codecraft_purchases_log";
const UNLOCKED_STORAGE_KEY = "codecraft_unlocked_courses";
const PENDING_CHECKOUT_KEY = "codecraft_pending_checkout";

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

type PurchaseStatus = "Success" | "Failed" | "Pending";

interface PurchaseRecord {
  id?: number;
  courseId: number | string;
  userId: string;
  status: PurchaseStatus;
  purchaseDate: string;
  stripeSessionRef?: string;
}

interface UserPurchaseApiItem {
  id?: number;
  userId?: number | string;
  courseId?: number | string;
  paymentStatus?: string;
  status?: string;
  purchasedAt?: string;
}

interface NormalizedCourseDetails extends CourseItem {
  isSpecial: boolean;
  downloadUrl?: string;
  download_url?: string;
  repoUrl?: string;
}

function resolveApiBaseUrl(): string {
  const envBase = (
    import.meta as { env?: Record<string, string | undefined> }
  ).env?.VITE_API_BASE_URL?.trim();

  if (envBase) {
    return envBase.replace(/\/+$/, "");
  }

  if (
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
  ) {
    return "https://localhost:7015";
  }

  return "";
}

function normalizeCourse(item: CourseItem): NormalizedCourseDetails {
  const raw = item as CourseItem & {
    is_special?: boolean;
    download_url?: string;
    downloadUrl?: string;
    repoUrl?: string;
  };
  return {
    ...item,
    isSpecial: Boolean(raw.isSpecial ?? raw.is_special ?? false),
    downloadUrl:
      raw.downloadUrl ??
      raw.download_url ??
      raw.repoUrl ??
      `https://github.com/CodeCraft-Academy/course-${item.id}`,
  };
}

function readUserIdFromStorage(): string | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw || !raw.trim()) return null;
    const parsed = JSON.parse(raw);
    const source =
      parsed?.user && typeof parsed.user === "object"
        ? parsed.user
        : parsed?.data && typeof parsed.data === "object"
        ? parsed.data
        : parsed;

    const candidate =
      source?.id ?? source?.userId ?? source?.UserId ?? source?.email ?? "";
    const normalized = String(candidate).trim();
    return normalized.length > 0 ? normalized : null;
  } catch {
    return null;
  }
}

function getUserUnlockedStorageKey(activeUserId: string): string {
  return `${UNLOCKED_STORAGE_KEY}:${activeUserId.trim()}`;
}

function readUnlockedCourseIds(activeUserId?: string | null): string[] {
  if (!activeUserId) return [];
  try {
    const raw = localStorage.getItem(getUserUnlockedStorageKey(activeUserId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.map((item) => String(item).trim()).filter(Boolean))
    );
  } catch {
    return [];
  }
}

function setUnlockedCourseIdsForUser(
  activeUserId: string,
  courseIds: Array<string | number>
) {
  const normalizedUserId = activeUserId.trim();
  if (!normalizedUserId) return;

  const uniqueIds = Array.from(
    new Set(courseIds.map((item) => String(item).trim()).filter(Boolean))
  );

  localStorage.setItem(
    getUserUnlockedStorageKey(normalizedUserId),
    JSON.stringify(uniqueIds)
  );
}

function addUnlockedCourseIdForUser(
  courseId: string | number,
  activeUserId: string
) {
  const current = readUnlockedCourseIds(activeUserId);
  setUnlockedCourseIdsForUser(activeUserId, [...current, String(courseId)]);
}

function isCompletedPaymentStatus(status?: string): boolean {
  const normalized = (status ?? "").trim().toLowerCase();
  return (
    normalized === "succeeded" ||
    normalized === "completed" ||
    normalized === "success" ||
    normalized === "paid"
  );
}

async function fetchUserPurchasedCourseIds(
  activeUserId: string,
  signal?: AbortSignal
): Promise<{ ids: string[]; totalCount: number } | null> {
  const apiBase = resolveApiBaseUrl();
  if (!apiBase) return null;

  try {
    const res = await fetch(
      `${apiBase}/api/Purchases/get-user-purchases/${encodeURIComponent(
        activeUserId
      )}`,
      { signal }
    );
    if (!res.ok) return null;

    const data = (await res.json()) as unknown;
    if (!Array.isArray(data)) return null;

    const completedItems = (data as UserPurchaseApiItem[]).filter((item) =>
      isCompletedPaymentStatus(item.paymentStatus ?? item.status)
    );

    const ids = Array.from(
      new Set(
        completedItems
          .map((item) => String(item.courseId ?? "").trim())
          .filter(Boolean)
      )
    );

    setUnlockedCourseIdsForUser(activeUserId, ids);
    return { ids, totalCount: ids.length };
  } catch {
    return null;
  }
}

function appendLocalPurchaseLog(record: PurchaseRecord) {
  try {
    const existing = JSON.parse(
      localStorage.getItem(PURCHASES_STORAGE_KEY) || "[]"
    );
    const list: PurchaseRecord[] = Array.isArray(existing) ? existing : [];
    const nextId =
      list.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
    list.push({ ...record, id: nextId });
    localStorage.setItem(PURCHASES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
}

async function recordPurchaseInDatabase(record: PurchaseRecord): Promise<void> {
  appendLocalPurchaseLog(record);

  const apiBase = resolveApiBaseUrl();
  if (!apiBase) return;

  try {
    await fetch(`${apiBase}/api/Purchases/create-purchase`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: Number(record.courseId) || record.courseId,
        userId: Number(record.userId) || record.userId,
        paymentStatus:
          record.status === "Success"
            ? "succeeded"
            : record.status.toLowerCase(),
        status: record.status,
        purchaseDate: record.purchaseDate,
        stripeSessionRef: record.stripeSessionRef ?? null,
      }),
    });
  } catch {
    // يبقى السجل المحلي محفوظاً إذا تعذر الاتصال بالخادم
  }
}

function CourseDetails() {
  const { id } = useParams();

  const [currentCourse, setCurrentCourse] =
    useState<NormalizedCourseDetails | null>(null);
  const [allCourses, setAllCourses] = useState<NormalizedCourseDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [userId, setUserId] = useState<string | null>(() =>
    readUserIdFromStorage()
  );
  const [userCourseCount, setUserCourseCount] = useState<number>(0);
  const [authNotice, setAuthNotice] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [purchaseSuccessMessage, setPurchaseSuccessMessage] = useState("");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [isPurchased, setIsPurchased] = useState(false);

  const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
  const [cardExpiry, setCardExpiry] = useState("12 / 29");
  const [cardCvc, setCardCvc] = useState("424");

  useEffect(() => {
    const syncAuth = () => setUserId(readUserIdFromStorage());
    syncAuth();
    window.addEventListener("storage", syncAuth);
    window.addEventListener(AUTH_CHANGE_EVENT, syncAuth);
    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener(AUTH_CHANGE_EVENT, syncAuth);
    };
  }, []);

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
      setAuthNotice("");
      setCheckoutError("");
      setPurchaseSuccessMessage("");

      try {
        const [courseData, listData] = await Promise.all([
          coursesApi.getById(Number(id), controller.signal),
          coursesApi.getAll(controller.signal),
        ]);

        if (controller.signal.aborted) return;

        const normalized = normalizeCourse(courseData);
        setCurrentCourse(normalized);
        setAllCourses(listData.map(normalizeCourse));

        const activeUser = readUserIdFromStorage();
        setUserId(activeUser);

        const courseIdStr = String(normalized.id).trim();
        const coursePrice = Number(normalized.price);
        const isFreeCourse = !Number.isNaN(coursePrice) && coursePrice === 0;

        let unlockedIds = activeUser ? readUnlockedCourseIds(activeUser) : [];
        setUserCourseCount(unlockedIds.length);

        if (activeUser) {
          const apiResult = await fetchUserPurchasedCourseIds(
            activeUser,
            controller.signal
          );
          if (controller.signal.aborted) return;
          if (apiResult) {
            unlockedIds = apiResult.ids;
            setUserCourseCount(apiResult.totalCount);
          }
        }

        const params = new URLSearchParams(window.location.search);
        const paymentParam = params.get("payment");
        const sessionIdParam = params.get("session_id");

        if (paymentParam === "success" && sessionIdParam && activeUser) {
          let pendingCourseId = courseIdStr;
          let pendingUserId = activeUser;
          let pendingSessionId = sessionIdParam;

          try {
            const rawPending = sessionStorage.getItem(PENDING_CHECKOUT_KEY);
            if (rawPending) {
              const pending = JSON.parse(rawPending) as {
                courseId?: string;
                userId?: string;
                sessionId?: string;
              };
              if (pending.courseId) {
                pendingCourseId = String(pending.courseId).trim();
              }
              if (pending.userId) {
                pendingUserId = String(pending.userId).trim();
              }
              if (pending.sessionId) {
                pendingSessionId = pending.sessionId;
              }
            }
          } catch {
            // تجاهل أخطاء القراءة
          }

          const matchesCourse = pendingCourseId === courseIdStr;
          const matchesUser = pendingUserId === activeUser;

          if (matchesCourse && matchesUser) {
            addUnlockedCourseIdForUser(courseIdStr, activeUser);
            unlockedIds = readUnlockedCourseIds(activeUser);
            setUserCourseCount(unlockedIds.length);

            await recordPurchaseInDatabase({
              courseId: normalized.id,
              userId: activeUser,
              status: "Success",
              purchaseDate: new Date().toISOString(),
              stripeSessionRef: pendingSessionId,
            });

            sessionStorage.removeItem(PENDING_CHECKOUT_KEY);
            setPurchaseSuccessMessage(
              "تم إتمام الدفع بنجاح وتفعيل هذا الكورس فقط."
            );
          }

          window.history.replaceState({}, "", `/courses/${courseIdStr}`);
        } else if (paymentParam === "cancel") {
          setCheckoutError("تم إلغاء عملية الدفع قبل الإتمام.");
          window.history.replaceState({}, "", `/courses/${courseIdStr}`);
        }

        const matchedCurrentCourse = unlockedIds.includes(courseIdStr);
        setIsPurchased(isFreeCourse || matchedCurrentCourse);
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
    downloadUrl,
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

  const numericPrice = Number(price);
  const isFree = !Number.isNaN(numericPrice) && numericPrice === 0;
  const canDownload = isFree || isPurchased;

  const handleBuyNow = async () => {
    setAuthNotice("");
    setCheckoutError("");
    setPurchaseSuccessMessage("");

    const activeUserId = readUserIdFromStorage();
    setUserId(activeUserId);

    if (!activeUserId) {
      setAuthNotice("يرجى تسجيل دخولك للموقع أولاً قبل إتمام عملية الشراء.");
      return;
    }

    const numericCourseId = Number(currentCourse.id);
    if (Number.isNaN(numericCourseId) || numericCourseId <= 0) {
      setCheckoutError("معرّف الكورس غير صالح.");
      return;
    }

    if (isFree) {
      const purchaseDate = new Date().toISOString();
      addUnlockedCourseIdForUser(currentCourse.id, activeUserId);
      setUserCourseCount(readUnlockedCourseIds(activeUserId).length);
      setIsPurchased(true);
      await recordPurchaseInDatabase({
        courseId: currentCourse.id,
        userId: activeUserId,
        status: "Success",
        purchaseDate,
      });
      setPurchaseSuccessMessage(
        "تم تفعيل الكورس المجاني بنجاح، يمكنك الآن تحميل الملفات."
      );
      return;
    }

    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      setCheckoutError("سعر الكورس غير صالح.");
      return;
    }

    const apiBase = resolveApiBaseUrl();
    if (!apiBase) {
      setCheckoutError("لم يتم ضبط رابط الخادم (VITE_API_BASE_URL).");
      return;
    }

    setIsProcessingPayment(true);
    const purchaseDate = new Date().toISOString();

    try {
      const res = await fetch(`${apiBase}/api/Purchases/checkout-sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: numericCourseId,
          userId: activeUserId,
          price: numericPrice,
        }),
      });

      const rawText = await res.text();
      let data: { url?: string; sessionId?: string; message?: string } | null =
        null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        data = null;
      }

      if (!res.ok || !data?.url) {
        await recordPurchaseInDatabase({
          courseId: currentCourse.id,
          userId: activeUserId,
          status: "Failed",
          purchaseDate,
          stripeSessionRef: data?.sessionId,
        });

        setCheckoutError(
          data?.message ||
            `تعذر إنشاء جلسة الدفع من الخادم (HTTP ${res.status}).`
        );
        setIsProcessingPayment(false);
        return;
      }

      sessionStorage.setItem(
        PENDING_CHECKOUT_KEY,
        JSON.stringify({
          courseId: String(currentCourse.id),
          userId: activeUserId,
          sessionId: data.sessionId ?? "",
          publishableKey: STRIPE_PUBLISHABLE_KEY,
          createdAt: purchaseDate,
        })
      );

      await recordPurchaseInDatabase({
        courseId: currentCourse.id,
        userId: activeUserId,
        status: "Pending",
        purchaseDate,
        stripeSessionRef: data.sessionId,
      });

      window.location.assign(data.url);
    } catch {
      await recordPurchaseInDatabase({
        courseId: currentCourse.id,
        userId: activeUserId,
        status: "Failed",
        purchaseDate,
      });
      setCheckoutError(
        "تعذر الاتصال بالخادم لإتمام عملية الدفع. تحقق من تشغيل الـ API وCORS."
      );
      setIsProcessingPayment(false);
    }
  };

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
            <strong>{isFree ? "Free" : `${numericPrice} USD`}</strong>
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

        <section className="checkout-layout" aria-label="Course Purchase">
          <div className="checkout-main-card">
            <div className="checkout-banner">Course Purchase</div>

            <div className="checkout-step">
              <h3>1. Course Details</h3>
              <div className="checkout-course-box">
                <div className="checkout-course-badge">&lt;/&gt;</div>
                <div>
                  <strong>{title}</strong>
                  <p>{description}</p>
                </div>
              </div>
            </div>

            {!isFree && (
              <div className="checkout-step">
                <h3>2. Payment Method (Stripe Checkout Sandbox)</h3>
                <div className="checkout-card-box">
                  <div className="checkout-card-row">
                    <span>Amount:</span>
                    <strong>
                      {numericPrice} USD ({numericPrice.toFixed(2)} USD)
                    </strong>
                  </div>
                  <p className="checkout-helper-text">
                    سيتم تحويلك إلى صفحة Stripe Checkout الآمنة لإدخال بطاقة
                    الاختبار وإتمام الدفع.
                  </p>
                  <div className="checkout-card-fields">
                    <label>
                      Test Card Reference
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        dir="ltr"
                        readOnly
                      />
                    </label>
                    <label>
                      Expiry
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        dir="ltr"
                        readOnly
                      />
                    </label>
                    <label>
                      CVC
                      <input
                        type="text"
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        dir="ltr"
                        readOnly
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            <div className="checkout-step">
              <h3>3. Confirm Purchase</h3>

              {authNotice && (
                <div className="checkout-alert checkout-alert-warn" role="alert">
                  <span>{authNotice}</span>
                  <Link to="/login" className="checkout-login-link">
                    تسجيل الدخول
                  </Link>
                </div>
              )}

              {checkoutError && (
                <div className="checkout-alert checkout-alert-error" role="alert">
                  {checkoutError}
                </div>
              )}

              {purchaseSuccessMessage && (
                <div
                  className="checkout-alert checkout-alert-success"
                  role="status"
                >
                  {purchaseSuccessMessage}
                </div>
              )}

              <div className="checkout-actions">
                {!isFree && (
                  <button
                    type="button"
                    className="buy-now-btn"
                    onClick={handleBuyNow}
                    disabled={isProcessingPayment || isPurchased}
                  >
                    {isProcessingPayment
                      ? "Redirecting to Stripe..."
                      : isPurchased
                      ? "Purchased ✓"
                      : `Buy Now — ${numericPrice} USD`}
                  </button>
                )}

                {isFree && !isPurchased && (
                  <button
                    type="button"
                    className="buy-now-btn"
                    onClick={handleBuyNow}
                    disabled={isProcessingPayment}
                  >
                    {isProcessingPayment
                      ? "Activating..."
                      : "Claim Free Course"}
                  </button>
                )}

                {canDownload ? (
                  <a
                    href={downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="download-course-btn is-enabled"
                  >
                    Download Course Materials
                  </a>
                ) : (
                  <button
                    type="button"
                    className="download-course-btn is-disabled"
                    disabled
                    aria-disabled="true"
                  >
                    Download Course (Locked)
                  </button>
                )}
              </div>
            </div>
          </div>

          <aside className="order-summary-card" aria-label="Order Summary">
            <div className="order-summary-header">Order Summary</div>
            <div className="order-summary-body">
              <div className="order-summary-course">
                <strong>{title}</strong>
                <span>{currentCourse.category}</span>
              </div>

              <div className="order-summary-amount">
                <span>Amount</span>
                <strong>{isFree ? "Free" : `${numericPrice} USD`}</strong>
              </div>

              <ul className="order-summary-features">
                <li>Lifetime Access</li>
                <li>Learn at Your Own Pace</li>
                <li>User Session: {userId ?? "Guest"}</li>
                <li>Enrolled Courses: {userCourseCount}</li>
              </ul>
            </div>
          </aside>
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