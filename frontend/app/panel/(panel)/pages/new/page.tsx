import { PageForm } from "@/components/panel/page-form";

export default function NewCmsPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Add page</h1>
      <PageForm />
    </div>
  );
}
