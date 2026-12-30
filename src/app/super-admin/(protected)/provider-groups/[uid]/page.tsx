import ProviderGroupDetailPage from "@/components/super-admin/provider-groups/provider-group-detail-page";

export const instant = false;

export default async function SuperAdminProviderGroupDetailPage({
  params,
}: {
  params: Promise<{ uid: string }>;
}) {
  const { uid } = await params;
  return <ProviderGroupDetailPage uid={uid} />;
}
