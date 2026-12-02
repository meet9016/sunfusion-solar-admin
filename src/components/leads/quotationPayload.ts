import axios from 'axios';
import { baseUrl, getAuthToken } from '@/config';

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;

/**
 * Resolves a lead's address and city name before sending to the quotation PDF/WhatsApp APIs,
 * ensuring the City MongoDB _id is replaced with the readable cityName.
 */
export async function prepareLeadForQuotation(lead: any): Promise<any> {
  if (!lead || typeof lead !== 'object') return lead;

  const token = getAuthToken();
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined;

  let resolvedLead = { ...lead };

  if (resolvedLead._id && (!resolvedLead.address || !resolvedLead.city)) {
    try {
      const leadRes = await axios.get(`${baseUrl.findLeadById}/${resolvedLead._id}`, { headers });
      const fetched = leadRes.data?.data;
      if (fetched) {
        resolvedLead = {
          ...fetched,
          ...resolvedLead,
          address: resolvedLead.address || fetched.address || '',
          city: resolvedLead.city || fetched.city || '',
        };
      }
    } catch {
      // Proceed with existing lead fields if refetch fails.
    }
  }

  let cityName = '';
  const rawCity = resolvedLead.cityName || resolvedLead.city;

  if (rawCity && typeof rawCity === 'object') {
    cityName = String(rawCity.cityName || rawCity.name || '').trim();
  } else if (typeof rawCity === 'string' && rawCity.trim()) {
    const trimmed = rawCity.trim();
    if (OBJECT_ID_RE.test(trimmed)) {
      try {
        const cityRes = await axios.get(`${baseUrl.city}/${trimmed}`, { headers });
        cityName = String(cityRes.data?.data?.cityName || '').trim();
      } catch {
        try {
          const allRes = await axios.get(`${baseUrl.city}/all?all=true`, { headers });
          const list = Array.isArray(allRes.data?.data) ? allRes.data.data : [];
          const match = list.find((c: any) => String(c?._id) === trimmed);
          cityName = String(match?.cityName || '').trim();
        } catch {
          cityName = '';
        }
      }
    } else {
      cityName = trimmed;
    }
  }

  if (OBJECT_ID_RE.test(cityName)) {
    cityName = '';
  }

  return {
    ...resolvedLead,
    city: cityName,
    cityName,
  };
}
