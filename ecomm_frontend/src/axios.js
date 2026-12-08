import axios from "axios";

const instance = axios.create({
    // set in ecomm_frontend/.env (or .env.local to override on your machine)
    baseURL: process.env.REACT_APP_API_URL,
});

export default instance;
