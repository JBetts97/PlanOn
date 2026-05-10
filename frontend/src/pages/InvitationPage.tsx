import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { invitationsApi } from "../services/api";
import { ThemeToggle } from "../components/ThemeToggle";

export default function InvitationPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [invitation, setInvitation] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (token) {
      invitationsApi
        .get(token)
        .then((res) => {
          setInvitation(res.data);
          setLoading(false);
        })
        .catch(() => {
          setError("Invalid or expired invitation link");
          setLoading(false);
        });
    }
  }, [token]);

  const handleAccept = async () => {
    if (!token) return;
    try {
      await invitationsApi.accept(token);
      navigate("/");
    } catch {
      setError("Failed to accept invitation");
    }
  };

  const handleReject = async () => {
    if (!token) return;
    try {
      await invitationsApi.reject(token);
      navigate("/");
    } catch {
      setError("Failed to reject invitation");
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <nav className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="text-2xl font-bold text-indigo-600">PlanOn</Link>
            </div>
            <div className="flex items-center">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </nav>
      <div className="flex items-center justify-center">Loading...</div>
    </div>
  );
  
  if (error) return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <nav className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="text-2xl font-bold text-indigo-600">PlanOn</Link>
            </div>
            <div className="flex items-center">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </nav>
      <div className="flex items-center justify-center text-red-500">{error}</div>
    </div>
  );
  
  if (!invitation) return null;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <nav className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="text-2xl font-bold text-indigo-600">PlanOn</Link>
            </div>
            <div className="flex items-center">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </nav>
      <div className="flex items-center justify-center py-8">
        <div className="max-w-md w-full px-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-8 text-center">
            <h1 className="text-3xl font-bold mb-4 dark:text-white">You're Invited!</h1>
            <p className="text-gray-600 dark:text-gray-400 mb-2">
              You've been invited to <strong className="dark:text-white">{invitation.event.title}</strong>
            </p>
            {invitation.event.description && (
              <p className="text-gray-500 dark:text-gray-400 mb-6">{invitation.event.description}</p>
            )}
            <div className="flex gap-4 justify-center">
              <button
                onClick={handleAccept}
                className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700"
              >
                Accept
              </button>
              <button
                onClick={handleReject}
                className="bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 px-8 py-3 rounded-lg hover:bg-gray-400 dark:hover:bg-gray-500"
              >
                Decline
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}