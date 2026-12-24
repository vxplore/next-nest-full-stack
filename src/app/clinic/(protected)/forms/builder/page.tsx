import { FormBuilderPage } from "@/components/clinic/clinic-form-builder/form-builder-page";

export default async function Page({
  params,
}: {
  params: Promise<{ formId: string }>;
}) {
  const { formId } = await params;
  return <FormBuilderPage formId={formId} />;
}
