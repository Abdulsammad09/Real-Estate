import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export default function AdminForgotPasswordPage() {
  return (
    <ForgotPasswordForm
      title="Reset super admin password"
      description="Enter the super admin email. If it is registered, a reset link will be sent."
      loginHref="/admin/login"
    />
  );
}
