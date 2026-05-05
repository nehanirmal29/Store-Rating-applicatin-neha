import { StoreOwnerDashboard } from "@/components/StoreOwnerDashboard";

interface StoreOwnerPageProps {
  user: any;
  onLogout: () => void;
}

export default function StoreOwnerPage({ user, onLogout }: StoreOwnerPageProps) {
  return <StoreOwnerDashboard user={user} onLogout={onLogout} />;
}
