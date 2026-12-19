import { BlogForm } from "@/components/panel/blog-form";

export default function NewBlogPostPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Add post</h1>
      <BlogForm />
    </div>
  );
}
