import { apiRequest } from "./request";

export type UserRole = "user" | "admin";

export interface UserRecord {
  id: string | number;
  full_name: string;
  email: string;
  password_hash: string;
  avatar_url: string;
  role: UserRole;
  created_at: string;
}

export type SessionUser = Omit<UserRecord, "password_hash">;

export interface CreateUserInput {
  full_name: string;
  email: string;
  password_hash: string;
  avatar_url?: string;
  role?: UserRole;
}

export interface UpdateUserInput {
  full_name?: string;
  email?: string;
  password_hash?: string;
  avatar_url?: string;
  role?: UserRole;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

const DEFAULT_AVATAR = "/default-avatar.png";

function normalizeRole(role?: string): UserRole {
  return role === "admin" ? "admin" : "user";
}

function toSessionUser(record: UserRecord): SessionUser {
  const { password_hash: _passwordHash, ...sessionUser } = record;
  return {
    ...sessionUser,
    avatar_url: sessionUser.avatar_url || DEFAULT_AVATAR,
    role: normalizeRole(sessionUser.role),
  };
}

export const users = {
  getAll(signal?: AbortSignal) {
    return apiRequest<UserRecord[]>("/api/users", {
      method: "GET",
      signal,
      errorMessage: "تعذر تحميل قائمة المستخدمين.",
    });
  },

  async getById(id: string | number, signal?: AbortSignal): Promise<SessionUser> {
    const record = await apiRequest<UserRecord>(`/api/users/${id}`, {
      method: "GET",
      signal,
      errorMessage: "تعذر تحميل بيانات المستخدم.",
    });
    return toSessionUser(record);
  },

  async findByEmail(
    email: string,
    signal?: AbortSignal
  ): Promise<UserRecord | null> {
    const normalizedEmail = email.trim().toLowerCase();
    const query = encodeURIComponent(normalizedEmail);

    const results = await apiRequest<UserRecord[]>(
      `/api/users?email=${query}`,
      {
        method: "GET",
        signal,
        errorMessage: "تعذر البحث عن البريد الإلكتروني.",
      }
    );

    return (
      results.find(
        (item) => item.email.trim().toLowerCase() === normalizedEmail
      ) ?? null
    );
  },

  async isEmailTaken(email: string, signal?: AbortSignal): Promise<boolean> {
    const existing = await this.findByEmail(email, signal);
    return existing !== null;
  },

  async create(
    input: CreateUserInput,
    signal?: AbortSignal
  ): Promise<SessionUser> {
    const normalizedEmail = input.email.trim().toLowerCase();

    const exists = await this.isEmailTaken(normalizedEmail, signal);
    if (exists) {
      throw new Error("هذا البريد الإلكتروني مسجل مسبقاً.");
    }

    const payload: Omit<UserRecord, "id"> = {
      full_name: input.full_name.trim(),
      email: normalizedEmail,
      password_hash: input.password_hash,
      avatar_url: input.avatar_url?.trim() || DEFAULT_AVATAR,
      role: normalizeRole(input.role),
      created_at: new Date().toISOString(),
    };

    const created = await apiRequest<UserRecord>("/api/users", {
      method: "POST",
      body: JSON.stringify(payload),
      signal,
      errorMessage: "تعذر إنشاء الحساب.",
    });

    return toSessionUser(created);
  },

  async login(
    { email, password }: LoginCredentials,
    signal?: AbortSignal
  ): Promise<SessionUser | null> {
    const record = await this.findByEmail(email, signal);
    if (!record) {
      return null;
    }

    if (record.password_hash !== password) {
      return null;
    }

    return toSessionUser(record);
  },

  async update(
    id: string | number,
    input: UpdateUserInput,
    signal?: AbortSignal
  ): Promise<SessionUser> {
    const current = await apiRequest<UserRecord>(`/api/users/${id}`, {
      method: "GET",
      signal,
      errorMessage: "تعذر جلب بيانات المستخدم للتحديث.",
    });

    const nextEmail = input.email
      ? input.email.trim().toLowerCase()
      : current.email;

    if (nextEmail !== current.email.trim().toLowerCase()) {
      const taken = await this.isEmailTaken(nextEmail, signal);
      if (taken) {
        throw new Error("البريد الإلكتروني الجديد مستخدم مسبقاً.");
      }
    }

    const payload: Omit<UserRecord, "id"> = {
      full_name: input.full_name?.trim() || current.full_name,
      email: nextEmail,
      password_hash: input.password_hash ?? current.password_hash,
      avatar_url: input.avatar_url?.trim() || current.avatar_url || DEFAULT_AVATAR,
      role: input.role ? normalizeRole(input.role) : normalizeRole(current.role),
      created_at: current.created_at,
    };

    const updated = await apiRequest<UserRecord>(`/api/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
      signal,
      errorMessage: "تعذر تحديث بيانات المستخدم.",
    });

    return toSessionUser(updated);
  },

  updateRole(
    id: string | number,
    role: UserRole,
    signal?: AbortSignal
  ): Promise<SessionUser> {
    return this.update(id, { role }, signal);
  },

  async remove(id: string | number, signal?: AbortSignal): Promise<void> {
    await apiRequest<void>(`/api/users/${id}`, {
      method: "DELETE",
      signal,
      errorMessage: "تعذر حذف المستخدم.",
    });
  },
};
