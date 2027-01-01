import { BioForgeHomeHero } from "@/components/bioforge-home-hero";

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const fresh = (await searchParams)?.fresh === "1";

  return (
    <main className="overflow-x-clip pb-6">
      <BioForgeHomeHero fresh={fresh} />
    </main>
  );
}
