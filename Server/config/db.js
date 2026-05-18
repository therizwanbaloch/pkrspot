import oracledb from "oracledb";

let pool;


export const initDB = async () => {
  pool = await oracledb.createPool({
    user: "PKRSPOT",
    password: "oracle",
    connectString: "localhost/XEPDB1",
    poolMin: 2,
    poolMax: 10,
  });

  console.log("Oracle Pool Ready");
};


const readStream = (stream) => {
  return new Promise((resolve, reject) => {
    let data = "";

    if (!stream || !stream.on) {
      return resolve(String(stream || ""));
    }

    stream.setEncoding("utf8");

    stream.on("data", (chunk) => {
      data += chunk;
    });

    stream.on("end", () => resolve(data));

    stream.on("error", reject);
  });
};


const safeValue = async (value) => {
  if (value === null || value === undefined) return "";

  
  if (typeof value !== "object") return value;

  
  if (value?.readable || value?.type === "buffer" || value?.pipe) {
    try {
      return await readStream(value);
    } catch {
      return "UNREADABLE_STREAM";
    }
  }

  
  try {
    return JSON.stringify(value);
  } catch {
    return "UNPARSEABLE_OBJECT";
  }
};


export const executeQuery = async (query, params = {}) => {
  let connection;

  try {
    connection = await pool.getConnection();

    const result = await connection.execute(query, params, {
      outFormat: oracledb.OUT_FORMAT_OBJECT,
      autoCommit: true,
    });

    const rows = result.rows || [];

    const cleaned = [];

    for (const row of rows) {
      const newRow = {};

      for (const key in row) {
        newRow[key] = await safeValue(row[key]);
      }

      cleaned.push(newRow);
    }

    return cleaned;
  } finally {
    if (connection) await connection.close();
  }
};