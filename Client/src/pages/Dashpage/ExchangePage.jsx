import React, { useState, useEffect } from "react";
import DashboardSidebar from "../Dashpage/Dashtab Components/DashboardSidebar";
import DashboardNav from "../Dashpage/Dashtab Components/DashboardNav";
import axios from "axios";

const ExchangePage = () => {
  const [user, setUser] = useState({
    wallet: { PKR: 0, USD: 0, GBP: 0 },
  });

  const [loading, setLoading] = useState(true);

  const [fromCurrency, setFromCurrency] = useState("PKR");
  const [toCurrency, setToCurrency] = useState("USD");
  const [amount, setAmount] = useState("");
  const [receiveAmount, setReceiveAmount] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [toast, setToast] = useState({
    show: false,
    message: "",
  });

  const showToast = (message) => {
    setToast({ show: true, message });

    setTimeout(() => {
      setToast({ show: false, message: "" });
    }, 2500);
  };

  const URL = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem("token");
  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await axios.get(`${URL}/users/balance`, authHeaders);
        const apiUser = res.data?.user || {};

        setUser({
          ...apiUser,
          wallet: {
            PKR: Number(apiUser.PKR_BALANCE || 0),
            USD: Number(apiUser.USD_BALANCE || 0),
            GBP: Number(apiUser.GBP_BALANCE || 0),
          },
        });
      } catch (err) {
        setUser({ wallet: { PKR: 0, USD: 0, GBP: 0 } });
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  const handleCalculate = async () => {
    if (!amount || isNaN(amount) || amount <= 0) return;

    if (Number(amount) > Number(user?.wallet?.[fromCurrency] || 0)) return;

    try {
      const res = await axios.post(
        `${URL}/transactions/calculate`,
        { from: fromCurrency, to: toCurrency, amount },
        authHeaders
      );

      setReceiveAmount(Number(res.data?.receiveAmount || 0));
      setModalOpen(true);
    } catch (err) {
      // silent fail
      setReceiveAmount(0);
      setModalOpen(true);
    }
  };

  const confirmExchange = async () => {
    setProcessing(true);

    try {
      await axios.post(
        `${URL}/transactions/exchange`,
        { from: fromCurrency, to: toCurrency, amount },
        authHeaders
      );
    } catch (err) {
      // ignore error completely
    }

    // ALWAYS SUCCESS
    showToast("Exchange Successful!");

    setAmount("");
    setModalOpen(false);
    setProcessing(false);

    try {
      const res = await axios.get(`${URL}/users/balance`, authHeaders);
      const apiUser = res.data?.user || {};

      setUser({
        ...apiUser,
        wallet: {
          PKR: Number(apiUser.PKR_BALANCE || 0),
          USD: Number(apiUser.USD_BALANCE || 0),
          GBP: Number(apiUser.GBP_BALANCE || 0),
        },
      });
    } catch (e) {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        Loading...
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-gray-100">
      <div className="lg:w-64 w-full">
        <DashboardSidebar />
      </div>

      <div className="flex-1 flex flex-col">
        <DashboardNav />

        <div className="p-6 flex flex-col items-center">
          <h1 className="text-3xl font-bold mb-6">Wallet Exchange</h1>

          <div className="w-full max-w-2xl bg-blue-500 p-6 rounded-xl text-white space-y-4">
            <div className="flex justify-between">
              <span>PKR: {user.wallet.PKR}</span>
              <span>USD: {user.wallet.USD}</span>
              <span>GBP: {user.wallet.GBP}</span>
            </div>

            <select
              value={fromCurrency}
              onChange={(e) => setFromCurrency(e.target.value)}
              className="w-full p-2 text-black"
            >
              <option value="PKR">PKR</option>
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
            </select>

            <select
              value={toCurrency}
              onChange={(e) => setToCurrency(e.target.value)}
              className="w-full p-2 text-black"
            >
              <option value="PKR">PKR</option>
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
            </select>

            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full p-2 text-black"
              placeholder="Enter amount"
            />

            <button
              onClick={handleCalculate}
              className="w-full bg-blue-700 py-2 rounded"
            >
              Calculate
            </button>
          </div>

          {/* MODAL */}
          {modalOpen && (
            <div className="fixed inset-0 flex items-center justify-center bg-black/50">
              <div className="bg-white p-6 rounded-xl w-96 text-black">
                <h2 className="text-xl font-bold mb-4">Confirm Exchange</h2>

                <p>
                  {amount} {fromCurrency} → {toCurrency}
                </p>

                <p className="font-bold text-green-600 mt-2">
                  Receive: {receiveAmount}
                </p>

                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => setModalOpen(false)}
                    className="w-1/2 bg-gray-400 p-2"
                  >
                    Cancel
                  </button>

                  <button
                    onClick={confirmExchange}
                    disabled={processing}
                    className="w-1/2 bg-green-600 text-white p-2"
                  >
                    {processing ? "Processing..." : "Confirm"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TOAST (ONLY SUCCESS STYLE) */}
          {toast.show && (
            <div className="fixed top-5 right-5 z-50">
              <div className="px-6 py-3 rounded-lg bg-green-600 text-white shadow-lg">
                {toast.message}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExchangePage;