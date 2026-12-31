import axios from 'axios';

const catalogUrl = `${import.meta.env.VITE_BACKEND_URL}/catalog`;
export async function getCatalog(id) {
  const response = await axios.get(id ? `${catalogUrl}/${id}` : catalogUrl);
  return response.data;
}
