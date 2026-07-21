import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from './db';
import type { ZodType } from 'zod/v4';

interface JwtPayload {
  id: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  role: string;
  isActive: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  idVerified: boolean;
  idStatus: string;
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function success(data: unknown, status = 200) {
  return json({ success: true, data }, status);
}

export function successPaginated(data: unknown, meta: { page: number; limit: number; total: number }, status = 200) {
  return json({
    success: true,
    data,
    meta: {
      ...meta,
      totalPages: Math.ceil(meta.total / meta.limit),
      hasMore: meta.page * meta.limit < meta.total,
    },
  }, status);
}

export function error(message: string, status = 400) {
  return json({ success: false, message }, status);
}

export function validationError(errors: Record<string, string>) {
  return json({ success: false, message: 'Validation failed', errors }, 400);
}

export function validate<T>(schema: ZodType<T>, data: unknown): { success: true; data: T } | { success: false; response: NextResponse } {
  const result = schema.safeParse(data);
  if (!result.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const path = issue.path.join('.');
      if (!fieldErrors[path]) {
        fieldErrors[path] = issue.message;
      }
    }
    return { success: false, response: validationError(fieldErrors) };
  }
  return { success: true, data: result.data };
}

export async function getAuthUser(req: NextRequest): Promise<AuthUser | null> {
  const token =
    req.cookies.get('token')?.value ||
    req.headers.get('Authorization')?.replace('Bearer ', '');

  if (!token) return null;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true, name: true, email: true, phone: true, avatarUrl: true, role: true, isActive: true,
        emailVerified: true, phoneVerified: true, idVerified: true, idStatus: true,
      },
    });
    if (!user) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requireAuth(req: NextRequest): Promise<AuthUser> {
  const user = await getAuthUser(req);
  if (!user) throw new ApiError('Access token is required', 401);
  return user;
}

export async function requireAdmin(req: NextRequest): Promise<AuthUser> {
  const user = await requireAuth(req);
  if (user.role !== 'admin') throw new ApiError('Admin access required', 403);
  return user;
}

export async function requireOwnerOrAdmin(req: NextRequest): Promise<AuthUser> {
  const user = await requireAuth(req);
  if (user.role !== 'owner' && user.role !== 'admin') {
    throw new ApiError('Owner or admin access required', 403);
  }
  return user;
}

export class ApiError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function handleError(err: unknown) {
  if (err instanceof ApiError) {
    return error(err.message, err.statusCode);
  }
  console.error('Unhandled error:', err);
  return error('Internal server error', 500);
}

export async function logActivity(
  userId: string,
  action: string,
  entity: string,
  description: string,
  metadata?: Record<string, unknown>
) {
  try {
    await prisma.activityLog.create({
      data: { userId, action, entity, description, metadata: metadata ? JSON.parse(JSON.stringify(metadata)) : undefined },
    });
  } catch (err) {
    console.warn('Failed to log activity:', err);
  }
}

export function setTokenCookie(response: NextResponse, token: string) {
  response.cookies.set('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60,
  });
  return response;
}
