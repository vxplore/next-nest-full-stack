import { FormBuilderPage } from "@/components/clinic/clinic-form-builder/form-builder-page";

export default async function NewClinicFormPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const initialCategory =
    category === "CLINICAL_INTAKE" || category === "CONSENT"
      ? category
      : "PATIENT_INTAKE";

  return <FormBuilderPage formId="new" initialCategory={initialCategory} />;
}
