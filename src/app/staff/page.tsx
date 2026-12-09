import { redirect } from "next/navigation";

// The team now lives on the About page (/about#team). Kept so old links
// and bookmarks to /staff still land in the right place.
export default function StaffPage() {
  redirect("/about#team");
}
