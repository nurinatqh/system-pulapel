import axios from "axios";

// In production, set VITE_API_URL in your Vercel project settings
// to point at your deployed FastAPI backend (e.g. Render/Railway URL).
const baseURL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const api = axios.create({ baseURL });

export const fmt = new Intl.NumberFormat("ms-MY");
