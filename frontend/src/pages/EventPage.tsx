import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { eventsApi, votesApi, invitationsApi } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { Layout } from "../components/Layout";

interface Event {
  id: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string | null;
  isActive: boolean;
  status: string;
  dateType: string;
  creatorId: string;
  creator: { id: string; email: string; name: string | null };
  dateOptions: any[];
  accommodations: any[];
  activities: any[];
  attendees?: { id: string; email: string; status: string; invitedAt: string; user?: { id: string; name: string | null } | null; invitedBy?: { id: string; name: string | null; email: string } }[];
}

export default function EventPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"dates" | "accommodations" | "activities" | "attendees">("dates");
  const [inviteEmail, setInviteEmail] = useState("");
  const [voteResults, setVoteResults] = useState<any>({ votes: [], attendees: [], totalAttendees: 0, isEventConfirmed: false });
  const [userVotes, setUserVotes] = useState<any[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDateFrom, setNewDateFrom] = useState("");
  const [newDateTo, setNewDateTo] = useState("");
  const [newDateTitle, setNewDateTitle] = useState("");
  const [newHotelName, setNewHotelName] = useState("");
  const [newHotelAddress, setNewHotelAddress] = useState("");
  const [newHotelPrice, setNewHotelPrice] = useState("");
  const [newHotelAmenities, setNewHotelAmenities] = useState("");
  const [newActivityTitle, setNewActivityTitle] = useState("");
  const [newActivityTime, setNewActivityTime] = useState("");
  const [newActivityLocation, setNewActivityLocation] = useState("");

  const isOwner = event && user?.id === event.creatorId;

  useEffect(() => {
    if (id) {
      eventsApi.getById(id).then((res) => {
        setEvent(res.data);
        setLoading(false);
      });
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      votesApi.getResults(id).then((res) => setVoteResults(res.data));
    }
    if (id && user?.id) {
      votesApi.getAttendeeVotes(id, user.id).then((res) => setUserVotes(res.data?.votes || []));
    }
  }, [id, user]);

  const handleInvite = async () => {
    if (!inviteEmail || !id) return;
    try {
      await invitationsApi.create({ eventId: id, email: inviteEmail });
      const attendeeList = await invitationsApi.getEventAttendees(id);
      if (attendeeList.data) {
        setEvent((prev) => prev ? { ...prev, attendees: attendeeList.data } : prev);
      }
      setInviteEmail("");
    } catch (error: any) {
      console.error("Failed to send invitation:", error.response?.data?.error || error.message);
    }
  };

  const handleVote = async (optionId: string, voteType: string) => {
    if (!id) return;
    try {
      await votesApi.vote({ optionId, eventId: id, voteType });
      setVoteResults((await votesApi.getResults(id)).data);
      setUserVotes((await votesApi.getAttendeeVotes(id, user!.id)).data?.votes || []);
    } catch {
      console.error("Failed to vote");
    }
  };

  const handleUnvote = async (optionId: string, voteType: string) => {
    if (!id) return;
    try {
      await votesApi.unvote(voteType, optionId);
      setVoteResults((await votesApi.getResults(id)).data);
      setUserVotes((await votesApi.getAttendeeVotes(id, user!.id)).data?.votes || []);
    } catch {
      console.error("Failed to remove vote");
    }
  };

  const hasVoted = (optionId: string, voteType: string) => {
    return (userVotes || []).some((v: any) => v.optionId === optionId && v.voteType === voteType);
  };

  const getVoteCount = (optionId: string, voteType: string) => {
    const votes = voteResults?.votes || [];
    const result = votes.find((r: any) => r.optionId === optionId && r.voteType === voteType);
    return result?._count || 0;
  };

  const getPendingVoters = (voteType: string) => {
    if (!event) return [];
    const votedUserIds = new Set(
      (voteResults?.voterVotes || [])
        .filter((v: any) => v.voteType === voteType)
        .map((v: any) => v.userId)
    );
    const allVoters: { id: string; name: string | null; email: string }[] = [];
    if (voteResults?.eventCreator) {
      allVoters.push(voteResults.eventCreator);
    }
    (event.attendees || []).forEach((a: any) => {
      if (a.user?.id) {
        allVoters.push({ id: a.user.id, name: a.user.name, email: a.email });
      } else {
        allVoters.push({ id: a.email, name: null, email: a.email });
      }
    });
    return allVoters.filter((v) => !votedUserIds.has(v.id));
  };

  const handleAddDateOption = async () => {
    if (!id || !newDateFrom) return;
    try {
      await eventsApi.addDateOption(id, { 
        proposedFrom: newDateFrom, 
        proposedTo: newDateTo || undefined, 
        title: newDateTitle || undefined 
      });
      setEvent((await eventsApi.getById(id)).data);
      setNewDateFrom("");
      setNewDateTo("");
      setNewDateTitle("");
      setShowAddForm(false);
    } catch {
      console.error("Failed to add date option");
    }
  };

  const handleDeleteDateOption = async (optionId: string) => {
    if (!id) return;
    try {
      await eventsApi.deleteDateOption(id, optionId);
      setEvent((await eventsApi.getById(id)).data);
    } catch {
      console.error("Failed to delete date option");
    }
  };

  const handleAddAccommodation = async () => {
    if (!id || !newHotelName || !newHotelPrice) return;
    try {
      await eventsApi.addAccommodation(id, {
        hotelName: newHotelName,
        address: newHotelAddress || undefined,
        price: parseFloat(newHotelPrice),
        amenities: newHotelAmenities || undefined,
      });
      setEvent((await eventsApi.getById(id)).data);
      setNewHotelName("");
      setNewHotelAddress("");
      setNewHotelPrice("");
      setNewHotelAmenities("");
      setShowAddForm(false);
    } catch {
      console.error("Failed to add accommodation");
    }
  };

  const handleDeleteAccommodation = async (optionId: string) => {
    if (!id) return;
    try {
      await eventsApi.deleteAccommodation(id, optionId);
      setEvent((await eventsApi.getById(id)).data);
    } catch {
      console.error("Failed to delete accommodation");
    }
  };

  const handleAddActivity = async () => {
    if (!id || !newActivityTitle || !newActivityTime) return;
    try {
      await eventsApi.addActivity(id, {
        title: newActivityTitle,
        time: newActivityTime,
        location: newActivityLocation || undefined,
      });
      setEvent((await eventsApi.getById(id)).data);
      setNewActivityTitle("");
      setNewActivityTime("");
      setNewActivityLocation("");
      setShowAddForm(false);
    } catch {
      console.error("Failed to add activity");
    }
  };

  const handleDeleteActivity = async (optionId: string) => {
    if (!id) return;
    try {
      await eventsApi.deleteActivity(id, optionId);
      setEvent((await eventsApi.getById(id)).data);
    } catch {
      console.error("Failed to delete activity");
    }
  };

  const handleConfirmEvent = async () => {
    if (!id) return;
    try {
      await eventsApi.confirm(id);
      setEvent((await eventsApi.getById(id)).data);
    } catch {
      console.error("Failed to confirm event");
    }
  };

  const handleDeleteEvent = async () => {
    if (!id) return;
    if (!confirm("Are you sure you want to delete this event? This cannot be undone.")) return;
    try {
      await eventsApi.delete(id);
      navigate("/");
    } catch {
      console.error("Failed to delete event");
    }
  };

  if (loading) return <Layout><div className="min-h-screen flex items-center justify-center">Loading...</div></Layout>;
  if (!event) return <Layout><div className="min-h-screen flex items-center justify-center">Event not found</div></Layout>;

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 mb-8">
          <div className="flex justify-between items-stretch mb-4">
            <div className="flex flex-col justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{event.title}</h1>
                {event.description && <p className="text-gray-600 dark:text-gray-400 mb-4">{event.description}</p>}
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                <span>{new Date(event.startDate).toLocaleDateString()}</span>
                {event.endDate && (
                  <>
                    <span>-</span>
                    <span>{new Date(event.endDate).toLocaleDateString()}</span>
                  </>
                )}
              </div>
              <div className="flex gap-4 text-sm text-gray-500 dark:text-gray-400 mt-2">
                <span>Created by {event.creator?.name || event.creator?.email?.split("@")[0] || "Unknown"}</span>
              </div>
              <div className="flex items-center gap-4 mt-4">
                {isOwner && event.status === "UNCONFIRMED" && (
                  <button
                    onClick={handleConfirmEvent}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                  >
                    Confirm Event
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-col justify-between items-end">
              <div className="flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-sm font-medium ${
                    event.status === "CONFIRMED"
                      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                      : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                  }`}
                >
                  {event.status === "CONFIRMED" ? "Confirmed" : "Unconfirmed"}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-medium ${
                    event.dateType === "FIXED"
                      ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                      : "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                  }`}
                >
                  {event.dateType === "FIXED" ? "Fixed Date" : "Flexible Date"}
                </span>
              </div>
              {isOwner && (
                <button
                  onClick={handleDeleteEvent}
                  className="text-red-600 hover:text-red-800 text-sm font-medium"
                >
                  Delete Event
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
          <div className="flex justify-between items-center mb-6 border-b dark:border-gray-700">
            <div className="flex gap-4">
              {(["dates", "accommodations", "activities", "attendees"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 capitalize ${
                    activeTab === tab
                      ? "border-b-2 border-indigo-600 text-indigo-600 dark:text-indigo-400"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            {isOwner && activeTab !== "attendees" && (
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
              >
                {showAddForm ? "Cancel" : activeTab === "accommodations" ? "Add Accommodation" : activeTab === "activities" ? "Add Activity" : `Add ${activeTab.slice(0, -1)}`}
              </button>
            )}
          </div>

          {showAddForm && isOwner && (
            <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              {activeTab === "dates" && (
                <div className="space-y-4">
                  <h3 className="font-semibold dark:text-white">Add Date Option</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={newDateFrom}
                      onChange={(e) => setNewDateFrom(e.target.value)}
                      className="px-4 py-2 border rounded-lg dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                      placeholder="From"
                    />
                    <input
                      type="date"
                      value={newDateTo}
                      onChange={(e) => setNewDateTo(e.target.value)}
                      className="px-4 py-2 border rounded-lg dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                      placeholder="To (optional)"
                    />
                  </div>
                  <input
                    type="text"
                    value={newDateTitle}
                    onChange={(e) => setNewDateTitle(e.target.value)}
                    placeholder="Title (optional)"
                    className="w-full px-4 py-2 border rounded-lg dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                  />
                  <button
                    onClick={handleAddDateOption}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
                  >
                    Add Date
                  </button>
                </div>
              )}
              {activeTab === "accommodations" && (
                <div className="space-y-4">
                  <h3 className="font-semibold dark:text-white">Add Accommodation</h3>
                  <input
                    type="text"
                    value={newHotelName}
                    onChange={(e) => setNewHotelName(e.target.value)}
                    placeholder="Hotel Name"
                    className="w-full px-4 py-2 border rounded-lg dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                  />
                  <input
                    type="text"
                    value={newHotelAddress}
                    onChange={(e) => setNewHotelAddress(e.target.value)}
                    placeholder="Address (optional)"
                    className="w-full px-4 py-2 border rounded-lg dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                  />
                  <input
                    type="number"
                    value={newHotelPrice}
                    onChange={(e) => setNewHotelPrice(e.target.value)}
                    placeholder="Price"
                    className="w-full px-4 py-2 border rounded-lg dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                  />
                  <input
                    type="text"
                    value={newHotelAmenities}
                    onChange={(e) => setNewHotelAmenities(e.target.value)}
                    placeholder="Amenities (optional)"
                    className="w-full px-4 py-2 border rounded-lg dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                  />
                  <button
                    onClick={handleAddAccommodation}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
                  >
                    Add Accommodation
                  </button>
                </div>
              )}
              {activeTab === "activities" && (
                <div className="space-y-4">
                  <h3 className="font-semibold dark:text-white">Add Activity</h3>
                  <input
                    type="text"
                    value={newActivityTitle}
                    onChange={(e) => setNewActivityTitle(e.target.value)}
                    placeholder="Activity Title"
                    className="w-full px-4 py-2 border rounded-lg dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                  />
                  <input
                    type="datetime-local"
                    value={newActivityTime}
                    onChange={(e) => setNewActivityTime(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                  />
                  <input
                    type="text"
                    value={newActivityLocation}
                    onChange={(e) => setNewActivityLocation(e.target.value)}
                    placeholder="Location (optional)"
                    className="w-full px-4 py-2 border rounded-lg dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                  />
                  <button
                    onClick={handleAddActivity}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
                  >
                    Add Activity
                  </button>
                </div>
              )}
            </div>
          )}

          <div>
            {activeTab === "dates" && (
              <div>
                <h3 className="text-lg font-semibold mb-4 dark:text-white">
                  {event.dateType === "FIXED" ? "Event Dates" : "Date Options"}
                </h3>
                {event.dateType === "FIXED" ? (
                  <div className="space-y-2">
                    <p className="text-gray-600 dark:text-gray-400">
                      {event.startDate && new Date(event.startDate).toLocaleDateString()}
                      {event.endDate && ` - ${new Date(event.endDate).toLocaleDateString()}`}
                    </p>
                  </div>
                ) : (
                  <>
                    {event.dateOptions.length === 0 ? (
                      <p className="text-gray-500 dark:text-gray-400">No date options added yet.</p>
                    ) : (
                      <ul className="space-y-2">
                        {event.dateOptions.map((option) => (
                          <li key={option.id} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded">
                            <div className="flex-1">
                              <span className="dark:text-white">
                                  {new Date(option.proposedFrom).toLocaleDateString()}
                                  {option.proposedTo && ` - ${new Date(option.proposedTo).toLocaleDateString()}`}
                                </span>
                              {option.title && <span className="text-sm text-gray-500 dark:text-gray-400 ml-2">{option.title}</span>}
                              <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                {getVoteCount(option.id, "DATE")} votes
                              </div>
                              {(() => {
                                const pending = getPendingVoters("DATE");
                                if (pending.length > 0) {
                                  const names = pending.map(p => p.name || p.email?.split("@")[0] || p.id).join(", ");
                                  return (
                                    <div className="text-sm text-yellow-600 dark:text-yellow-400 mt-1">
                                      Waiting for {pending.length} {pending.length === 1 ? "person" : "people"}: {names}
                                    </div>
                                  );
                                }
                                return null;
                              })()}
                            </div>
                            <div className="flex items-center gap-2">
                              {isAuthenticated && (
                                hasVoted(option.id, "DATE") ? (
                                  <button
                                    onClick={() => handleUnvote(option.id, "DATE")}
                                    className="text-red-500 hover:text-red-700 text-sm"
                                  >
                                    Unvote
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleVote(option.id, "DATE")}
                                    className="bg-indigo-600 text-white px-3 py-1 rounded text-sm hover:bg-indigo-700"
                                  >
                                    Vote Yes
                                  </button>
                                )
                              )}
                              {isOwner && (
                                <button
                                  onClick={() => handleDeleteDateOption(option.id)}
                                  className="text-red-500 hover:text-red-700 text-sm"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </div>
            )}

            {activeTab === "accommodations" && (
              <div>
                <h3 className="text-lg font-semibold mb-4 dark:text-white">Accommodations</h3>
                {event.accommodations.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400">No accommodations added yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {event.accommodations.map((acc) => (
                      <li key={acc.id} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded">
                        <div className="flex-1">
                          <span className="font-medium dark:text-white">{acc.hotelName}</span>
                          {acc.address && <p className="text-sm text-gray-500 dark:text-gray-400">{acc.address}</p>}
                          <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {getVoteCount(acc.id, "ACCOMMODATION")} votes
                          </div>
                          {(() => {
                            const pending = getPendingVoters("ACCOMMODATION");
                            if (pending.length > 0) {
                              const names = pending.map(p => p.name || p.email?.split("@")[0] || p.id).join(", ");
                              return (
                                <div className="text-sm text-yellow-600 dark:text-yellow-400 mt-1">
                                  Waiting for {pending.length} {pending.length === 1 ? "person" : "people"}: {names}
                                </div>
                              );
                            }
                            return null;
                          })()}
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="font-semibold dark:text-white">${acc.price}</span>
                          {isAuthenticated && (
                            hasVoted(acc.id, "ACCOMMODATION") ? (
                              <button
                                onClick={() => handleUnvote(acc.id, "ACCOMMODATION")}
                                className="text-red-500 hover:text-red-700 text-sm"
                              >
                                Unvote
                              </button>
                            ) : (
                              <button
                                onClick={() => handleVote(acc.id, "ACCOMMODATION")}
                                className="bg-indigo-600 text-white px-3 py-1 rounded text-sm hover:bg-indigo-700"
                              >
                                Vote Yes
                              </button>
                            )
                          )}
                          {isOwner && (
                            <button
                              onClick={() => handleDeleteAccommodation(acc.id)}
                              className="text-red-500 hover:text-red-700 text-sm"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeTab === "activities" && (
              <div>
                <h3 className="text-lg font-semibold mb-4 dark:text-white">Activities</h3>
                {event.activities.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400">No activities added yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {event.activities.map((activity) => (
                      <li key={activity.id} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded">
                        <div className="flex-1">
                          <span className="font-medium dark:text-white">{activity.title}</span>
                          {activity.location && <p className="text-sm text-gray-500 dark:text-gray-400">{activity.location}</p>}
                          <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {getVoteCount(activity.id, "ACTIVITY")} votes
                          </div>
                          {(() => {
                            const pending = getPendingVoters("ACTIVITY");
                            if (pending.length > 0) {
                              const names = pending.map(p => p.name || p.email?.split("@")[0] || p.id).join(", ");
                              return (
                                <div className="text-sm text-yellow-600 dark:text-yellow-400 mt-1">
                                  Waiting for {pending.length} {pending.length === 1 ? "person" : "people"}: {names}
                                </div>
                              );
                            }
                            return null;
                          })()}
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-sm text-gray-500 dark:text-gray-400">
                            {new Date(activity.time).toLocaleString()}
                          </span>
                          {isAuthenticated && (
                            hasVoted(activity.id, "ACTIVITY") ? (
                              <button
                                onClick={() => handleUnvote(activity.id, "ACTIVITY")}
                                className="text-red-500 hover:text-red-700 text-sm"
                              >
                                Unvote
                              </button>
                            ) : (
                              <button
                                onClick={() => handleVote(activity.id, "ACTIVITY")}
                                className="bg-indigo-600 text-white px-3 py-1 rounded text-sm hover:bg-indigo-700"
                              >
                                Vote Yes
                              </button>
                            )
                          )}
                          {isOwner && (
                            <button
                              onClick={() => handleDeleteActivity(activity.id)}
                              className="text-red-500 hover:text-red-700 text-sm"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeTab === "attendees" && (
              <div>
                <h3 className="text-lg font-semibold mb-4 dark:text-white">Attendees</h3>
                {isOwner && (
                  <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <h4 className="font-medium mb-3 dark:text-white">Invite New Attendee</h4>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        placeholder="Enter email address"
                        className="flex-1 px-4 py-2 border rounded-lg dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                      />
                      <button
                        onClick={handleInvite}
                        className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
                      >
                        Send Invite
                      </button>
                    </div>
                  </div>
                )}
                {(event.attendees || []).length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400">No attendees invited yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {(event.attendees || []).map((attendee: any) => (
                      <li key={attendee.id} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded">
                        <div className="flex-1">
                          <span className="font-medium dark:text-white">{attendee.user?.name || attendee.email}</span>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              attendee.status === "ACCEPTED" 
                                ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                                : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            }`}>
                              {attendee.status === "ACCEPTED" ? "Accepted" : "Pending"}
                            </span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              Invited {new Date(attendee.invitedAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        {isOwner && attendee.status === "PENDING" && (
                          <button
                            onClick={async () => {
                              if (!id) return;
                              try {
                                await invitationsApi.delete(id, attendee.id);
                                setEvent((await eventsApi.getById(id)).data);
                              } catch {
                                console.error("Failed to delete invitation");
                              }
                            }}
                            className="text-red-500 hover:text-red-700 text-sm"
                          >
                            Revoke
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}