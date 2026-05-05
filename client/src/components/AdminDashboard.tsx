import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Users, Store, Star, Eye, Edit, Trash2, Plus, ArrowUpDown } from "lucide-react";
import { StarRating } from "@/components/ui/star-rating";
import { apiRequest } from "@/lib/queryClient";
import { getAuthToken } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { UserWithStats, StoreWithStats, insertUserSchema, insertStoreSchema } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

interface AdminDashboardProps {
  user: any;
  onLogout: () => void;
}

export function AdminDashboard({ user, onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [userFilters, setUserFilters] = useState({
    name: "",
    email: "",
    address: "",
    role: "",
  });
  const [userSort, setUserSort] = useState({ sortBy: "", sortOrder: "asc" as 'asc' | 'desc' });
  const [storeSort, setStoreSort] = useState({ sortBy: "", sortOrder: "asc" as 'asc' | 'desc' });
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [isAddStoreOpen, setIsAddStoreOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const token = getAuthToken();
  const headers = { Authorization: `Bearer ${token}` };

  // Queries
  const { data: stats } = useQuery({
    queryKey: ['/api/admin/stats'],
    queryFn: async () => {
      const response = await fetch('/api/admin/stats', { headers });
      return response.json();
    },
  });

  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ['/api/users', userFilters, userSort],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(userFilters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      if (userSort.sortBy) {
        params.append('sortBy', userSort.sortBy);
        params.append('sortOrder', userSort.sortOrder);
      }
      const response = await fetch(`/api/users?${params}`, { headers });
      return response.json();
    },
  });

  const { data: stores = [], isLoading: storesLoading } = useQuery({
    queryKey: ['/api/stores', storeSort],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (storeSort.sortBy) {
        params.append('sortBy', storeSort.sortBy);
        params.append('sortOrder', storeSort.sortOrder);
      }
      const response = await fetch(`/api/stores?${params}`, { headers });
      return response.json();
    },
  });

  // Mutations
  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      return apiRequest('DELETE', `/api/users/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      toast({ title: "User deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete user", variant: "destructive" });
    },
  });

  const deleteStoreMutation = useMutation({
    mutationFn: async (storeId: string) => {
      return apiRequest('DELETE', `/api/stores/${storeId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/stores'] });
      toast({ title: "Store deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete store", variant: "destructive" });
    },
  });

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-red-100 text-red-800';
      case 'store_owner': return 'bg-blue-100 text-blue-800';
      case 'normal': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleApplyFilters = () => {
    queryClient.invalidateQueries({ queryKey: ['/api/users'] });
  };

  const handleClearFilters = () => {
    setUserFilters({ name: "", email: "", address: "", role: "" });
    queryClient.invalidateQueries({ queryKey: ['/api/users'] });
  };

  const handleSort = (type: 'user' | 'store', field: string) => {
    if (type === 'user') {
      const newOrder = userSort.sortBy === field && userSort.sortOrder === 'asc' ? 'desc' : 'asc';
      setUserSort({ sortBy: field, sortOrder: newOrder });
    } else {
      const newOrder = storeSort.sortBy === field && storeSort.sortOrder === 'asc' ? 'desc' : 'asc';
      setStoreSort({ sortBy: field, sortOrder: newOrder });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Header */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">StoreRate Admin</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600" data-testid="user-name">{user.name}</span>
              <Button variant="ghost" onClick={onLogout} data-testid="button-logout">
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
            <TabsTrigger value="stores" data-testid="tab-stores">Stores</TabsTrigger>
            <TabsTrigger value="users" data-testid="tab-users">Users</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Dashboard Overview</h2>
              <p className="text-gray-600">System statistics and metrics</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="p-3 rounded-full bg-blue-100">
                      <Users className="h-6 w-6 text-blue-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Total Users</p>
                      <p className="text-3xl font-bold text-gray-900" data-testid="stat-total-users">
                        {stats?.totalUsers || 0}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="p-3 rounded-full bg-green-100">
                      <Store className="h-6 w-6 text-green-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Total Stores</p>
                      <p className="text-3xl font-bold text-gray-900" data-testid="stat-total-stores">
                        {stats?.totalStores || 0}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="p-3 rounded-full bg-yellow-100">
                      <Star className="h-6 w-6 text-yellow-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Total Ratings</p>
                      <p className="text-3xl font-bold text-gray-900" data-testid="stat-total-ratings">
                        {stats?.totalRatings || 0}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="stores" className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Store Management</h2>
                <p className="text-gray-600">Manage all registered stores</p>
              </div>
              <Dialog open={isAddStoreOpen} onOpenChange={setIsAddStoreOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-add-store">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Store
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Store</DialogTitle>
                  </DialogHeader>
                  <AddStoreForm onSuccess={() => setIsAddStoreOpen(false)} />
                </DialogContent>
              </Dialog>
            </div>

            <Card>
              <CardContent className="p-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="cursor-pointer" data-testid="header-store-name" onClick={() => handleSort('store', 'name')}>
                        Name <ArrowUpDown className="ml-1 h-4 w-4 inline" />
                      </TableHead>
                      <TableHead className="cursor-pointer" data-testid="header-store-email" onClick={() => handleSort('store', 'email')}>
                        Email <ArrowUpDown className="ml-1 h-4 w-4 inline" />
                      </TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead className="cursor-pointer" data-testid="header-store-rating">
                        Rating <ArrowUpDown className="ml-1 h-4 w-4 inline" />
                      </TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {storesLoading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center">Loading...</TableCell>
                      </TableRow>
                    ) : stores.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-gray-500" data-testid="empty-stores">
                          No stores found
                        </TableCell>
                      </TableRow>
                    ) : (
                      stores.map((store: StoreWithStats) => (
                        <TableRow key={store.id} data-testid={`row-store-${store.id}`}>
                          <TableCell className="font-medium" data-testid={`text-store-name-${store.id}`}>
                            {store.name}
                          </TableCell>
                          <TableCell data-testid={`text-store-email-${store.id}`}>
                            {store.email}
                          </TableCell>
                          <TableCell data-testid={`text-store-address-${store.id}`}>
                            {store.address}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <StarRating rating={store.averageRating || 0} />
                              <span className="text-sm text-gray-600" data-testid={`text-store-rating-${store.id}`}>
                                {store.averageRating?.toFixed(1) || 'N/A'}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => deleteStoreMutation.mutate(store.id)}
                                data-testid={`button-delete-store-${store.id}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users" className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">User Management</h2>
                <p className="text-gray-600">Manage all registered users</p>
              </div>
              <Dialog open={isAddUserOpen} onOpenChange={setIsAddUserOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-add-user">
                    <Plus className="h-4 w-4 mr-2" />
                    Add User
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New User</DialogTitle>
                  </DialogHeader>
                  <AddUserForm onSuccess={() => setIsAddUserOpen(false)} />
                </DialogContent>
              </Dialog>
            </div>

            {/* Filters */}
            <Card>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="filter-name">Filter by Name</Label>
                    <Input
                      id="filter-name"
                      placeholder="Enter name"
                      value={userFilters.name}
                      onChange={(e) => setUserFilters({ ...userFilters, name: e.target.value })}
                      data-testid="input-filter-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="filter-email">Filter by Email</Label>
                    <Input
                      id="filter-email"
                      placeholder="Enter email"
                      value={userFilters.email}
                      onChange={(e) => setUserFilters({ ...userFilters, email: e.target.value })}
                      data-testid="input-filter-email"
                    />
                  </div>
                  <div>
                    <Label htmlFor="filter-address">Filter by Address</Label>
                    <Input
                      id="filter-address"
                      placeholder="Enter address"
                      value={userFilters.address}
                      onChange={(e) => setUserFilters({ ...userFilters, address: e.target.value })}
                      data-testid="input-filter-address"
                    />
                  </div>
                  <div>
                    <Label htmlFor="filter-role">Filter by Role</Label>
                    <Select value={userFilters.role} onValueChange={(value) => setUserFilters({ ...userFilters, role: value })}>
                      <SelectTrigger data-testid="select-filter-role">
                        <SelectValue placeholder="All Roles" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">All Roles</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="normal">Normal User</SelectItem>
                        <SelectItem value="store_owner">Store Owner</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="mt-4 flex space-x-2">
                  <Button onClick={handleApplyFilters} data-testid="button-apply-filters">
                    Apply Filters
                  </Button>
                  <Button variant="outline" onClick={handleClearFilters} data-testid="button-clear-filters">
                    Clear
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Users Table */}
            <Card>
              <CardContent className="p-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="cursor-pointer" data-testid="header-user-name" onClick={() => handleSort('user', 'name')}>
                        Name <ArrowUpDown className="ml-1 h-4 w-4 inline" />
                      </TableHead>
                      <TableHead className="cursor-pointer" data-testid="header-user-email" onClick={() => handleSort('user', 'email')}>
                        Email <ArrowUpDown className="ml-1 h-4 w-4 inline" />
                      </TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead className="cursor-pointer" data-testid="header-user-role" onClick={() => handleSort('user', 'role')}>
                        Role <ArrowUpDown className="ml-1 h-4 w-4 inline" />
                      </TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {usersLoading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center">Loading...</TableCell>
                      </TableRow>
                    ) : users.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-gray-500" data-testid="empty-users">
                          No users found
                        </TableCell>
                      </TableRow>
                    ) : (
                      users.map((user: UserWithStats) => (
                        <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                          <TableCell className="font-medium" data-testid={`text-user-name-${user.id}`}>
                            {user.name}
                          </TableCell>
                          <TableCell data-testid={`text-user-email-${user.id}`}>
                            {user.email}
                          </TableCell>
                          <TableCell data-testid={`text-user-address-${user.id}`}>
                            {user.address || 'N/A'}
                          </TableCell>
                          <TableCell>
                            <Badge 
                              className={getRoleBadgeColor(user.role)}
                              data-testid={`badge-user-role-${user.id}`}
                            >
                              {user.role}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => deleteUserMutation.mutate(user.id)}
                                data-testid={`button-delete-user-${user.id}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// Helper components for forms
function AddUserForm({ onSuccess }: { onSuccess: () => void }) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm({
    resolver: zodResolver(insertUserSchema),
    defaultValues: {
      name: "",
      email: "",
      address: "",
      password: "",
      role: "normal" as const,
    },
  });

  const handleSubmit = async (data: any) => {
    setIsLoading(true);
    try {
      await apiRequest('POST', '/api/users', data);
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      toast({ title: "User added successfully" });
      form.reset();
      onSuccess();
    } catch (error) {
      toast({ 
        title: "Failed to add user", 
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive" 
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
      <div>
        <Label htmlFor="user-name">Name</Label>
        <Input
          id="user-name"
          placeholder="Enter full name"
          data-testid="input-add-user-name"
          {...form.register("name")}
        />
        {form.formState.errors.name && (
          <p className="text-red-500 text-xs mt-1">{form.formState.errors.name.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="user-email">Email</Label>
        <Input
          id="user-email"
          type="email"
          placeholder="Enter email address"
          data-testid="input-add-user-email"
          {...form.register("email")}
        />
        {form.formState.errors.email && (
          <p className="text-red-500 text-xs mt-1">{form.formState.errors.email.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="user-address">Address</Label>
        <Textarea
          id="user-address"
          placeholder="Enter address (max 400 characters)"
          rows={3}
          data-testid="input-add-user-address"
          {...form.register("address")}
        />
        {form.formState.errors.address && (
          <p className="text-red-500 text-xs mt-1">{form.formState.errors.address.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="user-role">Role</Label>
        <Select value={form.watch("role")} onValueChange={(value) => form.setValue("role", value as any)}>
          <SelectTrigger data-testid="select-add-user-role">
            <SelectValue placeholder="Select role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="normal">Normal User</SelectItem>
            <SelectItem value="store_owner">Store Owner</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
        {form.formState.errors.role && (
          <p className="text-red-500 text-xs mt-1">{form.formState.errors.role.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="user-password">Password</Label>
        <Input
          id="user-password"
          type="password"
          placeholder="Enter password"
          data-testid="input-add-user-password"
          {...form.register("password")}
        />
        <p className="text-xs text-gray-500 mt-1">
          8-16 characters with at least one uppercase and one special character
        </p>
        {form.formState.errors.password && (
          <p className="text-red-500 text-xs mt-1">{form.formState.errors.password.message}</p>
        )}
      </div>

      <div className="flex space-x-3 pt-4">
        <Button 
          type="submit" 
          disabled={isLoading}
          className="flex-1"
          data-testid="button-submit-add-user"
        >
          {isLoading ? "Adding..." : "Add User"}
        </Button>
        <Button 
          type="button" 
          variant="outline" 
          onClick={onSuccess}
          className="flex-1"
          data-testid="button-cancel-add-user"
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

function AddStoreForm({ onSuccess }: { onSuccess: () => void }) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: users = [] } = useQuery({
    queryKey: ['/api/users', { role: 'store_owner' }],
    queryFn: async () => {
      const token = getAuthToken();
      const headers = { Authorization: `Bearer ${token}` };
      const response = await fetch('/api/users?role=store_owner', { headers });
      return response.json();
    },
  });

  const form = useForm({
    resolver: zodResolver(insertStoreSchema),
    defaultValues: {
      name: "",
      email: "",
      address: "",
      ownerId: "",
    },
  });

  const handleSubmit = async (data: any) => {
    setIsLoading(true);
    try {
      await apiRequest('POST', '/api/stores', data);
      queryClient.invalidateQueries({ queryKey: ['/api/stores'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/stats'] });
      toast({ title: "Store added successfully" });
      form.reset();
      onSuccess();
    } catch (error) {
      toast({ 
        title: "Failed to add store", 
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive" 
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
      <div>
        <Label htmlFor="store-name">Store Name</Label>
        <Input
          id="store-name"
          placeholder="Enter store name"
          data-testid="input-add-store-name"
          {...form.register("name")}
        />
        {form.formState.errors.name && (
          <p className="text-red-500 text-xs mt-1">{form.formState.errors.name.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="store-email">Store Email</Label>
        <Input
          id="store-email"
          type="email"
          placeholder="Enter store email"
          data-testid="input-add-store-email"
          {...form.register("email")}
        />
        {form.formState.errors.email && (
          <p className="text-red-500 text-xs mt-1">{form.formState.errors.email.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="store-address">Store Address</Label>
        <Textarea
          id="store-address"
          placeholder="Enter store address (max 400 characters)"
          rows={3}
          data-testid="input-add-store-address"
          {...form.register("address")}
        />
        {form.formState.errors.address && (
          <p className="text-red-500 text-xs mt-1">{form.formState.errors.address.message}</p>
        )}
      </div>

      <div>
        <Label htmlFor="store-owner">Store Owner</Label>
        <Select value={form.watch("ownerId")} onValueChange={(value) => form.setValue("ownerId", value)}>
          <SelectTrigger data-testid="select-add-store-owner">
            <SelectValue placeholder="Select store owner" />
          </SelectTrigger>
          <SelectContent>
            {users.map((user: UserWithStats) => (
              <SelectItem key={user.id} value={user.id}>
                {user.name} ({user.email})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {form.formState.errors.ownerId && (
          <p className="text-red-500 text-xs mt-1">{form.formState.errors.ownerId.message}</p>
        )}
      </div>

      <div className="flex space-x-3 pt-4">
        <Button 
          type="submit" 
          disabled={isLoading}
          className="flex-1"
          data-testid="button-submit-add-store"
        >
          {isLoading ? "Adding..." : "Add Store"}
        </Button>
        <Button 
          type="button" 
          variant="outline" 
          onClick={onSuccess}
          className="flex-1"
          data-testid="button-cancel-add-store"
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
