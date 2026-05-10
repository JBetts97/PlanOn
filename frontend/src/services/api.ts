import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  register: (data: { email: string; name?: string; password: string }) =>
    api.post("/auth/register", data),
  login: (data: { email: string; password: string }) =>
    api.post("/auth/login", data),
  getProfile: () => api.get("/auth/me"),
  updateProfile: (data: { name?: string; currentPassword?: string; newPassword?: string }) =>
    api.put("/auth/me", data),
  deleteAccount: () => api.delete("/auth/me"),
};

export const eventsApi = {
  getAll: () => api.get("/events"),
  getById: (id: string) => api.get(`/events/${id}`),
  create: (data: any) => api.post("/events", data),
  update: (id: string, data: any) => api.put(`/events/${id}`, data),
  delete: (id: string) => api.delete(`/events/${id}`),
  addDateOption: (eventId: string, data: { proposedFrom: string; proposedTo?: string; title?: string }) =>
    api.post(`/events/${eventId}/date-options`, data),
  deleteDateOption: (eventId: string, optionId: string) =>
    api.delete(`/events/${eventId}/date-options/${optionId}`),
  addAccommodation: (eventId: string, data: { hotelName: string; address?: string; price: number; amenities?: string }) =>
    api.post(`/events/${eventId}/accommodations`, data),
  deleteAccommodation: (eventId: string, optionId: string) =>
    api.delete(`/events/${eventId}/accommodations/${optionId}`),
  addActivity: (eventId: string, data: { title: string; time: string; location?: string }) =>
    api.post(`/events/${eventId}/activities`, data),
  deleteActivity: (eventId: string, optionId: string) =>
    api.delete(`/events/${eventId}/activities/${optionId}`),
  confirm: (eventId: string) => api.post(`/events/${eventId}/confirm`),
};

export const invitationsApi = {
  create: (data: { eventId: string; email: string }) => api.post("/invitations", data),
  get: (token: string) => api.get(`/invitations/${token}`),
  accept: (token: string) => api.post(`/invitations/${token}/accept`),
  reject: (token: string) => api.post(`/invitations/${token}/reject`),
  resend: (token: string) => api.post(`/invitations/${token}/resend`),
  getEventAttendees: (eventId: string) => api.get(`/invitations/${eventId}/attendees`),
  delete: (eventId: string, attendeeId: string) => api.delete(`/invitations/${eventId}/attendees/${attendeeId}`),
};

export const votesApi = {
  vote: (data: { optionId: string; eventId: string; voteType: string }) =>
    api.post("/votes/vote", data),
  unvote: (voteType: string, optionId: string) =>
    api.delete(`/votes/vote/${voteType}/${optionId}`),
  getResults: (eventId: string) => api.get(`/votes/${eventId}/results`),
  getAttendeeVotes: (eventId: string, attendeeId: string) =>
    api.get(`/votes/${eventId}/attendee-votes/${attendeeId}`),
  reset: (eventId: string) => api.post(`/votes/reset/${eventId}`),
};

export default api;
