import React, { useState, useEffect } from "react";
import AdminScrollBar from "../admin/adminDashboard/AdminScrollBar";
import axios from "axios";

const Deposits = () => {
  const [deposits, setDeposits] = useState([]);
  const [loading, setLoading] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedDeposit, setSelectedDeposit] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);

  const [searchTxId, setSearchTxId] = useState("");

  const URL = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem("token");

  // FETCH LIST
  const fetchDeposits = async (page = 1) => {
    setLoading(true);
    try {
      const res = await axios.get(`${URL}/admin/deposits`, {
        params: { page, limit: 10 },
        headers: { Authorization: `Bearer ${token}` },
      });

      setDeposits(res.data?.deposits || []);
      setCurrentPage(res.data?.currentPage || 1);
      setTotalPages(res.data?.totalPages || 1);
    } catch (err) {
      console.error(err);
      setDeposits([]);
    } finally {
      setLoading(false);
    }
  };

  // DETAIL BY REF
  const fetchDepositDetails = async (ref) => {
    setModalOpen(true);
    setModalLoading(true);

    try {
      const res = await axios.get(`${URL}/admin/deposit/${ref}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setSelectedDeposit(res.data?.deposit || null);
    } catch (err) {
      console.error(err);
      setSelectedDeposit(null);
    } finally {
      setModalLoading(false);
    }
  };

  useEffect(() => {
    fetchDeposits(currentPage);
  }, [currentPage]);

  return (
    <div className="flex min-h-screen bg-gray-100">

      {/* SIDEBAR */}
      <aside className="w-64 fixed h-full bg-white shadow-lg">
        <AdminScrollBar />
      </aside>

      {/* MAIN WRAPPER */}
      <main className="flex-1 ml-64 flex justify-center">

        {/* 🔥 CENTER CONTAINER (HALF SCREEN STYLE) */}
        <div className="w-full max-w-4xl p-6 space-y-6">

          {/* HEADER */}
          <div className="bg-white rounded-xl shadow p-5">
            <h1 className="text-xl font-bold">Deposits</h1>
            <p className="text-sm text-gray-500">
              Manage all deposit transactions
            </p>
          </div>

          {/* SEARCH */}
          <div className="bg-white rounded-xl shadow p-4 flex gap-2">
            <input
              value={searchTxId}
              onChange={(e) => setSearchTxId(e.target.value)}
              placeholder="Search TRANSACTION_REF"
              className="flex-1 border rounded px-3 py-2 text-sm"
            />

            <button className="bg-blue-600 text-white px-4 rounded text-sm">
              Search
            </button>
          </div>

          {/* TABLE */}
          <div className="bg-white rounded-xl shadow overflow-hidden">

            {loading ? (
              <div className="p-8 text-center text-gray-500">
                Loading...
              </div>
            ) : deposits.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                No deposits found
              </div>
            ) : (
              <div className="overflow-x-auto">

                <table className="w-full text-sm">

                  <thead className="bg-gray-100 text-xs">
                    <tr>
                      <th className="p-3 text-left">User</th>
                      <th className="p-3 text-left">Amount</th>
                      <th className="p-3 text-left">Ref</th>
                      <th className="p-3 text-left">Status</th>
                      <th className="p-3 text-left">Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {deposits.map((d) => (
                      <tr
                        key={d.TRANSACTION_REF}
                        className="border-b hover:bg-gray-50"
                      >
                        <td className="p-3">{d.USER_ID}</td>
                        <td className="p-3 font-medium">{d.AMOUNT}</td>
                        <td className="p-3 text-xs text-gray-600">
                          {d.TRANSACTION_REF}
                        </td>
                        <td className="p-3">
                          <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded">
                            {d.STATUS}
                          </span>
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() =>
                              fetchDepositDetails(d.TRANSACTION_REF)
                            }
                            className="bg-blue-600 text-white px-3 py-1 rounded text-xs"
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

          {/* PAGINATION (CENTERED CLEAN) */}
          <div className="flex justify-center items-center gap-3">
            <button
              onClick={() =>
                currentPage > 1 && setCurrentPage((p) => p - 1)
              }
              className="px-3 py-1 bg-gray-300 rounded text-sm"
            >
              Prev
            </button>

            <span className="text-sm text-gray-600">
              {currentPage} / {totalPages}
            </span>

            <button
              onClick={() =>
                currentPage < totalPages &&
                setCurrentPage((p) => p + 1)
              }
              className="px-3 py-1 bg-gray-300 rounded text-sm"
            >
              Next
            </button>
          </div>

        </div>
      </main>

      {/* MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50">

          <div className="bg-white w-[380px] rounded-xl p-5">

            {modalLoading ? (
              <p className="text-center">Loading...</p>
            ) : selectedDeposit ? (
              <>
                <h2 className="font-bold mb-3">Deposit Details</h2>

                <div className="space-y-2 text-sm">
                  <p><b>Ref:</b> {selectedDeposit.TRANSACTION_REF}</p>
                  <p><b>Amount:</b> {selectedDeposit.AMOUNT}</p>
                  <p><b>Status:</b> {selectedDeposit.STATUS}</p>
                  <p><b>User:</b> {selectedDeposit.USER_ID}</p>
                </div>

                <button
                  onClick={() => setModalOpen(false)}
                  className="mt-4 w-full bg-gray-200 py-2 rounded"
                >
                  Close
                </button>
              </>
            ) : (
              <p className="text-center">Not found</p>
            )}

          </div>

        </div>
      )}

    </div>
  );
};

export default Deposits;