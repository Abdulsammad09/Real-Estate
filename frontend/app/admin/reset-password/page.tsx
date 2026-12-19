import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export default function AdminResetPasswordPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Loading reset form...</p>}>
      <ResetPasswordForm loginHref="/admin/login" />
    </Suspense>
  );
}
