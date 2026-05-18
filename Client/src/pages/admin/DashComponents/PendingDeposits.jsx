import React, { useEffect, useState } from "react";
import axios from "axios";

const PendingDeposits = () => {
  const [pendingDeposits, setPendingDeposits] = useState([]);
  const [loading, setLoading] = useState(true);

  const URL = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem("token");

  const fetchDeposits = async () => {
    try {
      const res = await axios.get(`${URL}/admin/p-deposits`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setPendingDeposits(res.data?.pendingDeposits || []);
    } catch (err) {
      console.error(err);
      setPendingDeposits([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeposits();
  }, []);

  // ✅ NOW USING TRANSACTION_ID (SAFE)
  const approveDeposit = async (transactionId) => {
    try {
      await axios.put(
        `${URL}/admin/transactions/${transactionId}/approve`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert("Deposit approved successfully");
      fetchDeposits();
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.message || "Approve failed");
    }
  };

  const rejectDeposit = async (transactionId) => {
    try {
      await axios.put(
        `${URL}/admin/transactions/${transactionId}/reject`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert("Deposit rejected successfully");
      fetchDeposits();
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.message || "Reject failed");
    }
  };

  if (loading) {
    return (
      <div className="mt-8 mx-4 bg-white rounded p-4">
        <h2 className="text-xl font-bold mb-4 text-gray-800">
          Action Required
        </h2>
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 bg-gray-200 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 mx-4 bg-white rounded p-4">
      <h2 className="text-xl font-bold mb-4 text-gray-800">
        Action Required for Pending Deposits
      </h2>

      {pendingDeposits.length === 0 ? (
        <div className="text-center py-6 bg-gray-100 text-gray-800 rounded">
          No deposit requests yet.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="min-w-full text-sm text-gray-800">
              <thead className="bg-gray-100 text-gray-800">
                <tr>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Transaction ID</th>
                  <th className="px-6 py-3">Reference</th>
                  <th className="px-6 py-3">User ID</th>
                  <th className="px-6 py-3">Method</th>
                  <th className="px-6 py-3">Amount</th>
                  <th className="px-6 py-3">Action</th>
                </tr>
              </thead>

              <tbody className="bg-white divide-y divide-gray-200">
                {pendingDeposits.map((dep) => (
                  <tr key={dep.TRANSACTION_ID}>
                    <td className="px-6 py-3">{dep.STATUS}</td>
                    <td className="px-6 py-3">{dep.TRANSACTION_ID}</td>
                    <td className="px-6 py-3">{dep.TRANSACTION_REF}</td>
                    <td className="px-6 py-3">{dep.USER_ID}</td>
                    <td className="px-6 py-3">
                      {dep.PAYMENT_APP || dep.METHOD_NAME || "N/A"}
                    </td>
                    <td className="px-6 py-3">{dep.AMOUNT}</td>

                    <td className="px-6 py-3 flex gap-2">
                      <button
                        onClick={() =>
                          approveDeposit(dep.TRANSACTION_ID)
                        }
                        className="bg-green-600 hover:bg-green-500 text-white px-3 py-1 rounded"
                      >
                        Approve
                      </button>

                      <button
                        onClick={() =>
                          rejectDeposit(dep.TRANSACTION_ID)
                        }
                        className="bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded"
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {pendingDeposits.map((dep) => (
              <div
                key={dep.TRANSACTION_ID}
                className="p-4 bg-white text-gray-800 rounded shadow"
              >
                <p><strong>Status:</strong> {dep.STATUS}</p>
                <p><strong>Transaction ID:</strong> {dep.TRANSACTION_ID}</p>
                <p><strong>Reference:</strong> {dep.TRANSACTION_REF}</p>
                <p><strong>User ID:</strong> {dep.USER_ID}</p>
                <p>
                  <strong>Method:</strong>{" "}
                  {dep.PAYMENT_APP || dep.METHOD_NAME || "N/A"}
                </p>
                <p><strong>Amount:</strong> {dep.AMOUNT}</p>

                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() =>
                      approveDeposit(dep.TRANSACTION_ID)
                    }
                    className="bg-green-600 hover:bg-green-500 text-white px-3 py-1 rounded"
                  >
                    Approve
                  </button>

                  <button
                    onClick={() =>
                      rejectDeposit(dep.TRANSACTION_ID)
                    }
                    className="bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default PendingDeposits;