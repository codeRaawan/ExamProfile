import { redirect } from "next/navigation";

export default function LegacyApplicationsRedirectPage() {
  redirect("/my-jobs?tab=applied");
}
