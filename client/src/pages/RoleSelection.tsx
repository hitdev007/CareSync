import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Users, Stethoscope, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function RoleSelection() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const selectRoleMutation = useMutation({
    mutationFn: async (role: string) => {
      return await apiRequest("POST", "/api/user/role", { role });
    },
    onSuccess: async (data, role) => {
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      await queryClient.refetchQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Role selected",
        description: `You are now logged in as a ${role}.`,
      });
      
      // Small delay to ensure state updates
      setTimeout(() => {
        if (import.meta.env.VITE_STATIC_DEMO === "true") {
          // Hash routing under the GitHub Pages base path.
          setLocation(`/${role}`);
        } else {
          window.location.href = `/${role}`;
        }
      }, 100);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const roles = [
    {
      id: "patient",
      title: "Patient",
      description: "View your authorizations, care journey, and cost estimates",
      icon: Users,
    },
    {
      id: "provider",
      title: "Provider",
      description: "Submit prior authorization requests and manage patient care",
      icon: Stethoscope,
    },
    {
      id: "admin",
      title: "Administrator",
      description: "Review authorization requests and manage platform operations",
      icon: Shield,
    },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-muted/30">
      <div className="w-full max-w-4xl space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-semibold">Welcome to CareSync™</h1>
          <p className="text-muted-foreground">
            Please select your role to continue
          </p>
          {user?.email && (
            <p className="text-sm text-muted-foreground">
              Logged in as {user.email}
            </p>
          )}
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {roles.map((role) => {
            const Icon = role.icon;
            return (
              <Card key={role.id} className="hover-elevate cursor-pointer" data-testid={`card-role-${role.id}`}>
                <CardHeader className="text-center">
                  <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle>{role.title}</CardTitle>
                  <CardDescription>{role.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    className="w-full"
                    onClick={() => selectRoleMutation.mutate(role.id)}
                    disabled={selectRoleMutation.isPending}
                    data-testid={`button-select-${role.id}`}
                  >
                    {selectRoleMutation.isPending ? "Selecting..." : `Continue as ${role.title}`}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
