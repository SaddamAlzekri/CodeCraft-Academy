import { useEffect, useState } from "react";
import "./users.css";

// واجهة تعريف بيانات المستخدم
interface User {
  id: number;
  name: string;
  age: number;
  gender: "Male" | "Female" | string;
  role?: string; // اختياري لإضافة وظيفة/دور مثل Student أو Member
}

function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const fetchUsers = () => {
    setIsLoading(true);
    setError("");
    fetch("https://fooapi.com/api/users")
      .then((res) => {
        if (!res.ok) {
          throw new Error("Failed To Load Users");
        }
        return res.json();
      })
      .then((data) => {
        // إذا كانت البيانات مغلّفة بـ data.data أو مباشرة
        const userList = Array.isArray(data) ? data : data.data || [];
        setUsers(userList);
      })
      .catch((problem) => {
        console.error(problem);
        setError(problem.message || "Something went wrong");
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // تصفية المستخدمين بناءً على البحث
  const filteredUsers = users.filter((user) =>
    user.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // دالة لاستخراج الحرف الأول من الاسم للأفاتار
  const getInitials = (name: string) => {
    return name ? name.substring(0, 2).toUpperCase() : "U";
  };

  return (
    <div className="users-container">
      {/* رأس الصفحة مع شارة العدد الكلي */}
      <div className="users-header-row">
        <div className="users-title-wrapper">
          <h1 className="users-title">Users</h1>
          <span className="users-count-badge">
            {filteredUsers.length} Registered
          </span>
        </div>
      </div>

      {/* شريط البحث والفلترة */}
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search users..."
            className="search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <button className="filter-button" title="Filters">
          <span>⚙️</span>
        </button>
      </div>

      {/* حالة التحميل */}
      {isLoading && (
        <div className="loading-wrapper">
          <div className="spinner"></div>
          <p className="loading-text">Loading users, please wait...</p>
        </div>
      )}

      {/* حالة حدوث خطأ */}
      {error && !isLoading && (
        <div className="error-wrapper">
          <p className="error-message">⚠️ Error: {error}</p>
          <button className="retry-btn" onClick={fetchUsers}>
            Try Again
          </button>
        </div>
      )}

      {/* حالة عدم وجود مستخدمين (سواء من السيرفر أو نتيجة البحث) */}
      {!isLoading && !error && filteredUsers.length === 0 && (
        <div className="empty-wrapper">
          <p className="loading-text">No users found.</p>
        </div>
      )}

      {/* قائمة المستخدمين */}
      {!isLoading && !error && (
        <div className="users-list">
          {filteredUsers.map((user) => {
            const isFemale = user.gender?.toLowerCase() === "female";
            return (
              <div key={user.id} className="user-card">
                <div className="user-info-left">
                  {/* الأفاتار مع شارة الجنس */}
                  <div className="avatar-container">
                    <div className={`avatar ${isFemale ? "female" : "male"}`}>
                      {getInitials(user.name)}
                    </div>
                    <span
                      className={`gender-badge-dot ${
                        isFemale ? "female" : "male"
                      }`}
                    >
                      {isFemale ? "♀" : "♂"}
                    </span>
                  </div>

                  {/* تفاصيل المستخدم */}
                  <div className="user-details">
                    <h2 className="user-name">{user.name}</h2>
                    <div className="meta-badges">
                      <span className="badge age">Age: {user.age}</span>
                      <span
                        className={`badge ${
                          isFemale ? "gender-female" : "gender-male"
                        }`}
                      >
                        {isFemale ? "♀ Female" : "♂ Male"}
                      </span>
                    </div>
                    <p className="role-text">
                      {user.role || (user.age < 35 ? "Student" : "Member")}
                    </p>
                  </div>
                </div>

                {/* أزرار الإجراءات */}
                <div className="user-actions">
                  <button className="action-icon-btn" title="View Profile">
                    👁️
                  </button>
                  <button className="action-icon-btn" title="Send Message">
                    💬
                  </button>
                  <button className="action-icon-btn more-btn" title="More Options">
                    •••
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Users;
