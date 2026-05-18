import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import DashboardSidebar from "../pages/Dashpage/Dashtab Components/DashboardSidebar";
import DashboardNav from "../pages/Dashpage/Dashtab Components/DashboardNav";

const DashboardTickets = () => {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const URL = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        if (!token) {
          navigate("/login");
          return;
        }

        const { data } = await axios.get(`${URL}/support/my-tickets`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        setTickets(data?.tickets || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchTickets();
  }, []);

  // ✅ SAFE DATE
  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsed = new Date(date);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleString();
    }

    return String(date).split(" ")[0];
  };

  const statusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case "pending":
        return "bg-yellow-400 text-black px-2 py-1 rounded";
      case "resolved":
        return "bg-green-600 text-white px-2 py-1 rounded";
      case "rejected":
        return "bg-red-600 text-white px-2 py-1 rounded";
      default:
        return "bg-gray-500 text-white px-2 py-1 rounded";
    }
  };

  const openModal = (ticket) => {
    setSelectedTicket(ticket);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setSelectedTicket(null);
    setIsModalOpen(false);
  };

  if (loading) return <div className="p-5">Loading...</div>;

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-gray-100">
      <div className="lg:w-64 w-full">
        <DashboardSidebar />
      </div>

      <div className="flex-1 flex flex-col">
        <DashboardNav />

        <div className="p-6">
          <h2 className="text-2xl font-bold mb-4">My Support Tickets</h2>

          {tickets.length === 0 ? (
            <p>No tickets found</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border bg-white">
                <thead>
                  <tr className="bg-gray-200">
                    <th className="p-3 text-left">Date</th>
                    <th className="p-3 text-left">ID</th>
                    <th className="p-3 text-left">Status</th>
                    <th className="p-3 text-left">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {tickets.map((t) => (
                    <tr key={t.TICKET_ID} className="border-b">
                      <td className="p-3">{formatDate(t.CREATED_AT)}</td>
                      <td className="p-3">{t.TICKET_ID}</td>

                      <td className="p-3">
                        <span className={statusBadge(t.STATUS)}>
                          {t.STATUS}
                        </span>
                      </td>

                      <td className="p-3">
                        <button
                          onClick={() => openModal(t)}
                          className="bg-blue-600 text-white px-3 py-1 rounded"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* MODAL */}
      {isModalOpen && selectedTicket && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg w-[90%] max-w-md">

            <h2 className="text-xl font-bold mb-3">Ticket Details</h2>

            <p><b>ID:</b> {selectedTicket.TICKET_ID}</p>
            <p><b>Subject:</b> {selectedTicket.SUBJECT}</p>
            <p><b>User Message:</b> {selectedTicket.MESSAGE}</p>
            <p><b>Status:</b> {selectedTicket.STATUS}</p>

            <p className="mt-2">
              <b>Admin Reply:</b>{" "}
              {selectedTicket.ADMIN_MESSAGE || "No admin response yet"}
            </p>

            <p className="mt-2">
              <b>Date:</b> {formatDate(selectedTicket.CREATED_AT)}
            </p>

            <button
              onClick={closeModal}
              className="mt-4 w-full bg-gray-500 text-white py-2 rounded"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardTickets;