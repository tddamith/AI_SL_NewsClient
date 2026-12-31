/** The dashboard and its proxy are internal: on in dev, off in production unless ENABLE_DASHBOARD is set (same pattern as the dev gallery). */
export function dashboardEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || Boolean(process.env.ENABLE_DASHBOARD);
}
