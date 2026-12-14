import type { Metadata } from "next";
import { CityLinks } from "@/components/city/CityLinks";
import { parseHomeCategory } from "@/components/home/home-listings";
import ProductHome from "@/components/home/ProductHome";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/config";
import { getCityLinks } from "@/lib/city-links";
import { getCityCanonicalPath } from "@/lib/city-pages";
import { loadInitialHomeHostels } from "./load-initial-home-hostels";

// Every `?category=` address shows a view of this same page, so search engines get one URL.
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<{ category?: string | string[] }>;
} = {}) {
  const session = await auth();
  if (session?.user.role === "OWNER") redirect("/owner");
  if (session?.user.role === "ADMIN") redirect("/admin");

  // A shared link such as /?category=women opens that tab, with its listings in the HTML.
  const category = parseHomeCategory((await searchParams)?.category);
  const [cities, initialHostels] = await Promise.all([
    getCityLinks(),
    loadInitialHomeHostels(category),
  ]);
  const accountUser = session?.user
    ? {
        name: session.user.name,
        email: session.user.email,
        avatar: session.user.image,
        role: session.user.role,
      }
    : null;

  return (
    <ProductHome
      accountUser={accountUser}
      cityLinks={<CityLinks cities={cities} />}
      cityPages={cities.map(({ name, hostelCount, slug }) => ({
        name,
        hostelCount,
        href: getCityCanonicalPath(slug),
      }))}
      initialCategory={category}
      initialHostels={initialHostels}
    />
  );
}
