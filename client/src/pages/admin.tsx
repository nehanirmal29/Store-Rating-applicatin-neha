import { AdminDashboard } from "@/components/AdminDashboard";

interface AdminPageProps {
  user: any;
  onLogout: () => void;
}

export default function AdminPage({ user, onLogout }: AdminPageProps) {
  return <AdminDashboard user={user} onLogout={onLogout} />;
}
