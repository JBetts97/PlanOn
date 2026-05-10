import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ThemeToggle } from "../components/ThemeToggle";
import { UserMenu } from "../components/UserMenu";

interface LayoutProps {
  children: ReactNode;
  showFullNav?: boolean;
}

export const Layout = ({ children, showFullNav = true }: LayoutProps) => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <nav className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="text-2xl font-bold text-indigo-600">PlanOn</Link>
            </div>
            {showFullNav && (
              <div className="flex items-center gap-4">
                <ThemeToggle />
                {isAuthenticated ? (
                  <UserMenu />
                ) : (
                  <>
                    <Link to="/login" className="text-gray-700 dark:text-gray-300 hover:text-indigo-600">Login</Link>
                    <Link to="/register" className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700">
                      Sign Up
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </nav>
      <main>{children}</main>
    </div>
  );
};