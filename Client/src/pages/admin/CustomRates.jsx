import React, { useEffect, useState } from "react";
import axios from "axios";
import AdminScrollBar from "../admin/adminDashboard/AdminScrollBar";

const CustomRates = () => {
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editRate, setEditRate] = useState(null);

  const [formData, setFormData] = useState({
    fromCurrency: "",
    toCurrency: "",
    rate: "",
  });

  const URL = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem("token");

  // ✅ Fetch Rates
  useEffect(() => {
    const fetchRates = async () => {
      try {
        const res = await axios.get(`${URL}/rates/get-rates`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        setRates(Array.isArray(res.data.rates) ? res.data.rates : []);
      } catch (err) {
        console.error(err);
        setRates([]);
      } finally {
        setLoading(false);
      }
    };

    fetchRates();
  }, [URL, token]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // ✅ Add Rate
  const handleAddRate = async () => {
    try {
      await axios.post(`${URL}/rates/add-rate`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Refetch after add (since backend only returns message)
      const res = await axios.get(`${URL}/rates/get-rates`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setRates(res.data.rates);
      setShowAddModal(false);
      setFormData({ fromCurrency: "", toCurrency: "", rate: "" });
    } catch (err) {
      console.error(err);
      alert("Failed to add rate");
    }
  };

  // ✅ Edit Rate (using RATE_ID)
  const handleEditRate = async () => {
    try {
      await axios.put(
        `${URL}/rates/edit-rate/${editRate.RATE_ID}`,
        formData,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const res = await axios.get(`${URL}/rates/get-rates`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setRates(res.data.rates);
      setShowEditModal(false);
      setEditRate(null);
      setFormData({ fromCurrency: "", toCurrency: "", rate: "" });
    } catch (err) {
      console.error(err);
      alert("Failed to update rate");
    }
  };

  // ✅ Delete Rate (using RATE_ID)
  const handleDelete = async (id) => {
    try {
      await axios.delete(`${URL}/rates/delete-rate/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setRates(rates.filter((r) => r.RATE_ID !== id));
    } catch (err) {
      console.error(err);
      alert("Failed to delete rate");
    }
  };

  // ✅ Open Edit Modal (map Oracle fields)
  const openEditModal = (rate) => {
    setEditRate(rate);
    setFormData({
      fromCurrency: rate.FROM_CURRENCY,
      toCurrency: rate.TO_CURRENCY,
      rate: rate.RATE,
    });
    setShowEditModal(true);
  };

  if (loading)
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="flex space-x-2">
          <div className="w-3 h-3 bg-blue-500 rounded-full animate-bounce"></div>
          <div className="w-3 h-3 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
          <div className="w-3 h-3 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
        </div>
      </div>
    );

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-gray-100">
      <aside className="w-full lg:w-64 lg:fixed top-0 left-0 h-full bg-white shadow-xl">
        <AdminScrollBar />
      </aside>

      <main className="flex-1 lg:ml-64 p-4 lg:p-6 w-full">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-800">Custom Rates</h2>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Add Rate
          </button>
        </div>

        {rates.length === 0 ? (
          <div className="text-center py-6 bg-gray-100 text-gray-700 rounded-md shadow-sm">
            No custom rates found.
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="hidden lg:block overflow-x-auto">
              <table className="min-w-full text-sm text-left text-gray-500">
                <thead className="text-xs text-gray-700 uppercase bg-gray-100">
                  <tr>
                    <th className="px-6 py-3">From</th>
                    <th className="px-6 py-3">To</th>
                    <th className="px-6 py-3">Rate</th>
                    <th className="px-6 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {rates.map((rate) => (
                    <tr key={rate.RATE_ID} className="hover:bg-gray-50">
                      <td className="px-6 py-3">{rate.FROM_CURRENCY}</td>
                      <td className="px-6 py-3">{rate.TO_CURRENCY}</td>
                      <td className="px-6 py-3">{rate.RATE}</td>
                      <td className="px-6 py-3 flex gap-2">
                        <button
                          onClick={() => openEditModal(rate)}
                          className="bg-yellow-500 text-white px-3 py-1 rounded hover:bg-yellow-600"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(rate.RATE_ID)}
                          className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="lg:hidden flex flex-col gap-3">
              {rates.map((rate) => (
                <div
                  key={rate.RATE_ID}
                  className="p-4 border rounded-lg bg-white shadow-sm flex flex-col gap-2"
                >
                  <p><strong>From:</strong> {rate.FROM_CURRENCY}</p>
                  <p><strong>To:</strong> {rate.TO_CURRENCY}</p>
                  <p><strong>Rate:</strong> {rate.RATE}</p>

                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={() => openEditModal(rate)}
                      className="bg-yellow-500 text-white px-3 py-1 rounded hover:bg-yellow-600"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(rate.RATE_ID)}
                      className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {showAddModal && (
          <Modal
            title="Add Custom Rate"
            formData={formData}
            handleChange={handleChange}
            onClose={() => setShowAddModal(false)}
            onSubmit={handleAddRate}
          />
        )}

        {showEditModal && (
          <Modal
            title="Edit Custom Rate"
            formData={formData}
            handleChange={handleChange}
            onClose={() => setShowEditModal(false)}
            onSubmit={handleEditRate}
          />
        )}
      </main>
    </div>
  );
};

const Modal = React.memo(({ title, formData, handleChange, onClose, onSubmit }) => (
  <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
    <div className="absolute inset-0 bg-black/40 backdrop-blur-md" onClick={onClose}></div>

    <div className="relative bg-white/90 rounded-lg w-full max-w-md shadow-lg p-6 z-10">
      <h3 className="text-lg font-bold mb-4">{title}</h3>

      <input
        type="text"
        placeholder="From Currency (e.g. USD)"
        name="fromCurrency"
        value={formData.fromCurrency}
        onChange={handleChange}
        className="w-full mb-2 p-2 border rounded"
      />
      <input
        type="text"
        placeholder="To Currency (e.g. PKR)"
        name="toCurrency"
        value={formData.toCurrency}
        onChange={handleChange}
        className="w-full mb-2 p-2 border rounded"
      />
      <input
        type="number"
        placeholder="Rate (e.g. 280)"
        name="rate"
        value={formData.rate}
        onChange={handleChange}
        className="w-full mb-4 p-2 border rounded"
      />

      <div className="flex justify-end gap-2">
        <button className="px-4 py-2 border rounded" onClick={onClose}>
          Cancel
        </button>
        <button className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600" onClick={onSubmit}>
          Save
        </button>
      </div>
    </div>
  </div>
));

export default CustomRates;