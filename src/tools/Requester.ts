import axios from 'axios';
import { Agent } from 'https'

const axiosAgent = axios.create({
  httpsAgent: new Agent({
    keepAlive: true,
    maxSockets: 64, // Same as the maxRequestCount in src/services/EsiService
  }),
});
export default axiosAgent;
