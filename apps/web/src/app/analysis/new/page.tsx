import { redirect } from "next/navigation";

export default async function NewAnalysisPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const fresh = (await searchParams)?.fresh === "1";
  redirect(fresh ? "/?fresh=1" : "/");
}
