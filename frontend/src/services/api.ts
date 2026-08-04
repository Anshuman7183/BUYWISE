import axios from "axios";
import { frontendRuntime } from "../config/runtime";

const API = axios.create({

  baseURL: frontendRuntime.backendUrl,

  headers: {

    "Content-Type":
      "application/json",

  },

  timeout: 30000,

});

export default API;
