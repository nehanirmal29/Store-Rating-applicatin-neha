import { UserDashboard } from "@/components/UserDashboard";

interface UserPageProps {
  user: any;
  onLogout: () => void;
}

export default function UserPage({ user, onLogout }: UserPageProps) {
  return <UserDashboard user={user} onLogout={onLogout} />;
}
