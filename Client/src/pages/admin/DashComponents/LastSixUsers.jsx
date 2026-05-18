import React, { useEffect, useState } from "react";
import axios from "axios";

const LastSixUsers = () => {
  const [lastUsers, setLastUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const URL = import.meta.env.VITE_API_URL;

  const safeDate = (val) => {
    if (!val) return null;
    const cleaned = String(val).replace(/"/g, "");
    const d = new Date(cleaned);
    return isNaN(d.getTime()) ? null : d;
  };

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const token = localStorage.getItem("token");

        const res = await axios.get(`${URL}/admin/recent-users`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        setLastUsers((res.data.users || []).slice(0, 6));
      } catch (err) {
        console.error(err);
        setLastUsers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [URL]);

  if (loading) {
    return (
      <div className="mt-8 px-4">
        <h2 className="text-xl font-bold mb-4">Recently Registered Users</h2>
        <div className="bg-white p-4 rounded shadow animate-pulse">
          Loading users...
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 px-4">
      <h2 className="text-xl font-bold mb-4 text-gray-800">
        Recently Registered Users
      </h2>

      <div className="bg-white rounded-lg shadow-md overflow-hidden border">
        {lastUsers.length === 0 ? (
          <div className="text-center py-6 text-gray-600">
            No users registered yet
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-100 text-gray-700 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left hidden sm:table-cell">
                  Date
                </th>
              </tr>
            </thead>

            <tbody>
              {lastUsers.map((user, index) => (
                <tr
                  key={user.USER_ID}
                  className={`border-t hover:bg-gray-50 transition ${
                    index % 2 === 0 ? "bg-white" : "bg-gray-50"
                  }`}
                >
                  <td className="px-4 py-3 font-medium text-gray-800">
                    {user.NAME}
                  </td>

                  <td className="px-4 py-3 text-gray-600 break-all">
                    {user.EMAIL}
                  </td>

                  <td className="px-4 py-3 text-gray-500 hidden sm:table-cell">
                    {safeDate(user.CREATED_AT)?.toLocaleString() || "N/A"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default LastSixUsers;