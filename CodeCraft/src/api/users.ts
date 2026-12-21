import { ApiError, apiRequest } from "./request";

export type UserRole = "user" | "admin";

interface ApiUserPayload {
  id?: number | string;
  fullName?: string;
  full_name?: string;
  email: string;
  password?: string | null;
  password_hash?: string;
  avatarUrl?: string | null;
  avatar_url?: string | null;
  role?: string;
  createdAt?: string;
  created_at?: string;
}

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

function mapApiUserToRecord(raw: ApiUserPayload): UserRecord {
  return {
    id: raw.id ?? 0,
    full_name: raw.fullName ?? raw.full_name ?? "",
    email: raw.email,
    password_hash: raw.password ?? raw.password_hash ?? "",
    avatar_url: raw.avatarUrl || raw.avatar_url || DEFAULT_AVATAR,
    role: normalizeRole(raw.role),
    created_at: raw.createdAt ?? raw.created_at ?? new Date().toISOString(),
  };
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
  async getAll(signal?: AbortSignal): Promise<UserRecord[]> {
    const list = await apiRequest<ApiUserPayload[]>("/api/Users/get-all-users", {
      method: "GET",
      signal,
      errorMessage: "تعذر تحميل قائمة المستخدمين.",
    });
    return list.map(mapApiUserToRecord);
  },

  async getById(id: string | number, signal?: AbortSignal): Promise<SessionUser> {
    const raw = await apiRequest<ApiUserPayload>(
      `/api/Users/get-user-by-id/${id}`,
      {
        method: "GET",
        signal,
        errorMessage: "تعذر تحميل بيانات المستخدم.",
      }
    );
    return toSessionUser(mapApiUserToRecord(raw));
  },

  async findByEmail(
    email: string,
    signal?: AbortSignal
  ): Promise<UserRecord | null> {
    const normalizedEmail = email.trim().toLowerCase();
    const query = encodeURIComponent(normalizedEmail);

    try {
      const response = await apiRequest<ApiUserPayload | ApiUserPayload[] | null>(
        `/api/Users/get-user-by-email?email=${query}`,
        {
          method: "GET",
          signal,
          errorMessage: "تعذر البحث عن البريد الإلكتروني.",
        }
      );

      if (!response) {
        return null;
      }

      if (Array.isArray(response)) {
        const match = response.find(
          (item) => item.email.trim().toLowerCase() === normalizedEmail
        );
        return match ? mapApiUserToRecord(match) : null;
      }

      return response.email.trim().toLowerCase() === normalizedEmail
        ? mapApiUserToRecord(response)
        : null;
    } catch (error) {
      const status =
        error instanceof ApiError
          ? error.status
          : (error as { status?: number } | null)?.status;

      // غير موجود -> نرجع null لكي ترجع isEmailTaken القيمة false
      if (status === 404) {
        return null;
      }

      throw error;
    }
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

    const isTaken = await this.isEmailTaken(normalizedEmail, signal);
    if (isTaken) {
      throw new Error("هذا البريد الإلكتروني مسجل مسبقاً.");
    }

    const payload: ApiUserPayload = {
      id: 0,
      fullName: input.full_name.trim(),
      email: normalizedEmail,
      password: input.password_hash,
      avatarUrl: input.avatar_url?.trim() || DEFAULT_AVATAR,
      role: normalizeRole(input.role),
      createdAt: new Date().toISOString(),
    };

    const created = await apiRequest<ApiUserPayload>("/api/Users/create-user", {
      method: "POST",
      body: JSON.stringify(payload),
      signal,
      errorMessage: "تعذر إنشاء الحساب.",
    });

    return toSessionUser(mapApiUserToRecord(created));
  },

  async login(
    { email, password }: LoginCredentials,
    signal?: AbortSignal
  ): Promise<SessionUser | null> {
    const record = await this.findByEmail(email, signal);
    if (!record) {
      return null;
    }

    if (!record.password_hash || record.password_hash !== password) {
      return null;
    }

    return toSessionUser(record);
  },

  async update(
    id: string | number,
    input: UpdateUserInput,
    signal?: AbortSignal
  ): Promise<SessionUser> {
    const currentRaw = await apiRequest<ApiUserPayload>(
      `/api/Users/get-user-by-id/${id}`,
      {
        method: "GET",
        signal,
        errorMessage: "تعذر جلب بيانات المستخدم للتحديث.",
      }
    );
    const current = mapApiUserToRecord(currentRaw);

    const nextEmail = input.email
      ? input.email.trim().toLowerCase()
      : current.email;

    if (nextEmail !== current.email.trim().toLowerCase()) {
      const taken = await this.isEmailTaken(nextEmail, signal);
      if (taken) {
        throw new Error("البريد الإلكتروني الجديد مستخدم مسبقاً.");
      }
    }

    const payload: ApiUserPayload = {
      id: Number(id) || 0,
      fullName: input.full_name?.trim() || current.full_name,
      email: nextEmail,
      password: input.password_hash ?? current.password_hash,
      avatarUrl:
        input.avatar_url?.trim() || current.avatar_url || DEFAULT_AVATAR,
      role: input.role ? normalizeRole(input.role) : normalizeRole(current.role),
      createdAt: current.created_at,
    };

    const updated = await apiRequest<ApiUserPayload>(
      `/api/Users/update-user/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
        signal,
        errorMessage: "تعذر تحديث بيانات المستخدم.",
      }
    );

    return toSessionUser(mapApiUserToRecord(updated));
  },

  updateRole(
    id: string | number,
    role: UserRole,
    signal?: AbortSignal
  ): Promise<SessionUser> {
    return this.update(id, { role }, signal);
  },

  async remove(id: string | number, signal?: AbortSignal): Promise<void> {
    await apiRequest<void>(`/api/Users/delete-user/${id}`, {
      method: "DELETE",
      signal,
      errorMessage: "تعذر حذف المستخدم.",
    });
  },
};