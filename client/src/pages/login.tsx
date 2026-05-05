import { LoginForm } from "@/components/LoginForm";

interface LoginPageProps {
  onLoginSuccess: (user: any) => void;
}

export default function LoginPage({ onLoginSuccess }: LoginPageProps) {
  return <LoginForm onLoginSuccess={onLoginSuccess} />;
}
