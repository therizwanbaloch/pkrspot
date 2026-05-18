import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import AdminScrollBar from "../adminDashboard/AdminScrollBar";

const TicketDetails = () => {
  const { id } = useParams();

  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const URL = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      navigate("/admin-login");
    }
  }, [token, navigate]);

  // ✅ FIXED API CALL (ADMIN ROUTE ONLY)
  const fetchTicket = async () => {
    try {
      setLoading(true);

      const { data } = await axios.get(
        `${URL}/admin/ticket/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setTicket(data.ticket || null);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Ticket not found");
      navigate("/admin/all-tickets");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id && token) fetchTicket();
  }, [id, token]);

  const updateStatus = async (status) => {
    try {
      setUpdating(true);

      await axios.put(
        `${URL}/admin/ticket/${id}/status`,
        { status },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      alert(`Ticket marked as ${status}`);
      fetchTicket();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Update failed");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <p className="p-6">Loading ticket...</p>;
  if (!ticket) return <p className="p-6">Ticket not found</p>;

  return (
    <div className="flex min-h-screen bg-gray-100">
      <AdminScrollBar />

      <main className="flex-1 lg:ml-64 p-6">
        <h1 className="text-3xl font-bold mb-6">Ticket Details</h1>

        <div className="bg-white p-6 rounded-lg shadow-md space-y-4">
          <p>
            <strong>Ticket ID:</strong>{" "}
            {ticket.ticketId || ticket.TICKET_ID}
          </p>

          <p>
            <strong>User:</strong>{" "}
            {ticket.user?.email || "N/A"}
          </p>

          <p>
            <strong>Subject:</strong>{" "}
            {ticket.subject || ticket.SUBJECT}
          </p>

          <p>
            <strong>Message:</strong>{" "}
            {ticket.message || ticket.MESSAGE}
          </p>

          <p>
            <strong>Status:</strong>{" "}
            <span className="px-2 py-1 rounded bg-green-600 text-white">
              {ticket.status || ticket.STATUS}
            </span>
          </p>

          <div className="flex gap-3">
            <button
              disabled={updating}
              onClick={() => updateStatus("resolved")}
              className="bg-green-600 text-white px-4 py-2 rounded"
            >
              Resolve
            </button>

            <button
              disabled={updating}
              onClick={() => updateStatus("rejected")}
              className="bg-red-600 text-white px-4 py-2 rounded"
            >
              Reject
            </button>
          </div>

          <button
            className="mt-4 bg-gray-500 text-white px-4 py-2 rounded"
            onClick={() => navigate("/admin/all-tickets")}
          >
            Back
          </button>
        </div>
      </main>
    </div>
  );
};

export default TicketDetails;