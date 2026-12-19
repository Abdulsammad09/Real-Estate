import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export default function PanelForgotPasswordPage() {
  return (
    <ForgotPasswordForm
      title="Reset agency password"
      description="Enter the email on the agency account. If it is registered, a reset link will be sent."
      loginHref="/panel/login"
    />
  );
}
