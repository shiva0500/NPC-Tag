import { ProfileForm } from "@/components/profile-form";
export default async function NewProfile({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <main className="flex flex-col gap-6"><h1 className="text-3xl font-semibold tracking-tight">New profile</h1><ProfileForm error={error} /></main>;
}
