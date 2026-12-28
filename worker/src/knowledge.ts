import { DRUGS_DATA } from '../../src/data/drugsData';
import { SUPPORT_CENTERS_DATA } from '../../src/data/sriLankaData';
import { SourceCitation, NearbySupportResult } from './types';

export interface RetrievedKnowledge {
  groundingText: string;
  sources: SourceCitation[];
}

/**
 * Calculates the great-circle distance between two GPS coordinates using Haversine formula (km)
 */
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Finds verified support centres ranked by proximity or district name
 */
export function findNearbySupportCenters(
  userLat?: number,
  userLng?: number,
  query?: string,
  limit: number = 4
): NearbySupportResult[] {
  let list: NearbySupportResult[] = SUPPORT_CENTERS_DATA.map((center) => {
    let distanceKm: number | undefined;
    if (userLat != null && userLng != null && center.latitude && center.longitude) {
      distanceKm = calculateHaversineDistance(
        userLat,
        userLng,
        center.latitude,
        center.longitude
      );
    }

    const mapsUrl = center.latitude && center.longitude
      ? `https://www.google.com/maps/dir/?api=1&destination=${center.latitude},${center.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${center.name} ${center.city || center.district} Sri Lanka`
        )}`;

    return {
      id: center.id,
      name: center.name,
      nameSi: center.nameSi,
      nameTa: center.nameTa,
      phone: center.phone,
      alternativePhone: center.alternativePhone,
      address: center.address,
      addressSi: center.addressSi,
      district: center.district,
      city: center.city,
      distanceKm,
      serviceTypes: center.serviceTypes || [],
      isFreeOrGovernmentFunded: center.isFreeOrGovernmentFunded,
      verificationStatus: (center.verificationStatus as any) || 'verified',
      verifiedBy: center.verifiedBy || 'NDDCB / Ministry of Health',
      mapsUrl,
    };
  });

  if (query) {
    const q = query.toLowerCase();
    const matched = list.filter(
      (c) =>
        c.district.toLowerCase().includes(q) ||
        (c.city && c.city.toLowerCase().includes(q)) ||
        c.name.toLowerCase().includes(q) ||
        (c.nameSi && c.nameSi.includes(q))
    );
    if (matched.length > 0) {
      list = matched;
    }
  }

  if (userLat != null && userLng != null) {
    list.sort((a, b) => {
      if (a.distanceKm == null) return 1;
      if (b.distanceKm == null) return -1;
      return a.distanceKm - b.distanceKm;
    });
  }

  return list.slice(0, limit);
}

/**
 * Retrieves verified drug & rehabilitation knowledge for factual grounding
 */
export function retrieveKnowledge(query: string): RetrievedKnowledge {
  const lower = query.toLowerCase();
  const matchedSources: SourceCitation[] = [];
  const contextParts: string[] = [];

  for (const drug of DRUGS_DATA) {
    const isMatched =
      lower.includes(drug.name.toLowerCase()) ||
      lower.includes(drug.slug.toLowerCase()) ||
      (drug.nameSi && query.includes(drug.nameSi)) ||
      (drug.nameTa && query.includes(drug.nameTa)) ||
      drug.commonNames.some((cn) => lower.includes(cn.toLowerCase())) ||
      drug.aliases.some((al) => lower.includes(al.toLowerCase()));

    if (isMatched) {
      contextParts.push(
        `[Verified Substance Profile: ${drug.name} / ${drug.nameSi || ''}]\n` +
          `Classification: ${drug.classification}\n` +
          `Medical Description: ${drug.description}\n` +
          `Short-Term Health Effects: ${drug.shortTermEffects.slice(0, 4).join('; ')}\n` +
          `Emergency Signs / Overdose: ${drug.emergencySigns.join('; ')}\n` +
          `Withdrawal & Risks: ${drug.withdrawalRisks.join('; ')}\n` +
          `Evidence-Based Treatment Pathways: ${drug.evidenceBasedTreatment}`
      );

      for (const src of drug.sources) {
        if (!matchedSources.some((s) => s.id === src.id)) {
          matchedSources.push(src);
        }
      }
    }
  }

  for (const center of SUPPORT_CENTERS_DATA) {
    const isMatched =
      lower.includes(center.district.toLowerCase()) ||
      (center.city && lower.includes(center.city.toLowerCase())) ||
      lower.includes(center.name.toLowerCase()) ||
      (center.nameSi && query.includes(center.nameSi));

    if (isMatched && matchedSources.length < 5) {
      contextParts.push(
        `[Verified Healthcare/Rehab Facility: ${center.name} (${center.district})]\n` +
          `Type: ${center.organizationType} | Services: ${center.serviceTypes.join(', ')}\n` +
          `Address: ${center.address} | Phone: ${center.phone}\n` +
          `Free/Gov: ${center.isFreeOrGovernmentFunded ? 'Yes' : 'No'} | Verified by: ${center.verifiedBy || 'NDDCB'}`
      );

      matchedSources.push({
        id: center.id,
        title: `${center.name} (${center.district})`,
        organization: 'Verified Sri Lanka Support Registry',
        url: center.website || 'https://nddcb.gov.lk',
        snippet: `Phone: ${center.phone} | Address: ${center.address}`,
      });
    }
  }

  if (matchedSources.length === 0) {
    matchedSources.push({
      id: 'nddcb-helpline',
      title: 'National Dangerous Drugs Control Board (NDDCB)',
      organization: 'Government of Sri Lanka',
      url: 'https://nddcb.gov.lk',
      snippet: 'Official 1927 National Drug Information & Counseling Helpline',
    });
    matchedSources.push({
      id: 'suwaseriya-1990',
      title: '1990 Suwaseriya National Ambulance Service',
      organization: 'Ministry of Health Sri Lanka',
      url: 'https://1990.lk',
      snippet: 'Free Pre-Hospital Emergency Medical Care',
    });
  }

  return {
    groundingText: contextParts.join('\n\n'),
    sources: matchedSources,
  };
}
