import React, { useEffect, useState } from "react";
import axios from "axios";

const PendingWithdraw = () => {
  const [pendingWithdraws, setPendingWithdraws] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedWithdraw, setSelectedWithdraw] = useState(null);

  const URL = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem("token");

  const fetchWithdraws = async () => {
    try {
      const res = await axios.get(`${URL}/admin/p-withdraws`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setPendingWithdraws(res.data?.withdrawals || []);
    } catch (err) {
      console.error(err);
      setPendingWithdraws([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWithdraws();
  }, []);

  // APPROVE
  const handleApprove = async () => {
    try {
      const id = selectedWithdraw?.transactionId;

      await axios.put(
        `${URL}/admin/transactions/${id}/approve`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSelectedWithdraw(null);
      fetchWithdraws();
    } catch (err) {
      alert("Approve failed");
    }
  };

  // REJECT
  const handleReject = async () => {
    try {
      const id = selectedWithdraw?.transactionId;

      await axios.put(
        `${URL}/admin/transactions/${id}/reject`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSelectedWithdraw(null);
      fetchWithdraws();
    } catch (err) {
      alert("Reject failed");
    }
  };

  if (loading) {
    return (
      <div className="p-6 animate-pulse">
        <div className="h-6 bg-gray-300 w-1/3 mb-4 rounded"></div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-gray-200 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 px-4 sm:px-6 md:px-8">
      <h2 className="text-xl font-bold mb-4">Pending Withdrawals</h2>

      {pendingWithdraws.length === 0 ? (
        <div className="text-center py-10 bg-gray-100 rounded">
          No Withdrawal Requests Yet.
        </div>
      ) : (
        <div className="space-y-3">
          {pendingWithdraws.map((wd, i) => (
            <div
              key={i}
              className="p-4 bg-white rounded shadow flex justify-between items-center"
            >
              <div>
                <p><b>User:</b> {wd.user?.name}</p>
                <p><b>Amount:</b> {wd.amount}</p>
                <p><b>Method:</b> {wd.methodName}</p>
              </div>

              <button
                onClick={() => setSelectedWithdraw(wd)}
                className="bg-blue-600 text-white px-4 py-2 rounded"
              >
                View
              </button>
            </div>
          ))}
        </div>
      )}

      {/* MODAL */}
      {selectedWithdraw && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl w-full max-w-md">

            <h2 className="text-xl font-bold mb-4 text-center">
              Withdrawal Details
            </h2>

            <div className="space-y-2 text-sm">
              <p><b>User:</b> {selectedWithdraw.user?.name}</p>
              <p><b>Email:</b> {selectedWithdraw.user?.email}</p>

              <p><b>Wallet:</b> {selectedWithdraw.fromWallet}</p>
              <p><b>Amount:</b> {selectedWithdraw.amount}</p>

              <p><b>Method:</b> {selectedWithdraw.methodName}</p>

              <p><b>Holder Name:</b> {selectedWithdraw.holderName}</p>
              <p><b>Account Number:</b> {selectedWithdraw.accountNumber}</p>

              <p><b>TXID:</b> {selectedWithdraw.transactionId}</p>
              <p><b>Status:</b> {selectedWithdraw.status}</p>
            </div>

            <div className="flex gap-3 mt-5">
              <button
                onClick={handleApprove}
                className="flex-1 bg-green-600 text-white py-2 rounded"
              >
                Approve
              </button>

              <button
                onClick={handleReject}
                className="flex-1 bg-red-600 text-white py-2 rounded"
              >
                Reject
              </button>
            </div>

            <button
              onClick={() => setSelectedWithdraw(null)}
              className="mt-3 w-full bg-gray-400 text-white py-2 rounded"
            >
              Close
            </button>

          </div>
        </div>
      )}
    </div>
  );
};

export default PendingWithdraw;