import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MapPin, Search, Star, Edit } from "lucide-react";
import { StarRating } from "@/components/ui/star-rating";
import { apiRequest } from "@/lib/queryClient";
import { getAuthToken } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { StoreWithStats } from "@shared/schema";
import { ChangePasswordModal } from "./ChangePasswordModal";

interface UserDashboardProps {
  user: any;
  onLogout: () => void;
}

export function UserDashboard({ user, onLogout }: UserDashboardProps) {
  const [search, setSearch] = useState({ name: "", address: "" });
  const [selectedStore, setSelectedStore] = useState<StoreWithStats | null>(null);
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [selectedRating, setSelectedRating] = useState(0);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const token = getAuthToken();
  const headers = { Authorization: `Bearer ${token}` };

  // Query for stores
  const { data: stores = [], isLoading } = useQuery({
    queryKey: ['/api/stores', search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.name) params.append('name', search.name);
      if (search.address) params.append('address', search.address);
      const response = await fetch(`/api/stores?${params}`, { headers });
      return response.json();
    },
  });

  // Mutation for rating stores
  const ratingMutation = useMutation({
    mutationFn: async ({ storeId, rating }: { storeId: string; rating: number }) => {
      return apiRequest('POST', '/api/ratings', { storeId, rating });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/stores'] });
      setIsRatingModalOpen(false);
      setSelectedStore(null);
      toast({ title: "Rating submitted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to submit rating", variant: "destructive" });
    },
  });

  const handleSearch = () => {
    queryClient.invalidateQueries({ queryKey: ['/api/stores'] });
  };

  const handleRateStore = (store: StoreWithStats) => {
    setSelectedStore(store);
    setSelectedRating(store.myRating || 0);
    setIsRatingModalOpen(true);
  };

  const handleSubmitRating = () => {
    if (selectedStore && selectedRating > 0) {
      ratingMutation.mutate({
        storeId: selectedStore.id,
        rating: selectedRating,
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Header */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">StoreRate</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                onClick={() => setIsPasswordModalOpen(true)}
                data-testid="button-change-password"
              >
                Change Password
              </Button>
              <span className="text-sm text-gray-600" data-testid="user-name">{user.name}</span>
              <Button variant="ghost" onClick={onLogout} data-testid="button-logout">
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">Discover Stores</h2>
          <p className="text-gray-600 mt-2">Find and rate your favorite local stores</p>
        </div>

        {/* Search and Filters */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="search-name" className="text-sm font-medium text-gray-700 mb-2">
                  Search by Store Name
                </Label>
                <div className="relative">
                  <Input
                    id="search-name"
                    placeholder="Enter store name"
                    value={search.name}
                    onChange={(e) => setSearch({ ...search, name: e.target.value })}
                    className="pl-10"
                    data-testid="input-search-name"
                  />
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center">
                    <Search className="h-4 w-4 text-gray-400" />
                  </div>
                </div>
              </div>
              <div>
                <Label htmlFor="search-address" className="text-sm font-medium text-gray-700 mb-2">
                  Search by Address
                </Label>
                <div className="relative">
                  <Input
                    id="search-address"
                    placeholder="Enter address"
                    value={search.address}
                    onChange={(e) => setSearch({ ...search, address: e.target.value })}
                    className="pl-10"
                    data-testid="input-search-address"
                  />
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center">
                    <MapPin className="h-4 w-4 text-gray-400" />
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-4">
              <Button onClick={handleSearch} data-testid="button-search">
                <Search className="h-4 w-4 mr-2" />
                Search Stores
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stores Grid */}
        {isLoading ? (
          <div className="text-center py-8">
            <p className="text-gray-500">Loading stores...</p>
          </div>
        ) : stores.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500" data-testid="empty-stores">No stores found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stores.map((store: StoreWithStats) => (
              <Card key={store.id} className="hover:shadow-lg transition-shadow duration-300" data-testid={`card-store-${store.id}`}>
                {/* Store image placeholder */}
                <div className="h-48 bg-gradient-to-r from-blue-400 to-purple-500 rounded-t-lg flex items-center justify-center">
                  <Star className="h-12 w-12 text-white" />
                </div>

                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2" data-testid={`text-store-name-${store.id}`}>
                    {store.name}
                  </h3>
                  <p className="text-gray-600 mb-3" data-testid={`text-store-address-${store.id}`}>
                    {store.address}
                  </p>

                  {/* Rating Display */}
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-sm text-gray-500">Overall Rating</p>
                      <div className="flex items-center">
                        <StarRating rating={store.averageRating || 0} />
                        <span className="ml-2 text-sm text-gray-600" data-testid={`text-overall-rating-${store.id}`}>
                          {store.averageRating?.toFixed(1) || 'N/A'}
                        </span>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">My Rating</p>
                      <div className="flex items-center">
                        <StarRating rating={store.myRating || 0} />
                        <span className="ml-2 text-sm text-gray-600" data-testid={`text-my-rating-${store.id}`}>
                          {store.myRating || 'Not rated'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Rating Actions */}
                  <div className="flex space-x-2">
                    <Button
                      onClick={() => handleRateStore(store)}
                      className="flex-1"
                      data-testid={`button-rate-store-${store.id}`}
                    >
                      <Star className="h-4 w-4 mr-1" />
                      {store.myRating ? 'Update Rating' : 'Rate Store'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Rating Modal */}
        <Dialog open={isRatingModalOpen} onOpenChange={setIsRatingModalOpen}>
          <DialogContent data-testid="dialog-rating">
            <DialogHeader>
              <DialogTitle>Rate Store</DialogTitle>
              <p className="text-gray-600" data-testid="text-selected-store-name">
                {selectedStore?.name}
              </p>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-700 mb-3">Select your rating:</p>
                <div className="flex justify-center">
                  <StarRating
                    rating={selectedRating}
                    interactive
                    onRatingChange={setSelectedRating}
                    size="lg"
                  />
                </div>
              </div>

              <div className="flex space-x-3">
                <Button
                  onClick={handleSubmitRating}
                  disabled={selectedRating === 0 || ratingMutation.isPending}
                  className="flex-1"
                  data-testid="button-submit-rating"
                >
                  {ratingMutation.isPending ? 'Submitting...' : 'Submit Rating'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setIsRatingModalOpen(false)}
                  className="flex-1"
                  data-testid="button-cancel-rating"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Change Password Modal */}
        <ChangePasswordModal
          isOpen={isPasswordModalOpen}
          onClose={() => setIsPasswordModalOpen(false)}
        />
      </div>
    </div>
  );
}
