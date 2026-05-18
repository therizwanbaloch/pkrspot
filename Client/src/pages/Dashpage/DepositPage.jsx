import React, { useEffect, useState } from "react";
import axios from "axios";
import { FiCopy } from "react-icons/fi";
import DashboardSidebar from "../Dashpage/Dashtab Components/DashboardSidebar";
import DashboardNav from "../Dashpage/Dashtab Components/DashboardNav";

const DepositPage = () => {
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [toastVisible, setToastVisible] = useState(false);

  const URL = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem("token");

  const authHeaders = {
    headers: { Authorization: `Bearer ${token}` },
  };

  // GET METHODS
  useEffect(() => {
    const fetchMethods = async () => {
      try {
        const res = await axios.get(
          `${URL}/transactions/gateways`,
          authHeaders
        );

        const formatted = (res.data?.methods || []).map((m, i) => ({
          id: m.METHOD_ID ?? m.method_id ?? m.id ?? i,
          gateway: m.GATEWAY ?? m.gateway,
          currency: m.CURRENCY ?? m.currency,
          address: m.ADDRESS ?? m.address,
          instructions: m.INSTRUCTIONS ?? m.instructions,
          minAmount: m.MIN_AMOUNT ?? m.minAmount,
          maxAmount: m.MAX_AMOUNT ?? m.maxAmount,
        }));

        setMethods(formatted);
      } catch (err) {
        console.log(err);
        alert("Failed to load deposit methods");
      } finally {
        setLoading(false);
      }
    };

    fetchMethods();
  }, [URL]);

  // GET DETAILS
  const fetchMethodDetails = async (id) => {
    if (!id) return;

    try {
      const res = await axios.get(
        `${URL}/transactions/gateway/${id}`,
        authHeaders
      );

      const m = res.data?.method;

      setSelectedMethod({
        id: m.METHOD_ID ?? m.id,
        gateway: m.GATEWAY ?? m.gateway,
        currency: m.CURRENCY ?? m.currency,
        address: m.ADDRESS ?? m.address,
        instructions: m.INSTRUCTIONS ?? m.instructions,
        minAmount: m.MIN_AMOUNT ?? m.minAmount,
        maxAmount: m.MAX_AMOUNT ?? m.maxAmount,
      });

      setDetailsOpen(true);
    } catch (err) {
      console.log(err);
      alert("Failed to fetch method details");
    }
  };

  // CREATE DEPOSIT
  const submitDeposit = async () => {
    if (!amount || !transactionId) {
      alert("Enter amount and transaction ID");
      return;
    }

    try {
      await axios.post(
        `${URL}/transactions/deposit`,
        {
          methodId: selectedMethod?.id,
          amount,
          transactionId,
        },
        authHeaders
      );

      alert("Deposit created successfully!");
      setAmount("");
      setTransactionId("");
      setModalOpen(false);
      setDetailsOpen(false);
    } catch (err) {
      console.log(err);
      alert(err.response?.data?.message || "Deposit failed");
    }
  };

  const handleCopyAddress = async () => {
    if (!selectedMethod?.address) return;

    await navigator.clipboard.writeText(selectedMethod.address);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 1200);
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-gray-100">
      <div className="lg:w-64 w-full">
        <DashboardSidebar />
      </div>

      <div className="flex-1 flex flex-col">
        <DashboardNav />

        <div className="p-5 lg:p-10 flex-1">
          <h1 className="text-3xl font-bold text-blue-700 mb-8 text-center">
            Available Deposit Methods
          </h1>

          {/* LOADING */}
          {loading ? (
            <p className="text-center">Loading...</p>
          ) : methods.length === 0 ? (
            <p className="text-center">No methods found</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {methods.map((m) => (
                <div
                  key={m.id}
                  onClick={() => fetchMethodDetails(m.id)}
                  className="cursor-pointer p-6 bg-blue-500 text-white rounded-xl"
                >
                  <h2 className="text-lg font-bold">{m.gateway}</h2>
                  <p className="text-sm opacity-80">Click to view</p>
                </div>
              ))}
            </div>
          )}

          {/* DETAILS */}
          {detailsOpen && selectedMethod && (
            <div className="mt-10 p-6 bg-white rounded-xl shadow max-w-xl mx-auto">
              <h2 className="text-2xl font-bold text-blue-700">
                {selectedMethod.gateway}
              </h2>

              <p>
                <b>Currency:</b> {selectedMethod.currency}
              </p>

              <p className="mt-2">
                <b>Address:</b>
              </p>

              <div className="flex items-center gap-2 bg-gray-100 p-2 rounded">
                <span className="break-all flex-1">
                  {selectedMethod.address}
                </span>
                <FiCopy onClick={handleCopyAddress} />
              </div>

              <p className="mt-2">
                <b>Instructions:</b> {selectedMethod.instructions}
              </p>

              <p><b>Min:</b> {selectedMethod.minAmount}</p>
              <p><b>Max:</b> {selectedMethod.maxAmount}</p>

              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => setModalOpen(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded"
                >
                  Deposit
                </button>

                <button
                  onClick={() => setDetailsOpen(false)}
                  className="bg-gray-500 text-white px-4 py-2 rounded"
                >
                  Close
                </button>
              </div>
            </div>
          )}

          {/* MODAL (UNCHANGED FLOW, SAFE FIXES ONLY) */}
          {modalOpen && (
            <div className="fixed inset-0 flex items-center justify-center bg-black/40">
              <div className="bg-white p-6 rounded-xl w-96">
                <h2 className="text-xl font-bold mb-4">Create Deposit</h2>

                <input
                  disabled
                  value={selectedMethod?.gateway || ""}
                  className="w-full p-2 bg-gray-100 mb-2"
                />

                <input
                  disabled
                  value={selectedMethod?.currency || ""}
                  className="w-full p-2 bg-gray-100 mb-2"
                />

                <input
                  type="number"
                  placeholder="Amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full p-2 border mb-2"
                />

                <input
                  placeholder="Transaction ID"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  className="w-full p-2 border mb-2"
                />

                <div className="flex gap-2">
                  <button
                    onClick={submitDeposit}
                    className="bg-green-600 text-white px-4 py-2 flex-1"
                  >
                    Submit
                  </button>

                  <button
                    onClick={() => setModalOpen(false)}
                    className="bg-gray-500 text-white px-4 py-2 flex-1"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TOAST */}
          {toastVisible && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-green-600 text-white px-4 py-2 rounded">
              Copied!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DepositPage;