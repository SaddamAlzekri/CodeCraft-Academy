import { useEffect, useState, type CSSProperties } from "react";
import { Link, useParams } from "react-router";
import { course as coursesApi, type CourseItem } from "../api";
import "./course-details.css";
import "./courses.css";

const STRIPE_PUBLISHABLE_KEY =
  "pk_test_51UmI21GrrSPwA4dWealTtj9FfQDf8gIZ7rj6TNZeQzv1JTgp8IaU8Ps8KQdkaYxmP3BtTYyrWqQXcVipGOS6yVRk00E2rM4lLZ";

const API_BASE_URL =
  ((import.meta as { env?: Record<string, string> }).env?.VITE_API_BASE_URL ||
    "https://localhost:7015")
    .replace(/\/+$/, "");

const USER_STORAGE_KEY = "codecraft_user";
const AUTH_CHANGE_EVENT = "codecraft_auth_change";
const PURCHASES_STORAGE_KEY = "codecraft_purchases_log";
const UNLOCKED_STORAGE_KEY = "codecraft_unlocked_courses";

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

type PurchaseStatus = "Pending" | "Success" | "Failed";

interface PurchaseRecord {
  id?: number | string;
  courseId: number | string;
  userId: string;
  status: PurchaseStatus;
  purchaseDate: string;
  stripeSessionRef?: string;
}

