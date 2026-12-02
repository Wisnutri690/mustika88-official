import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { signAdminJwt } from '../utils/jwt';
import { recordAuditLog } from './auditLog.service';
import type { AuthenticatedAdmin } from '../middlewares/auth.middleware';
import type { ChangePasswordBody, LoginBody } from '../validators/auth.validator';

const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO6V6Y8h7R0mN8rN0mN8rN0mN8rN0mN8u';

export interface LoginResult {
  token: string;
  admin: {
    id: string;
    email: string;
    name: string;
    role: 'ADMIN';
  };
}

export async function loginAdmin(input: LoginBody): Promise<LoginResult> {
  const admin = await prisma.admin.findUnique({
    where: { email: input.email },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      passwordHash: true,
    },
  });

  const hashToCompare = admin?.passwordHash ?? DUMMY_BCRYPT_HASH;
  const isPasswordValid = await bcrypt.compare(input.password, hashToCompare);

  if (!admin || !admin.isActive || admin.role !== 'ADMIN' || !isPasswordValid) {
    throw new AppError('Email atau password tidak valid', 401, 'INVALID_CREDENTIALS');
  }

  const token = signAdminJwt({
    sub: admin.id,
    role: 'ADMIN',
  });

  await recordAuditLog(prisma, {
    actorId: admin.id,
    actorName: admin.name,
    action: 'ADMIN_LOGIN',
    entity: 'Admin',
    entityId: admin.id,
    afterData: {
      email: admin.email,
      role: admin.role,
    },
  });

  return {
    token,
    admin: {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: 'ADMIN',
    },
  };
}

export async function getAdminProfile(adminId: string) {
  const admin = await prisma.admin.findUnique({
    where: { id: adminId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  if (!admin || !admin.isActive) {
    throw new AppError('Admin session is invalid', 401, 'UNAUTHORIZED');
  }

  return admin;
}

export async function logoutAdmin(admin: AuthenticatedAdmin): Promise<void> {
  await recordAuditLog(prisma, {
    actorId: admin.id,
    actorName: admin.name,
    action: 'ADMIN_LOGOUT',
    entity: 'Admin',
    entityId: admin.id,
    afterData: {
      email: admin.email,
    },
  });
}

export async function changeAdminPassword(
  admin: AuthenticatedAdmin,
  input: ChangePasswordBody
): Promise<void> {
  if (input.newPassword.length < 8) {
    throw new AppError('Password baru minimal 8 karakter', 400, 'VALIDATION_ERROR');
  }

  if (input.newPassword !== input.confirmPassword) {
    throw new AppError('Konfirmasi password baru tidak cocok', 400, 'VALIDATION_ERROR');
  }

  const dbAdmin = await prisma.admin.findUnique({
    where: { id: admin.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      passwordHash: true,
    },
  });

  if (!dbAdmin || !dbAdmin.isActive || dbAdmin.role !== 'ADMIN') {
    throw new AppError('Admin session is invalid', 401, 'UNAUTHORIZED');
  }

  const isCurrentPasswordValid = await bcrypt.compare(
    input.currentPassword,
    dbAdmin.passwordHash
  );

  if (!isCurrentPasswordValid) {
    throw new AppError('Password lama salah', 400, 'INVALID_CURRENT_PASSWORD');
  }

  const newPasswordHash = await bcrypt.hash(input.newPassword, 10);

  await prisma.admin.update({
    where: { id: dbAdmin.id },
    data: {
      passwordHash: newPasswordHash,
    },
  });

  await recordAuditLog(prisma, {
    actorId: dbAdmin.id,
    actorName: dbAdmin.name,
    action: 'ADMIN_CHANGE_PASSWORD',
    entity: 'Admin',
    entityId: dbAdmin.id,
    afterData: {
      email: dbAdmin.email,
    },
  });
}
