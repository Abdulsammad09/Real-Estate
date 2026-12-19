import { PageForm } from "@/components/panel/page-form";

export default async function EditCmsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit page</h1>
      <PageForm pageId={id} />
    </div>
  );
}
