export interface AdminProfile {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN';
  isActive?: boolean;
  createdAt?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponseData {
  admin: AdminProfile;
  csrfToken: string;
}
