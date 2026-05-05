import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, Star, ThumbsUp, TrendingUp, ArrowUpDown } from "lucide-react";
import { StarRating } from "@/components/ui/star-rating";
import { getAuthToken } from "@/lib/auth";
import { RatingWithUser } from "@shared/schema";
import { ChangePasswordModal } from "./ChangePasswordModal";

interface StoreOwnerDashboardProps {
  user: any;
  onLogout: () => void;
}

export function StoreOwnerDashboard({ user, onLogout }: StoreOwnerDashboardProps) {
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const token = getAuthToken();
  const headers = { Authorization: `Bearer ${token}` };

  // Query for store info
  const { data: store } = useQuery({
    queryKey: ['/api/store-owner/store'],
    queryFn: async () => {
      const response = await fetch('/api/store-owner/store', { headers });
      return response.json();
    },
  });

  // Query for store ratings
  const { data: ratings = [], isLoading: ratingsLoading } = useQuery({
    queryKey: ['/api/store-owner/ratings'],
    queryFn: async () => {
      const response = await fetch('/api/store-owner/ratings', { headers });
      return response.json();
    },
  });

  const ratingBreakdown = [
    { stars: 5, count: ratings.filter((r: RatingWithUser) => r.rating === 5).length },
    { stars: 4, count: ratings.filter((r: RatingWithUser) => r.rating === 4).length },
    { stars: 3, count: ratings.filter((r: RatingWithUser) => r.rating === 3).length },
    { stars: 2, count: ratings.filter((r: RatingWithUser) => r.rating === 2).length },
    { stars: 1, count: ratings.filter((r: RatingWithUser) => r.rating === 1).length },
  ];

  const totalRatings = ratings.length;
  const maxCount = Math.max(...ratingBreakdown.map(r => r.count));

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Header */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">StoreRate - Store Owner</h1>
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
          <h2 className="text-3xl font-bold text-gray-900">Store Dashboard</h2>
          <p className="text-gray-600 mt-2" data-testid="store-name">
            {store?.name || 'Manage your store ratings and customer feedback'}
          </p>
        </div>

        {/* Store Rating Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-yellow-100">
                  <Star className="h-6 w-6 text-yellow-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Average Rating</p>
                  <p className="text-3xl font-bold text-gray-900" data-testid="stat-average-rating">
                    {store?.averageRating?.toFixed(1) || '0.0'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-blue-100">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Reviews</p>
                  <p className="text-3xl font-bold text-gray-900" data-testid="stat-total-reviews">
                    {store?.totalRatings || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-green-100">
                  <ThumbsUp className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">5-Star Ratings</p>
                  <p className="text-3xl font-bold text-gray-900" data-testid="stat-five-star">
                    {store?.fiveStarRatings || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-purple-100">
                  <TrendingUp className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">This Month</p>
                  <p className="text-3xl font-bold text-gray-900" data-testid="stat-monthly">
                    {store?.monthlyRatings || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Rating Breakdown Chart */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Rating Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {ratingBreakdown.map((rating) => (
                <div key={rating.stars} className="flex items-center" data-testid={`breakdown-${rating.stars}-star`}>
                  <div className="flex items-center w-20">
                    <span className="text-sm text-gray-600">{rating.stars}</span>
                    <Star className="h-4 w-4 text-yellow-400 ml-1" />
                  </div>
                  <div className="flex-1 mx-4">
                    <div className="bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-yellow-400 rounded-full h-2" 
                        style={{ width: totalRatings > 0 ? `${(rating.count / maxCount) * 100}%` : '0%' }}
                      ></div>
                    </div>
                  </div>
                  <span className="text-sm text-gray-600 w-12" data-testid={`count-${rating.stars}-star`}>
                    {rating.count}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Customer Ratings List */}
        <Card>
          <CardHeader>
            <CardTitle>Customer Ratings</CardTitle>
            <p className="text-sm text-gray-600">Users who have rated your store</p>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="cursor-pointer" data-testid="header-customer-name">
                    Customer Name <ArrowUpDown className="ml-1 h-4 w-4 inline" />
                  </TableHead>
                  <TableHead className="cursor-pointer" data-testid="header-customer-email">
                    Email <ArrowUpDown className="ml-1 h-4 w-4 inline" />
                  </TableHead>
                  <TableHead className="cursor-pointer" data-testid="header-rating">
                    Rating <ArrowUpDown className="ml-1 h-4 w-4 inline" />
                  </TableHead>
                  <TableHead className="cursor-pointer" data-testid="header-date">
                    Date <ArrowUpDown className="ml-1 h-4 w-4 inline" />
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ratingsLoading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center">Loading...</TableCell>
                  </TableRow>
                ) : ratings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-gray-500" data-testid="empty-ratings">
                      No ratings yet
                    </TableCell>
                  </TableRow>
                ) : (
                  ratings.map((rating: RatingWithUser) => (
                    <TableRow key={rating.id} data-testid={`row-rating-${rating.id}`}>
                      <TableCell>
                        <div className="flex items-center">
                          <div className="h-8 w-8 bg-gray-300 rounded-full flex items-center justify-center">
                            <Users className="h-4 w-4 text-gray-600" />
                          </div>
                          <div className="ml-3">
                            <div className="text-sm font-medium text-gray-900" data-testid={`text-customer-name-${rating.id}`}>
                              {rating.user.name}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell data-testid={`text-customer-email-${rating.id}`}>
                        {rating.user.email}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <StarRating rating={rating.rating} />
                          <span className="ml-2 text-sm text-gray-600" data-testid={`text-rating-value-${rating.id}`}>
                            {rating.rating}.0
                          </span>
                        </div>
                      </TableCell>
                      <TableCell data-testid={`text-rating-date-${rating.id}`}>
                        {new Date(rating.createdAt).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Change Password Modal */}
        <ChangePasswordModal
          isOpen={isPasswordModalOpen}
          onClose={() => setIsPasswordModalOpen(false)}
        />
      </div>
    </div>
  );
}
