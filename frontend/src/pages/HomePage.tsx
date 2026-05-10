import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { eventsApi } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { Layout } from "../components/Layout";

interface Event {
  id: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string | null;
  isActive: boolean;
  creator: { id: string; email: string; name: string | null };
  _count: { invitations: number; votes: number };
}

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    if (isAuthenticated) {
      eventsApi.getAll().then((res) => setEvents(res.data));
    } else {
      setEvents([]);
    }
  }, [isAuthenticated]);

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
            Events
          </h2>
          {isAuthenticated && (
            <Link
              to="/events/create"
              className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700"
            >
              Create Event
            </Link>
          )}
        </div>

        {!isAuthenticated ? (
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-400 text-lg mb-4">
              Login or register to view your events
            </p>
            <div className="flex justify-center gap-4">
              <Link
                to="/login"
                className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="bg-white dark:bg-gray-700 text-indigo-600 dark:text-indigo-400 px-6 py-3 rounded-lg border border-indigo-600 dark:border-indigo-400 hover:bg-gray-50 dark:hover:bg-gray-600"
              >
                Register
              </Link>
            </div>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 dark:text-gray-400 text-lg">
              No events yet. Time to create your first event!
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <Link
                key={event.id}
                to={`/events/${event.id}`}
                className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 hover:shadow-lg transition-shadow"
              >
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  {event.title}
                </h3>
                {event.description && (
                  <p className="text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
                    {event.description}
                  </p>
                )}
                <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400">
                  <span>{new Date(event.startDate).toLocaleDateString()}</span>
                  <span>{event._count.invitations} invited</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
