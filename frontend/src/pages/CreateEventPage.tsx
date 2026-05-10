import { useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { eventsApi } from "../services/api";
import { Layout } from "../components/Layout";

export default function CreateEventPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dateType, setDateType] = useState("FLEXIBLE");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [maxAttendees, setMaxAttendees] = useState("100");
  const [proposedDates, setProposedDates] = useState<{ proposedFrom: string; proposedTo: string; title: string }[]>([]);
  const [newDateFrom, setNewDateFrom] = useState("");
  const [newDateTo, setNewDateTo] = useState("");
  const [newDateTitle, setNewDateTitle] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const addProposedDate = () => {
    if (!newDateFrom) return;
    setProposedDates([...proposedDates, { proposedFrom: newDateFrom, proposedTo: newDateTo, title: newDateTitle }]);
    setNewDateFrom("");
    setNewDateTo("");
    setNewDateTitle("");
  };

  const removeProposedDate = (index: number) => {
    setProposedDates(proposedDates.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data } = await eventsApi.create({
        title,
        description,
        startDate: dateType === "FIXED" ? startDate : null,
        endDate: dateType === "FIXED" ? endDate : null,
        maxAttendees: parseInt(maxAttendees),
        dateType,
      });

      if (dateType === "FLEXIBLE") {
        for (const pd of proposedDates) {
          await eventsApi.addDateOption(data.id, { 
            proposedFrom: pd.proposedFrom, 
            proposedTo: pd.proposedTo || undefined, 
            title: pd.title || undefined 
          });
        }
      }

      navigate(`/events/${data.id}`);
    } catch {
      setError("Failed to create event");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="min-h-screen py-8">
        <div className="max-w-2xl mx-auto px-6">
          <h1 className="text-3xl font-bold mb-8 dark:text-white">Create New Event</h1>
          <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-md space-y-6">
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Event Title
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                required
              />
            </div>
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                rows={4}
              />
            </div>
            {dateType === "FIXED" && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Start Date
                  </label>
                  <input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    required={dateType === "FIXED"}
                  />
                </div>
                <div>
                  <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    End Date (optional)
                  </label>
                  <input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
              </div>
            )}
            <div>
              <label htmlFor="maxAttendees" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Max Attendees
              </label>
              <input
                id="maxAttendees"
                type="number"
                value={maxAttendees}
                onChange={(e) => setMaxAttendees(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                min="1"
              />
            </div>

            <div className="border-t pt-6 dark:border-gray-700">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Date Type
              </label>
              <div className="flex gap-6">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="dateType"
                    value="FLEXIBLE"
                    checked={dateType === "FLEXIBLE"}
                    onChange={() => setDateType("FLEXIBLE")}
                    className="w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="ml-2 dark:text-white">Flexible</span>
                </label>
                <label className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="dateType"
                    value="FIXED"
                    checked={dateType === "FIXED"}
                    onChange={() => setDateType("FIXED")}
                    className="w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="ml-2 dark:text-white">Fixed</span>
                </label>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                {dateType === "FIXED" 
                  ? "The event date is fixed - no voting required." 
                  : "Attendees will vote on the date options."}
              </p>
            </div>

            {dateType === "FLEXIBLE" && (
              <div className="border-t pt-6 dark:border-gray-700">
                <h2 className="text-lg font-semibold mb-4 dark:text-white">Propose Date Options</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Add multiple date options for attendees to vote on. Dates remain unconfirmed until all members vote.</p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <input
                    type="date"
                    value={newDateFrom}
                    onChange={(e) => setNewDateFrom(e.target.value)}
                    className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="From"
                  />
                  <input
                    type="date"
                    value={newDateTo}
                    onChange={(e) => setNewDateTo(e.target.value)}
                    className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="To (optional)"
                  />
                </div>
                <div className="flex gap-2 mb-4">
                  <input
                    type="text"
                    value={newDateTitle}
                    onChange={(e) => setNewDateTitle(e.target.value)}
                    placeholder="Title (optional)"
                    className="flex-1 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={addProposedDate}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                  >
                    Add
                  </button>
                </div>
                {proposedDates.length > 0 && (
                  <ul className="space-y-2">
                    {proposedDates.map((pd, index) => (
                      <li key={index} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded">
                        <div>
                          <span className="font-medium dark:text-white">
                            {new Date(pd.proposedFrom).toLocaleDateString()}
                            {pd.proposedTo && ` - ${new Date(pd.proposedTo).toLocaleDateString()}`}
                          </span>
                          {pd.title && <span className="text-sm text-gray-500 dark:text-gray-400 ml-2">{pd.title}</span>}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeProposedDate(index)}
                          className="text-red-500 hover:text-red-700"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? "Creating..." : "Create Event"}
              </button>
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="px-6 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 dark:text-gray-300"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
}