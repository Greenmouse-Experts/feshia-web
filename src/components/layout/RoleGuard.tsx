import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import type { UserRole } from "@/api/types";
import { useAuth } from "@/store/authStore";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getDashboardRouteForRole } from "@/api/authApi";

interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center space-y-4">
            <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
            <h2 className="text-lg font-bold">Authentication Required</h2>
            <p className="text-sm text-muted-foreground">
              Please Login to access this FESHIA workspace.
            </p>
            <Button asChild variant="accent" className="w-full">
              <Link to="/auth/login">Go to Login</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-6 text-center space-y-4">
            <ShieldAlert className="mx-auto h-10 w-10 text-destructive" />
            <h2 className="text-lg font-bold">Access Restricted</h2>
            <p className="text-sm text-muted-foreground">
              Your account role ({user.role}) does not have permission to view
              this module.
            </p>
            <Button asChild variant="outline" className="w-full">
              <Link to={getDashboardRouteForRole(user.role)}>
                Return to Your Dashboard
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
