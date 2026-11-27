import axios from "axios";

// En local usa :3000; en producción se define VITE_API_URL al compilar.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
  timeout: 15000,
});

export default api;
