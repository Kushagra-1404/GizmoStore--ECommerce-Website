import axios from "axios";
import store from "./store";
import { logout } from "./features/userSlice";

const instance = axios.create({
    // set in ecomm_frontend/.env (or .env.local to override on your machine)
    baseURL: process.env.REACT_APP_API_URL,
});

// Same identity headers as services/appApi.js:
// JWT from Day 8 on, the temporary X-User-Id header before that.
instance.interceptors.request.use((config) => {
    const user = store.getState().user;
    if (!config.headers.Authorization) {
        if (user?.token) config.headers.Authorization = `Bearer ${user.token}`;
        else if (user?.id) config.headers["X-User-Id"] = String(user.id);
    }
    return config;
});

// 401 = token missing or expired -> log out (except on the login/signup calls)
instance.interceptors.response.use(
    (response) => response,
    (error) => {
        const url = error.config?.url || "";
        if (error.response?.status === 401 && !url.startsWith("/api/auth/")) {
            store.dispatch(logout());
        }
        return Promise.reject(error);
    }
);

export default instance;
