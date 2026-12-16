import { redirect } from "next/navigation";
import { isAdmin } from "../../lib/auth";
import { hasDatabase } from "../../lib/db";
import AdminClient from "./AdminClient";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function AdminPage() {
  if (!(await isAdmin())) redirect("/login");
  return <AdminClient hasDatabase={hasDatabase()} />;
}
