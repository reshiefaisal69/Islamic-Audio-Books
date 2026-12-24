import type { Metadata } from "next";
import { Library } from "@/components/Library";
import { libraryStatus, listLibrary } from "@/lib/library/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Library · Islamic Audio Books" };

export default async function LibraryPage() {
  const status = libraryStatus();
  let items: Awaited<ReturnType<typeof listLibrary>> = [];
  let error: string | null = null;
  try {
    items = await listLibrary();
  } catch (e) {
    console.error("library list failed", e);
    error = "The library could not be loaded. Try again in a minute.";
  }
  return <Library status={status} items={items} error={error} />;
}
