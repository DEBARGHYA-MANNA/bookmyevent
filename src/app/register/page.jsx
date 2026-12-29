import AuthForm from "@/components/auth-form";

export const metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <main className="mx-auto w-full max-w-md px-6 pb-16 pt-32">
      <AuthForm mode="register" />
    </main>
  );
}
