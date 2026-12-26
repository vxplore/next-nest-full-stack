import { Suspense } from "react";
import { FormBuilderPage } from "@/components/clinic/clinic-form-builder/form-builder-page";
import type { FormCategory } from "@/lib/api/clinic/forms";

function NewFormFallback() {
  return (
    <div className="min-h-[60vh] animate-pulse bg-slate-50/70 px-6 py-5">
      <div className="mx-auto h-8 max-w-4xl rounded bg-slate-200" />
      <div className="mx-auto mt-6 h-72 max-w-4xl rounded-lg bg-white" />
    </div>
  );
}

async function NewClinicFormContent({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const initialCategory: FormCategory =
    category === "CLINICAL_INTAKE" || category === "CONSENT"
      ? category
      : "PATIENT_INTAKE";

  return <FormBuilderPage formId="new" initialCategory={initialCategory} />;
}

export default function NewClinicFormPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  return (
    <Suspense fallback={<NewFormFallback />}>
      <NewClinicFormContent searchParams={searchParams} />
    </Suspense>
  );
}