interface NormalizedCourseDetails extends CourseItem {
  isSpecial: boolean;
  downloadUrl?: string;
  download_url?: string;
  repoUrl?: string;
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

function readUnlockedCourseIds(): string[] {
  try {
    const raw = localStorage.getItem(UNLOCKED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function saveUnlockedCourseId(courseId: string | number) {
  const current = readUnlockedCourseIds();
  const idStr = String(courseId);
  if (!current.includes(idStr)) {
    localStorage.setItem(
      UNLOCKED_STORAGE_KEY,
      JSON.stringify([...current, idStr])
    );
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
    list.push({ ...record, id: record.id ?? nextId });
    localStorage.setItem(PURCHASES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
}

function extractPurchaseId(payload: unknown): number | string | undefined {
  if (!payload || typeof payload !== "object") return undefined;
  const obj = payload as Record<string, unknown>;
  const nested =
    obj.data && typeof obj.data === "object"
      ? (obj.data as Record<string, unknown>)
      : obj;
  const id = nested.id ?? nested.Id ?? nested.purchaseId ?? nested.PurchaseId;
  if (typeof id === "number" || typeof id === "string") return id;
  return undefined;
}

function extractPurchasedFlag(
  payload: unknown,
  courseId: string | number
): boolean {
  if (!payload) return false;
  if (typeof payload === "boolean") return payload;

  if (Array.isArray(payload)) {
    return payload.some((entry) => {
      if (!entry || typeof entry !== "object") return false;
      const item = entry as Record<string, unknown>;
      const itemCourseId = String(item.courseId ?? item.CourseId ?? "");
      const status = String(item.status ?? item.Status ?? "").toLowerCase();
      return (
        itemCourseId === String(courseId) &&
        (status === "success" || status === "paid" || status === "completed")
      );
    });
  }

  if (typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (typeof obj.alreadyPurchased === "boolean") return obj.alreadyPurchased;
    if (typeof obj.hasPurchased === "boolean") return obj.hasPurchased;
    if (typeof obj.purchased === "boolean") return obj.purchased;
    if (typeof obj.exists === "boolean") return obj.exists;
    if (obj.data !== undefined) {
      return extractPurchasedFlag(obj.data, courseId);
    }
  }

  return false;
}

async function checkUserAlreadyPurchased(
  userId: string,
  courseId: string | number,
  signal?: AbortSignal
): Promise<boolean> {
  const queryUrl = `${API_BASE_URL}/api/Purchases/check-purchase?userId=${encodeURIComponent(
    userId
  )}&courseId=${encodeURIComponent(String(courseId))}`;

  try {
    const res = await fetch(queryUrl, { signal });
    if (res.ok) {
      const data = await res.json();
      if (extractPurchasedFlag(data, courseId)) return true;
    }
  } catch {
    // ننتقل للفحص البديل عبر مشتريات المستخدم
  }

  try {
    const userPurchasesRes = await fetch(
      `${API_BASE_URL}/api/Purchases/get-user-purchases/${encodeURIComponent(
        userId
      )}`,
      { signal }
    );
    if (userPurchasesRes.ok) {
      const userPurchases = await userPurchasesRes.json();
      if (extractPurchasedFlag(userPurchases, courseId)) return true;
    }
  } catch {
    // تجاهل خطأ الشبكة عند عدم توفر الاتصال
  }

  return false;
}

async function createPurchaseRecordApi(
  record: PurchaseRecord
): Promise<number | string | undefined> {
  appendLocalPurchaseLog(record);

  try {
    const res = await fetch(`${API_BASE_URL}/api/Purchases/create-purchase`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        CourseId: Number(record.courseId) || record.courseId,
        UserId: record.userId,
        Status: record.status,
        PurchaseDate: record.purchaseDate,
      }),
    });

    if (!res.ok) return undefined;
    const data = await res.json();
    return extractPurchaseId(data);
  } catch {
    return undefined;
  }
}

async function updatePurchaseStatusApi(
  purchaseId: number | string | undefined,
  status: PurchaseStatus,
  fallbackRecord: PurchaseRecord
): Promise<void> {
  appendLocalPurchaseLog({ ...fallbackRecord, id: purchaseId, status });

  if (purchaseId === undefined || purchaseId === null || purchaseId === "") {
    return;
  }

  try {
    await fetch(
      `${API_BASE_URL}/api/Purchases/update-purchase-status/${encodeURIComponent(
        String(purchaseId)
      )}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          Status: status,
          status,
        }),
      }
    );
  } catch {
    // يبقى السجل المحلي محفوظاً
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
  const [authNotice, setAuthNotice] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [purchaseSuccessMessage, setPurchaseSuccessMessage] = useState("");
  const [isCheckingPurchase, setIsCheckingPurchase] = useState(false);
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
          coursesApi.getById(id as string, controller.signal),
          coursesApi.getAll(controller.signal),
        ]);

        if (controller.signal.aborted) return;

        const normalized = normalizeCourse(courseData);
        setCurrentCourse(normalized);
        setAllCourses(listData.map(normalizeCourse));

        const activeUser = readUserIdFromStorage();
        const isFreeCourse = Number(normalized.price) === 0;
        let alreadyPurchased =
          isFreeCourse || readUnlockedCourseIds().includes(String(normalized.id));

        if (!alreadyPurchased && activeUser) {
          setIsCheckingPurchase(true);
          alreadyPurchased = await checkUserAlreadyPurchased(
            activeUser,
            normalized.id,
            controller.signal
          );
          if (controller.signal.aborted) return;
          if (alreadyPurchased) {
            saveUnlockedCourseId(normalized.id);
          }
        }

        setIsPurchased(alreadyPurchased);
      } catch {
        if (controller.signal.aborted) return;
        setCurrentCourse(null);
        setNotFound(true);
      } finally {
        if (!controller.signal.aborted) {
          setIsCheckingPurchase(false);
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

  const isFree = Number(price) === 0;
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

    setIsProcessingPayment(true);
    const purchaseDate = new Date().toISOString();

    try {
      // 1) التحقق من جدول المشتريات عبر الـ API لمنع تكرار الشراء
      const alreadyBought = await checkUserAlreadyPurchased(
        activeUserId,
        currentCourse.id
      );

      if (alreadyBought) {
        saveUnlockedCourseId(currentCourse.id);
        setIsPurchased(true);
        setPurchaseSuccessMessage(
          "لقد قمت بشراء هذا الكورس مسبقاً، تم تفعيل زر التحميل."
        );
        return;
      }

      // 2) إنشاء سجل مبدئي في جدول Purchases
      const initialRecord: PurchaseRecord = {
        courseId: currentCourse.id,
        userId: activeUserId,
        status: "Pending",
        purchaseDate,
      };
      const createdPurchaseId = await createPurchaseRecordApi(initialRecord);

      if (isFree) {
        saveUnlockedCourseId(currentCourse.id);
        setIsPurchased(true);
        await updatePurchaseStatusApi(createdPurchaseId, "Success", {
          ...initialRecord,
          status: "Success",
        });
        setPurchaseSuccessMessage(
          "تم تفعيل الكورس المجاني بنجاح، يمكنك الآن تحميل الملفات."
        );
        return;
      }

      // 3) التحقق والدفع عبر Stripe Sandbox (بتنسيق جلسة/نية دفع من الباك إند)
      const digitsOnly = cardNumber.replace(/\D/g, "");
      const isValidSandboxCard =
        digitsOnly.length >= 15 &&
        cardExpiry.trim().length >= 4 &&
        cardCvc.trim().length >= 3;

      let paymentSucceeded = isValidSandboxCard;
      let stripeSessionRef = `cs_test_${Date.now()}`;

      try {
        const intentRes = await fetch(
          `${API_BASE_URL}/api/payments/create-checkout-session`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              courseId: currentCourse.id,
              userId: activeUserId,
              amount: Number(price),
              currency: "egp",
              publishableKey: STRIPE_PUBLISHABLE_KEY,
            }),
          }
        );

        if (intentRes.ok) {
          const intentData = (await intentRes.json()) as {
            sessionId?: string;
            checkoutUrl?: string;
            paid?: boolean;
            verified?: boolean;
          };
          if (intentData.sessionId) stripeSessionRef = intentData.sessionId;
          if (intentData.checkoutUrl) {
            window.open(intentData.checkoutUrl, "_blank", "noopener,noreferrer");
          }
          paymentSucceeded = Boolean(
            intentData.paid ?? intentData.verified ?? isValidSandboxCard
          );
        } else {
          paymentSucceeded = false;
        }
      } catch {
        // في حال عدم توفر مسار الدفع في الخادم بعد، نعتمد فحص بطاقة الاختبار
        paymentSucceeded = isValidSandboxCard;
      }

      // 4) تحديث حالة السجل في جدول Purchases
      if (paymentSucceeded) {
        saveUnlockedCourseId(currentCourse.id);
        setIsPurchased(true);
        await updatePurchaseStatusApi(createdPurchaseId, "Success", {
          ...initialRecord,
          status: "Success",
          stripeSessionRef,
        });
        setPurchaseSuccessMessage(
          "تم إتمام عملية الدفع بنجاح وتسجيلها كـ Success في جدول المشتريات."
        );
      } else {
        await updatePurchaseStatusApi(createdPurchaseId, "Failed", {
          ...initialRecord,
          status: "Failed",
          stripeSessionRef,
        });
        setCheckoutError(
          "تعذر إتمام عملية الدفع التجريبية. تم تسجيل المحاولة كـ Failed."
        );
      }
    } catch {
      setCheckoutError(
        "حدث خطأ أثناء التحقق من الشراء أو الدفع. يرجى المحاولة مرة أخرى."
      );
    } finally {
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
            <strong>{isFree ? "Free" : `${price} EGP`}</strong>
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
                <h3>2. Payment Method (Stripe Sandbox Test Card)</h3>
                <div className="checkout-card-box">
                  <div className="checkout-card-row">
                    <span>Amount:</span>
                    <strong>
                      {price} EGP ({Number(price).toFixed(2)} EGP)
                    </strong>
                  </div>
                  <div className="checkout-card-fields">
                    <label>
                      Card Number
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        dir="ltr"
                      />
                    </label>
                    <label>
                      Expiry
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        dir="ltr"
                      />
                    </label>
                    <label>
                      CVC
                      <input
                        type="text"
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        dir="ltr"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            <div className="checkout-step">
              <h3>3. Confirm Purchase</h3>

              {isCheckingPurchase && (
                <div className="checkout-alert checkout-alert-info" role="status">
                  جاري التحقق من سجل المشتريات للمستخدم...
                </div>
              )}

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
                <button
                  type="button"
                  className="buy-now-btn"
                  onClick={handleBuyNow}
                  disabled={
                    isProcessingPayment || isCheckingPurchase || canDownload
                  }
                >
                  {isProcessingPayment
                    ? "Processing Sandbox Payment..."
                    : canDownload
                    ? "Purchased ✓"
                    : isFree
                    ? "Claim Free Course"
                    : `Buy Now — ${price} EGP`}
                </button>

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
                <strong>{isFree ? "Free" : `${price} EGP`}</strong>
              </div>

              <ul className="order-summary-features">
                <li>Lifetime Access</li>
                <li>Learn at Your Own Pace</li>
                <li>User Session: {userId ?? "Guest"}</li>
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