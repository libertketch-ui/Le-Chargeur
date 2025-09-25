export interface CityLocation {
  name: string;
  region: string;
  latitude: number;
  longitude: number;
  population?: number;
}

export const CAMEROON_CITIES: CityLocation[] = [
  // RÉGION DE L'ADAMAOUA
  { name: "Ngaoundéré", region: "Adamaoua", latitude: 7.3167, longitude: 13.5833, population: 152698 },
  { name: "Tibati", region: "Adamaoua", latitude: 6.4667, longitude: 12.6167 },
  { name: "Banyo", region: "Adamaoua", latitude: 6.75, longitude: 11.8167 },
  { name: "Meiganga", region: "Adamaoua", latitude: 6.5167, longitude: 14.2833 },
  { name: "Tignère", region: "Adamaoua", latitude: 7.3667, longitude: 12.65 },
  { name: "Bankim", region: "Adamaoua", latitude: 6.8833, longitude: 11.5667 },
  { name: "Dir", region: "Adamaoua", latitude: 6.2833, longitude: 14.1667 },
  { name: "Ngaoundal", region: "Adamaoua", latitude: 6.5, longitude: 13.2667 },

  // RÉGION DU CENTRE
  { name: "Yaoundé", region: "Centre", latitude: 3.8667, longitude: 11.5167, population: 2765568 },
  { name: "Mbalmayo", region: "Centre", latitude: 3.5167, longitude: 11.5 },
  { name: "Eséka", region: "Centre", latitude: 3.65, longitude: 10.7667 },
  { name: "Obala", region: "Centre", latitude: 4.1667, longitude: 11.5333 },
  { name: "Bafia", region: "Centre", latitude: 4.75, longitude: 11.2333 },
  { name: "Ntui", region: "Centre", latitude: 4.8167, longitude: 11.6333 },
  { name: "Nanga-Eboko", region: "Centre", latitude: 4.6833, longitude: 12.3667 },
  { name: "Monatélé", region: "Centre", latitude: 4.1, longitude: 11.3333 },
  { name: "Mfou", region: "Centre", latitude: 3.7333, longitude: 11.6333 },
  { name: "Akonolinga", region: "Centre", latitude: 3.7667, longitude: 12.25 },
  { name: "Mbangassina", region: "Centre", latitude: 4.2, longitude: 12.1333 },
  { name: "Sa'a", region: "Centre", latitude: 4.3667, longitude: 11.4667 },
  { name: "Bokito", region: "Centre", latitude: 4.5833, longitude: 11.1667 },
  { name: "Nkoteng", region: "Centre", latitude: 4.0833, longitude: 12.0833 },
  { name: "Ayos", region: "Centre", latitude: 3.9, longitude: 12.5333 },

  // RÉGION DE L'EST
  { name: "Bertoua", region: "Est", latitude: 4.5833, longitude: 13.6833, population: 218111 },
  { name: "Batouri", region: "Est", latitude: 4.4333, longitude: 14.3667 },
  { name: "Yokadouma", region: "Est", latitude: 3.5167, longitude: 15.05 },
  { name: "Abong-Mbang", region: "Est", latitude: 3.9833, longitude: 13.1833 },
  { name: "Doumé", region: "Est", latitude: 4.2167, longitude: 13.15 },
  { name: "Bélabo", region: "Est", latitude: 4.9333, longitude: 13.3 },
  { name: "Lomié", region: "Est", latitude: 3.1667, longitude: 13.6333 },
  { name: "Moloundou", region: "Est", latitude: 2.0333, longitude: 15.2167 },
  { name: "Salapoumbé", region: "Est", latitude: 3.8333, longitude: 14.7 },
  { name: "Kentzou", region: "Est", latitude: 4.2667, longitude: 14.1167 },
  { name: "Mandjou", region: "Est", latitude: 5.0167, longitude: 14.2333 },

  // RÉGION DE L'EXTRÊME-NORD
  { name: "Maroua", region: "Extrême-Nord", latitude: 10.6, longitude: 14.3167, population: 319941 },
  { name: "Garoua", region: "Nord", latitude: 9.3, longitude: 13.4, population: 436899 },
  { name: "Kousséri", region: "Extrême-Nord", latitude: 12.0833, longitude: 15.0333 },
  { name: "Mokolo", region: "Extrême-Nord", latitude: 10.7333, longitude: 13.8 },
  { name: "Mora", region: "Extrême-Nord", latitude: 11.05, longitude: 14.1333 },
  { name: "Yagoua", region: "Extrême-Nord", latitude: 10.3333, longitude: 15.2333 },
  { name: "Waza", region: "Extrême-Nord", latitude: 11.4, longitude: 14.65 },
  { name: "Mindif", region: "Extrême-Nord", latitude: 10.45, longitude: 14.5333 },
  { name: "Kaélé", region: "Extrême-Nord", latitude: 10.1, longitude: 14.45 },
  { name: "Guidiguis", region: "Extrême-Nord", latitude: 9.9333, longitude: 14.7167 },
  { name: "Maga", region: "Extrême-Nord", latitude: 10.9167, longitude: 15.2 },
  { name: "Tokombéré", region: "Extrême-Nord", latitude: 10.65, longitude: 13.7833 },

  // RÉGION DU LITTORAL
  { name: "Douala", region: "Littoral", latitude: 4.0833, longitude: 9.7667, population: 2768000 },
  { name: "Nkongsamba", region: "Littoral", latitude: 4.95, longitude: 9.9333 },
  { name: "Édéa", region: "Littoral", latitude: 3.8, longitude: 10.1333 },
  { name: "Yabassi", region: "Littoral", latitude: 4.45, longitude: 9.9667 },
  { name: "Loum", region: "Littoral", latitude: 4.7167, longitude: 9.7333 },
  { name: "Mbanga", region: "Littoral", latitude: 4.5, longitude: 9.5667 },
  { name: "Melong", region: "Littoral", latitude: 5.1167, longitude: 10.0667 },
  { name: "Manjo", region: "Littoral", latitude: 4.8667, longitude: 9.8333 },
  { name: "Nkondjock", region: "Littoral", latitude: 4.6167, longitude: 10.25 },
  { name: "Dizangué", region: "Littoral", latitude: 3.7167, longitude: 10.05 },
  { name: "Mouanko", region: "Littoral", latitude: 3.6333, longitude: 9.8 },

  // RÉGION DU NORD
  { name: "Tcholliré", region: "Nord", latitude: 8.3833, longitude: 14.1667 },
  { name: "Poli", region: "Nord", latitude: 8.45, longitude: 13.2167 },
  { name: "Figuil", region: "Nord", latitude: 9.75, longitude: 13.95 },
  { name: "Pitoa", region: "Nord", latitude: 9.3833, longitude: 13.5167 },
  { name: "Lagdo", region: "Nord", latitude: 9.05, longitude: 13.7167 },
  { name: "Guider", region: "Nord", latitude: 9.9333, longitude: 13.95 },
  { name: "Mayo-Oulo", region: "Nord", latitude: 8.9167, longitude: 13.2 },
  { name: "Bibemi", region: "Nord", latitude: 9.25, longitude: 13.0833 },
  { name: "Touboro", region: "Nord", latitude: 7.7833, longitude: 15.35 },
  { name: "Rey-Bouba", region: "Nord", latitude: 8.6667, longitude: 14.1833 },

  // RÉGION DU NORD-OUEST
  { name: "Bamenda", region: "Nord-Ouest", latitude: 5.9667, longitude: 10.15, population: 393835 },
  { name: "Kumbo", region: "Nord-Ouest", latitude: 6.2, longitude: 10.6833 },
  { name: "Wum", region: "Nord-Ouest", latitude: 6.3833, longitude: 10.0667 },
  { name: "Ndop", region: "Nord-Ouest", latitude: 6.0167, longitude: 10.4167 },
  { name: "Nkambe", region: "Nord-Ouest", latitude: 6.5833, longitude: 10.7667 },
  { name: "Mbengwi", region: "Nord-Ouest", latitude: 6.1833, longitude: 9.9667 },
  { name: "Fundong", region: "Nord-Ouest", latitude: 6.25, longitude: 10.3 },
  { name: "Misaje", region: "Nord-Ouest", latitude: 6.5167, longitude: 9.95 },
  { name: "Bafut", region: "Nord-Ouest", latitude: 6.1, longitude: 10.1 },
  { name: "Tubah", region: "Nord-Ouest", latitude: 6.0167, longitude: 10.2167 },

  // RÉGION DE L'OUEST
  { name: "Bafoussam", region: "Ouest", latitude: 5.4667, longitude: 10.4167, population: 347517 },
  { name: "Dschang", region: "Ouest", latitude: 5.45, longitude: 10.05 },
  { name: "Mbouda", region: "Ouest", latitude: 5.6167, longitude: 10.2533 },
  { name: "Bandjoun", region: "Ouest", latitude: 5.35, longitude: 10.3833 },
  { name: "Bangangté", region: "Ouest", latitude: 5.1467, longitude: 10.5167 },
  { name: "Foumban", region: "Ouest", latitude: 5.7167, longitude: 10.9 },
  { name: "Bafang", region: "Ouest", latitude: 5.1567, longitude: 10.1833 },
  { name: "Kékem", region: "Ouest", latitude: 5.45, longitude: 10.1333 },
  { name: "Foumbot", region: "Ouest", latitude: 5.5167, longitude: 10.6167 },
  { name: "Bana", region: "Ouest", latitude: 5.2833, longitude: 10.3 },
  { name: "Galim", region: "Ouest", latitude: 5.6833, longitude: 10.7333 },
  { name: "Nkong-Zem", region: "Ouest", latitude: 5.0833, longitude: 10.05 },

  // RÉGION DU SUD
  { name: "Ebolowa", region: "Sud", latitude: 2.9, longitude: 11.15, population: 87875 },
  { name: "Sangmélima", region: "Sud", latitude: 2.9333, longitude: 11.9833 },
  { name: "Kribi", region: "Sud", latitude: 2.95, longitude: 9.9167 },
  { name: "Ambam", region: "Sud", latitude: 2.3833, longitude: 11.2667 },
  { name: "Djoum", region: "Sud", latitude: 2.6833, longitude: 12.8667 },
  { name: "Mintom", region: "Sud", latitude: 2.2833, longitude: 12.8167 },
  { name: "Zoétélé", region: "Sud", latitude: 3.0667, longitude: 11.6 },
  { name: "Mvengue", region: "Sud", latitude: 2.7833, longitude: 11.45 },
  { name: "Campo", region: "Sud", latitude: 2.3667, longitude: 9.8167 },
  { name: "Lolodorf", region: "Sud", latitude: 3.2333, longitude: 10.7333 },
  { name: "Bipindi", region: "Sud", latitude: 3.1, longitude: 10.4167 },

  // RÉGION DU SUD-OUEST
  { name: "Buéa", region: "Sud-Ouest", latitude: 4.1667, longitude: 9.2333, population: 90088 },
  { name: "Limbé", region: "Sud-Ouest", latitude: 4.0167, longitude: 9.2 },
  { name: "Kumba", region: "Sud-Ouest", latitude: 4.6333, longitude: 9.4167 },
  { name: "Mamfé", region: "Sud-Ouest", latitude: 5.75, longitude: 9.3 },
  { name: "Tiko", region: "Sud-Ouest", latitude: 4.0667, longitude: 9.3667 },
  { name: "Mundemba", region: "Sud-Ouest", latitude: 4.5667, longitude: 8.8833 },
  { name: "Bangem", region: "Sud-Ouest", latitude: 4.95, longitude: 9.3833 },
  { name: "Idenau", region: "Sud-Ouest", latitude: 4.1667, longitude: 8.9667 },
  { name: "Tombel", region: "Sud-Ouest", latitude: 4.6333, longitude: 9.6 },
  { name: "Fontem", region: "Sud-Ouest", latitude: 5.4, longitude: 9.9167 },
  { name: "Alou", region: "Sud-Ouest", latitude: 5.6167, longitude: 9.4833 },
  { name: "Akwaya", region: "Sud-Ouest", latitude: 6.2833, longitude: 9.1833 },

  // VILLES SUPPLÉMENTAIRES IMPORTANTES
  { name: "Mbanga", region: "Littoral", latitude: 4.5, longitude: 9.5667 },
  { name: "Ngambe-Tikar", region: "Centre", latitude: 4.9333, longitude: 11.5 },
  { name: "Batibo", region: "Nord-Ouest", latitude: 6.0167, longitude: 9.8667 },
  { name: "Santa", region: "Nord-Ouest", latitude: 5.8833, longitude: 10.1833 },
  { name: "Jakiri", region: "Nord-Ouest", latitude: 6.1333, longitude: 10.4333 },
  { name: "Sabga", region: "Nord-Ouest", latitude: 6.0333, longitude: 10.3 },
  { name: "Njinikom", region: "Nord-Ouest", latitude: 6.1667, longitude: 10.3833 },
  { name: "Bali", region: "Nord-Ouest", latitude: 5.9, longitude: 10.0167 },
  { name: "Bamessing", region: "Nord-Ouest", latitude: 6.0667, longitude: 10.5 },
  { name: "Ndu", region: "Nord-Ouest", latitude: 6.3, longitude: 10.4667 },
  { name: "Lassin", region: "Nord-Ouest", latitude: 6.4833, longitude: 10.8167 },
  { name: "Nwa", region: "Nord-Ouest", latitude: 6.35, longitude: 10.6833 },
  { name: "Oku", region: "Nord-Ouest", latitude: 6.25, longitude: 10.5167 },
  { name: "Elak", region: "Nord-Ouest", latitude: 6.5, longitude: 10.6 },
];

// Fonction pour calculer la distance entre deux villes
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Rayon de la Terre en kilomètres
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return Math.round(R * c);
}

// Fonction pour obtenir les coordonnées d'une ville
export function getCityCoordinates(cityName: string): CityLocation | undefined {
  return CAMEROON_CITIES.find(city => 
    city.name.toLowerCase() === cityName.toLowerCase()
  );
}

// Fonction pour obtenir la distance entre deux villes
export function getDistanceBetweenCities(origin: string, destination: string): number | null {
  const originCity = getCityCoordinates(origin);
  const destinationCity = getCityCoordinates(destination);
  
  if (!originCity || !destinationCity) {
    return null;
  }
  
  return calculateDistance(
    originCity.latitude, originCity.longitude,
    destinationCity.latitude, destinationCity.longitude
  );
}

// Liste des noms de villes pour l'autocomplétion
export const CITY_NAMES = CAMEROON_CITIES.map(city => city.name).sort();

// Grouper les villes par région
export const CITIES_BY_REGION = CAMEROON_CITIES.reduce((acc, city) => {
  if (!acc[city.region]) {
    acc[city.region] = [];
  }
  acc[city.region].push(city);
  return acc;
}, {} as Record<string, CityLocation[]>);