import React, { useEffect, useState } from "react";
import axios from "axios";
import AdminScrollBar from "../admin/adminDashboard/AdminScrollBar";

const ManageUsers = () => {
  const URL = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem("token");

  const [searchEmail, setSearchEmail] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedUser, setSelectedUser] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // 🔥 SAFE NORMALIZER (IMPORTANT FIX)
  const normalizeUsers = (res) => {
    return res.data?.users || res.data?.data || [];
  };

  // FETCH USERS
  const fetchUsers = async (page = 1) => {
    try {
      setLoading(true);

      const res = await axios.get(`${URL}/admin/users`, {
        params: { page, limit: 10 },
        headers: { Authorization: `Bearer ${token}` },
      });

      setUsers(normalizeUsers(res));

      setCurrentPage(res.data?.currentPage || 1);
      setTotalPages(res.data?.totalPages || 1);
    } catch (err) {
      console.error(err);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  // SEARCH USERS
  const handleSearch = async () => {
    if (!searchEmail.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      setSearchLoading(true);

      const res = await axios.post(
        `${URL}/admin/seacrh-user`,
        { email: searchEmail.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSearchResults(res.data?.users || []);
    } catch (err) {
      console.error(err);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(currentPage);
  }, [currentPage]);

  const handlePrev = () => {
    if (currentPage > 1) setCurrentPage((p) => p - 1);
  };

  const handleNext = () => {
    if (currentPage < totalPages) setCurrentPage((p) => p + 1);
  };

  return (
    <div className="flex min-h-screen bg-blue-200/50">
      <AdminScrollBar />

      <main className="flex-1 lg:ml-64 p-6 space-y-8 w-full">

        {/* HEADER */}
        <div className="bg-white rounded-lg shadow-md p-4">
          <h1 className="text-2xl font-bold text-gray-800">Manage Users</h1>
          <p className="text-gray-600 mt-1">
            View, search, and manage all users here.
          </p>
        </div>

        {/* SEARCH */}
        <div className="bg-white rounded-lg shadow-md p-4">
          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="Search with email..."
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              className="w-full border border-gray-300 rounded px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
            />
            <button
              onClick={handleSearch}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            >
              Search
            </button>
          </div>
        </div>

        {/* SEARCH RESULTS */}
        {searchEmail.trim() !== "" && (
          <div className="bg-white rounded-lg shadow-md p-4 overflow-x-auto mt-6">
            <h2 className="text-lg font-semibold mb-3">Search Results</h2>

            {searchLoading ? (
              <p className="text-center py-6">Searching...</p>
            ) : searchResults.length === 0 ? (
              <p className="text-center py-6">No users found.</p>
            ) : (
              <table className="min-w-full">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-3">Name</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {searchResults.map((u) => (
                    <tr key={u.USER_ID}>
                      <td className="p-3">{u.NAME}</td>
                      <td className="p-3">{u.EMAIL}</td>
                      <td className="p-3">
                        <button
                          onClick={() => {
                            setSelectedUser(u);
                            setIsModalOpen(true);
                          }}
                          className="bg-blue-600 text-white px-3 py-1 rounded"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* USERS TABLE */}
        <div className="bg-white rounded-lg shadow-md p-4 overflow-x-auto mt-6">

          {loading ? (
            <p className="text-center py-6">Loading...</p>
          ) : users.length === 0 ? (
            <p className="text-center py-6">No users available.</p>
          ) : (
            <table className="min-w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">PKR</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>

              <tbody>
                {users.map((u) => (
                  <tr key={u.USER_ID}>
                    <td className="p-3">{u.NAME}</td>
                    <td className="p-3">{u.EMAIL}</td>
                    <td className="p-3">{u.PKR_BALANCE}</td>
                    <td className="p-3">
                      <button
                        onClick={() => {
                          setSelectedUser(u);
                          setIsModalOpen(true);
                        }}
                        className="bg-blue-600 text-white px-3 py-1 rounded"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* PAGINATION */}
          <div className="flex justify-center gap-2 mt-4">
            <button
              onClick={handlePrev}
              disabled={currentPage === 1}
              className="px-3 py-1 bg-blue-500 text-white rounded disabled:bg-gray-300"
            >
              Prev
            </button>

            <span className="px-3 py-1">
              {currentPage} / {totalPages}
            </span>

            <button
              onClick={handleNext}
              disabled={currentPage === totalPages}
              className="px-3 py-1 bg-blue-500 text-white rounded disabled:bg-gray-300"
            >
              Next
            </button>
          </div>
        </div>

        {/* MODAL */}
        {isModalOpen && selectedUser && (
          <div className="fixed inset-0 flex items-center justify-center z-50">
            <div
              className="absolute inset-0 bg-black/40"
              onClick={() => setIsModalOpen(false)}
            />

            <div className="bg-white p-6 rounded z-10 w-96">
              <h2 className="text-xl font-bold mb-4">User Details</h2>

              <p><b>Name:</b> {selectedUser.NAME}</p>
              <p><b>Email:</b> {selectedUser.EMAIL}</p>
              <p><b>PKR:</b> {selectedUser.PKR_BALANCE}</p>

              <p>
                <b>Created:</b>{" "}
                {new Date(
                  selectedUser.CREATED_AT.replace(/"/g, "")
                ).toLocaleString()}
              </p>

              <button
                onClick={() => setIsModalOpen(false)}
                className="mt-4 bg-blue-600 text-white px-4 py-2 rounded"
              >
                Close
              </button>
            </div>
          </div>
        )}

      </main>
    </div>
  );
};

export default ManageUsers;