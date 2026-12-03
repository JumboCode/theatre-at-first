import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Routes that can be accessed while signed out. Every other route requires
// a signed-in user.
const isPublicRoute = createRouteMatcher([
    "/api",
    "/collection-filter-test",
    "/CollectionViewSandbox",
    "/comments",
    "/item",
    "/item-detail-test",
    "/itemInputSandbox",
    "/preview",
    "/resizeableSandbox",
    "/tag-dropdown-test",
    "/test-grid",
    "/user-summary",
    "/userSandbox",
    "/",
]);

export default clerkMiddleware(async (auth, request) => {
    if (!isPublicRoute(request)) {
        await auth.protect();
    }
});

export const config = {
    // Runs on every route except static files and Next.js internals.
    // See https://clerk.com/docs/references/nextjs/clerk-middleware
    matcher: ["/((?!.+\\.[\\w]+$|_next).*)", "/", "/(api|trpc)(.*)"],
};
