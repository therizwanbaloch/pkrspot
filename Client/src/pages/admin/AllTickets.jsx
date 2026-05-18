import React, { useEffect, useState } from "react";
import axios from "axios";
import AdminScrollBar from "./adminDashboard/AdminScrollBar";

const AllTickets = () => {
  const [tickets, setTickets] = useState([]);

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loadingTicket, setLoadingTicket] = useState(false);
  const [reply, setReply] = useState("");

  const URL = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem("token");

  // ================= ALL TICKETS =================
  const fetchTickets = async () => {
    try {
      const { data } = await axios.get(`${URL}/admin/all-tickets`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setTickets(Array.isArray(data.tickets) ? data.tickets : []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  // ================= OPEN MODAL + FETCH DETAILS =================
  const openTicket = async (id) => {
    try {
      setShowModal(true);
      setLoadingTicket(true);

      const { data } = await axios.get(
        `${URL}/admin/ticket/${id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setSelectedTicket(data.ticket);
      setReply(""); // reset reply each time
    } catch (err) {
      console.error(err);
      alert("Failed to load ticket");
    } finally {
      setLoadingTicket(false);
    }
  };

  // ================= UPDATE STATUS + ADMIN REPLY =================
  const updateStatus = async (status) => {
    try {
      await axios.put(
        `${URL}/admin/ticket/${selectedTicket.ticketId}/status`,
        {
          status,
          adminReply: reply,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      alert(`Ticket marked as ${status}`);

      setShowModal(false);
      setSelectedTicket(null);
      setReply("");

      fetchTickets();
    } catch (err) {
      console.error(err);
      alert("Update failed");
    }
  };

  // ================= STATUS UI =================
  const statusBadge = (status) => {
    switch ((status || "").toLowerCase()) {
      case "pending":
        return "bg-yellow-500 text-black px-2 py-1 rounded text-sm";
      case "resolved":
        return "bg-green-600 text-white px-2 py-1 rounded text-sm";
      case "rejected":
        return "bg-red-600 text-white px-2 py-1 rounded text-sm";
      default:
        return "bg-gray-600 text-white px-2 py-1 rounded text-sm";
    }
  };

  // ================= UI =================
  return (
    <div className="flex min-h-screen bg-gray-100">
      <AdminScrollBar />

      {/* TABLE */}
      <main className="flex-1 lg:ml-64 p-6">
        <h1 className="text-2xl font-bold mb-4">All Support Tickets</h1>

        <table className="w-full bg-white shadow rounded">
          <thead>
            <tr className="bg-gray-200 text-left">
              <th className="p-3">ID</th>
              <th className="p-3">User</th>
              <th className="p-3">Subject</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>

          <tbody>
            {tickets.map((t) => (
              <tr key={t.TICKET_ID} className="border-b">
                <td className="p-3">{t.TICKET_ID}</td>
                <td className="p-3">{t.USER_ID}</td>
                <td className="p-3">{t.SUBJECT}</td>

                <td className="p-3">
                  <span className={statusBadge(t.STATUS)}>
                    {t.STATUS}
                  </span>
                </td>

                <td className="p-3">
                  <button
                    onClick={() => openTicket(t.TICKET_ID)}
                    className="bg-blue-600 text-white px-3 py-1 rounded"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </main>

      {/* ================= MODAL ================= */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50">

          {/* BACKDROP */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowModal(false)}
          ></div>

          {/* MODAL BOX */}
          <div className="bg-white w-full max-w-lg p-6 rounded z-10">

            {loadingTicket ? (
              <p>Loading...</p>
            ) : selectedTicket ? (
              <>
                <h2 className="text-xl font-bold mb-4">
                  Ticket Details
                </h2>

                <p><b>ID:</b> {selectedTicket.ticketId}</p>
                <p><b>User:</b> {selectedTicket.user?.email}</p>
                <p><b>Subject:</b> {selectedTicket.subject}</p>
                <p><b>Message:</b> {selectedTicket.message}</p>

                <p className="mt-2">
                  <b>Status:</b>{" "}
                  <span className={statusBadge(selectedTicket.status)}>
                    {selectedTicket.status}
                  </span>
                </p>

                {/* ADMIN REPLY */}
                <textarea
                  className="w-full mt-4 border p-2 rounded"
                  placeholder="Write admin reply..."
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                />

                {/* ACTION BUTTONS */}
                <div className="flex gap-3 mt-4">

                  <button
                    onClick={() => updateStatus("resolved")}
                    className="bg-green-600 text-white px-3 py-1 rounded"
                  >
                    Resolve
                  </button>

                  <button
                    onClick={() => updateStatus("rejected")}
                    className="bg-red-600 text-white px-3 py-1 rounded"
                  >
                    Reject
                  </button>

                </div>

                <button
                  onClick={() => setShowModal(false)}
                  className="mt-4 bg-gray-500 text-white px-4 py-2 rounded"
                >
                  Close
                </button>
              </>
            ) : (
              <p>No ticket found</p>
            )}

          </div>
        </div>
      )}
    </div>
  );
};

export default AllTickets;