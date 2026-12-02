import { requireActiveVendor } from "@/lib/auth/session";

export default async function VendorLayout({ children }: { children: React.ReactNode }) {
  await requireActiveVendor();
  return <>{children}</>;
}
