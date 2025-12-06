import axios from "axios";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5003/api";

const client = axios.create({
  baseURL: API_BASE,
});

export async function fetchCohort(payload) {
  const { data } = await client.post("/cohort", payload);
  return data;
}