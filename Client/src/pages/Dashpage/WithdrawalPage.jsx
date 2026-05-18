import React, { useState, useEffect } from "react";
import DashboardSidebar from "../Dashpage/Dashtab Components/DashboardSidebar";
import axios from "axios";

const WithdrawalPage = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [wallet, setWallet] = useState("");
  const [methods, setMethods] = useState([]);
  const [selectedMethod, setSelectedMethod] = useState("");
  const [holderName, setHolderName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const URL = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem("token");
  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 🔹 USER API
        const resUser = await axios.get(`${URL}/users/balance`, authHeaders);
        const apiUser = resUser.data?.user || {};

        // 🔥 FIX: map backend fields to wallet object
        const formattedUser = {
          ...apiUser,
          wallet: {
            PKR: Number(apiUser.PKR_BALANCE || 0),
            USD: Number(apiUser.USD_BALANCE || 0),
            GBP: Number(apiUser.GBP_BALANCE || 0),
          },
        };

        setUser(formattedUser);

        // set default wallet
        const walletKeys = Object.keys(formattedUser.wallet || {});
        if (walletKeys.length > 0) {
          setWallet(walletKeys[0]);
        }

        // 🔹 METHODS API
        const resMethods = await axios.get(
          `${URL}/admin/withdraw-methods`,
          authHeaders
        );

        const data = resMethods.data?.methods || [];
        setMethods(data);

        if (data.length > 0) {
          setSelectedMethod(data[0].METHOD_ID.toString());
        }
      } catch (err) {
        console.error(err);
        setUser({
          wallet: {
            PKR: 0,
            USD: 0,
            GBP: 0,
          },
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <div className="p-10">Loading...</div>;
  }

  const wallets = Object.keys(user?.wallet || {});

  const afterFeeAmount =
    amount && !isNaN(amount)
      ? (parseFloat(amount) * 0.99).toFixed(2)
      : "0.00";

  const handleWithdraw = () => {
    if (!amount || isNaN(amount) || amount <= 0)
      return alert("Enter valid amount");

    if (parseFloat(amount) > Number(user?.wallet?.[wallet] || 0))
      return alert(`Insufficient ${wallet} balance`);

    if (!holderName.trim()) return alert("Holder name required");
    if (!accountNumber.trim()) return alert("Account number required");

    setModalOpen(true);
  };

  const confirmWithdraw = async () => {
    try {
      await axios.post(
        `${URL}/transactions/withdraw`,
        {
          wallet,
          methodId: Number(selectedMethod),
          amount: parseFloat(amount),
          holderName,
          accountNumber,
        },
        authHeaders
      );

      alert(
        `Withdrawal submitted! You will receive ${afterFeeAmount} ${wallet}`
      );

      setAmount("");
      setHolderName("");
      setAccountNumber("");
      setModalOpen(false);

      // refresh balance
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
      console.error(err);
      alert("Withdrawal failed!");
    }
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-gray-100">
      <div className="lg:w-64 w-full">
        <DashboardSidebar />
      </div>

      <div className="flex-1 flex flex-col p-5 lg:p-10">
        <h1 className="text-3xl font-bold text-white mb-6 bg-blue-500 py-4 text-center rounded-lg">
          Withdraw Funds
        </h1>

        <div className="w-full max-w-3xl bg-blue-500 p-8 rounded-3xl shadow-xl flex flex-col gap-6">

          {/* Wallet */}
          <div>
            <label className="text-white">Wallet</label>
            <select
              value={wallet}
              onChange={(e) => setWallet(e.target.value)}
              className="w-full mt-1 px-4 py-3 bg-blue-600 text-white border border-white rounded-lg"
            >
              {wallets.length === 0 ? (
                <option>No wallet</option>
              ) : (
                wallets.map((w) => (
                  <option key={w} value={w}>
                    {w} (Balance: {Number(user.wallet[w] || 0)})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Method */}
          <div>
            <label className="text-white">Withdrawal Method</label>
            <select
              value={selectedMethod}
              onChange={(e) => setSelectedMethod(e.target.value)}
              className="w-full mt-1 px-4 py-3 bg-blue-600 text-white border border-white rounded-lg"
            >
              {methods.map((m) => (
                <option key={m.METHOD_ID} value={m.METHOD_ID.toString()}>
                  {m.NAME}
                </option>
              ))}
            </select>
          </div>

          {/* Holder */}
          <input
            value={holderName}
            onChange={(e) => setHolderName(e.target.value)}
            placeholder="Holder Name"
            className="w-full px-4 py-3 bg-blue-600 text-white border border-white rounded-lg"
          />

          {/* Account */}
          <input
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder="Account Number"
            className="w-full px-4 py-3 bg-blue-600 text-white border border-white rounded-lg"
          />

          {/* Amount */}
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Enter amount"
            className="w-full px-4 py-3 bg-blue-600 text-white border border-white rounded-lg"
          />

          <p className="text-white text-sm">
            You will receive {afterFeeAmount} {wallet}
          </p>

          <button
            onClick={handleWithdraw}
            className="w-full py-3 bg-blue-700 text-white font-bold rounded-lg"
          >
            Withdraw
          </button>
        </div>

        {/* Modal */}
        {modalOpen && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
            <div className="bg-white p-6 rounded-xl max-w-md w-full">
              <h2 className="text-xl font-bold text-center mb-4">
                Confirm Withdrawal
              </h2>

              <p>Wallet: {wallet}</p>
              <p>
                Method:{" "}
                {methods.find(
                  (m) => m.METHOD_ID.toString() === selectedMethod
                )?.NAME}
              </p>
              <p>Amount: {afterFeeAmount}</p>

              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => setModalOpen(false)}
                  className="w-1/2 bg-gray-400 text-white py-2 rounded"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmWithdraw}
                  className="w-1/2 bg-green-600 text-white py-2 rounded"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WithdrawalPage;