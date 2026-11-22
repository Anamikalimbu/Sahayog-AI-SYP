import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-jwt-secret-key-for-sahayog-ai-crisis-platform-secure-change-in-prod-min32bytes!"
);

const ROLE_DASHBOARDS = {
  admin: "/admin",
  coordinator: "/coordinator",
  volunteer: "/volunteer",
  citizen: "/citizen",
};

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("access_token")?.value;

  let decodedUser = null;

  if (token) {
    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      decodedUser = payload;
    } catch {
      // Invalid or expired token
      decodedUser = null;
    }
  }

  // If user is already authenticated and visits /login or /register, redirect to dashboard
  if (decodedUser && (pathname === "/login" || pathname === "/register")) {
    const dashboard = ROLE_DASHBOARDS[decodedUser.role] || "/citizen";
    return NextResponse.redirect(new URL(dashboard, request.url));
  }

  // Check protected role routes
  const isCitizenRoute = pathname.startsWith("/citizen");
  const isVolunteerRoute = pathname.startsWith("/volunteer");
  const isCoordinatorRoute = pathname.startsWith("/coordinator");
  const isAdminRoute = pathname.startsWith("/admin");
  const isProfileRoute = pathname.startsWith("/profile");

  const isProtectedRoute =
    isCitizenRoute ||
    isVolunteerRoute ||
    isCoordinatorRoute ||
    isAdminRoute ||
    isProfileRoute;

  if (!isProtectedRoute) {
    return NextResponse.next();
  }

  // Missing or invalid token on protected route -> redirect to login
  if (!decodedUser) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = decodedUser.role;

  // Strict role boundaries
  if (isAdminRoute && role !== "admin") {
    return NextResponse.redirect(new URL("/403", request.url));
  }

  if (isCoordinatorRoute && !["coordinator", "admin"].includes(role)) {
    return NextResponse.redirect(new URL("/403", request.url));
  }

  if (isVolunteerRoute && !["volunteer", "coordinator", "admin"].includes(role)) {
    return NextResponse.redirect(new URL("/403", request.url));
  }

  if (isCitizenRoute && !["citizen", "volunteer", "coordinator", "admin"].includes(role)) {
    return NextResponse.redirect(new URL("/403", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/citizen/:path*",
    "/volunteer/:path*",
    "/coordinator/:path*",
    "/admin/:path*",
    "/profile/:path*",
  ],
};
