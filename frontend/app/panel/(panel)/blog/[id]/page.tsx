import { BlogForm } from "@/components/panel/blog-form";

export default async function EditBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit post</h1>
      <BlogForm postId={id} />
    </div>
  );
}
