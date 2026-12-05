/* Apartment type definitions with net/brüt m² and room breakdowns.
   Each type includes:
   - code: Machine-friendly identifier (used in forms/filters)
   - name: Display name (shown in UI and contracts)
   - netM2: Net (usable) area in square meters
   - brütM2: Gross (total) area in square meters
   - rooms: Object mapping room names to their areas in m²
*/

export type Room = {
  name: string;
  m2: number;
};

export type ApartmentType = {
  code: string;
  name: string;
  netM2: number;
  brütM2: number;
  rooms: Room[];
};

// 2+1 Dubleks B Tipi - 88.24 m² net / 120.89 m² brüt
export const DUBLEKS_B: ApartmentType = {
  code: "2+1-DUBLEKS-B",
  name: "2+1 Dubleks B Tipi",
  netM2: 88.24,
  brütM2: 120.89,
  rooms: [
    { name: "Antre", m2: 7.31 },
    { name: "Salon/Mutfak", m2: 37.31 },
    { name: "WC", m2: 2.23 },
    { name: "Hol", m2: 3.28 },
    { name: "Ebeveyn Oda", m2: 17.36 },
    { name: "Yatak Oda", m2: 14.57 },
    { name: "Banyo", m2: 4.00 },
    { name: "Çamaşır Oda", m2: 2.18 },
  ],
};

// 2+1 Dubleks A Tipi - 96.28 m² net / 131.90 m² brüt
export const DUBLEKS_A: ApartmentType = {
  code: "2+1-DUBLEKS-A",
  name: "2+1 Dubleks A Tipi",
  netM2: 96.28,
  brütM2: 131.90,
  rooms: [
    { name: "Antre", m2: 6.69 },
    { name: "Salon/Mutfak", m2: 37.63 },
    { name: "WC", m2: 2.58 },
    { name: "Hol", m2: 3.91 },
    { name: "Ebeveyn Oda", m2: 17.49 },
    { name: "Yatak Oda", m2: 14.09 },
    { name: "Banyo", m2: 3.77 },
    { name: "Çamaşır Oda", m2: 2.20 },
    { name: "Balkon", m2: 7.92 },
  ],
};

// 3+1 Ara Kat A Tipi - 97.55 m² net / 133.64 m² brüt
export const ARAKAT_A: ApartmentType = {
  code: "3+1-ARAKAT-A",
  name: "3+1 Ara Kat A Tipi",
  netM2: 97.55,
  brütM2: 133.64,
  rooms: [
    { name: "Antre", m2: 7.78 },
    { name: "Salon", m2: 26.47 },
    { name: "Yatak Oda 1", m2: 8.93 },
    { name: "Mutfak", m2: 10.42 },
    { name: "Yatak Oda 2", m2: 8.79 },
    { name: "Ebeveyn Oda", m2: 18.49 },
    { name: "Ebeveyn Banyo", m2: 4.19 },
    { name: "Banyo", m2: 3.88 },
    { name: "Balkon", m2: 8.60 },
  ],
};

// 2+1 Bahçe Katı C Tipi - 81.61 m² net / 111.80 m² brüt
export const BAHCEM_C: ApartmentType = {
  code: "2+1-BAHCEM-C",
  name: "2+1 Bahçe Katı C Tipi",
  netM2: 81.61,
  brütM2: 111.80,
  rooms: [
    { name: "Antre", m2: 7.30 },
    { name: "Salon/Mutfak", m2: 30.79 },
    { name: "Banyo", m2: 4.56 },
    { name: "Ebeveyn Oda", m2: 14.42 },
    { name: "Yatak Oda", m2: 12.72 },
    { name: "Bahçe Terası", m2: 11.82 },
  ],
};

// 2+1 Bahçe Katı B Tipi - 91.46 m² net / 125.30 m² brüt
export const BAHCEM_B: ApartmentType = {
  code: "2+1-BAHCEM-B",
  name: "2+1 Bahçe Katı B Tipi",
  netM2: 91.46,
  brütM2: 125.30,
  rooms: [
    { name: "Antre", m2: 9.39 },
    { name: "Salon", m2: 18.98 },
    { name: "Mutfak", m2: 17.85 },
    { name: "Ebeveyn Banyo", m2: 3.71 },
    { name: "Ebeveyn Oda", m2: 16.67 },
    { name: "Yatak Oda", m2: 8.96 },
    { name: "Banyo", m2: 3.88 },
    { name: "Bahçe Teras", m2: 12.02 },
  ],
};

// 2+1 Bahçe Katı A Tipi - 91.58 m² net / 125.46 m² brüt
export const BAHCEM_A: ApartmentType = {
  code: "2+1-BAHCEM-A",
  name: "2+1 Bahçe Katı A Tipi",
  netM2: 91.58,
  brütM2: 125.46,
  rooms: [
    { name: "Antre", m2: 9.36 },
    { name: "Salon", m2: 19.28 },
    { name: "Mutfak", m2: 17.65 },
    { name: "Ebeveyn Banyo", m2: 3.80 },
    { name: "Ebeveyn Oda", m2: 16.83 },
    { name: "Yatak Oda", m2: 8.94 },
    { name: "Banyo", m2: 3.62 },
    { name: "Bahçe Teras", m2: 12.10 },
  ],
};

// 2+1 Ara Kat F Tipi - 62.05 m² net / 85.01 m² brüt
export const ARAKAT_F: ApartmentType = {
  code: "2+1-ARAKAT-F",
  name: "2+1 Ara Kat F Tipi",
  netM2: 62.05,
  brütM2: 85.01,
  rooms: [
    { name: "Salon/Mutfak", m2: 27.49 },
    { name: "Hol", m2: 5.42 },
    { name: "Yatak Oda", m2: 9.38 },
    { name: "Ebeveyn Oda", m2: 13.63 },
    { name: "Banyo", m2: 6.13 },
  ],
};

// 2+1 Ara Kat E Tipi - 64.19 m² net / 87.94 m² brüt
export const ARAKAT_E: ApartmentType = {
  code: "2+1-ARAKAT-E",
  name: "2+1 Ara Kat E Tipi",
  netM2: 64.19,
  brütM2: 87.94,
  rooms: [
    { name: "Salon/Mutfak", m2: 27.49 },
    { name: "Hol", m2: 5.34 },
    { name: "Yatak Oda", m2: 8.67 },
    { name: "Ebeveyn Oda", m2: 13.63 },
    { name: "Banyo", m2: 6.13 },
    { name: "Balkon", m2: 2.93 },
  ],
};

// 2+1 Ara Kat D Tipi - 69.90 m² net / 95.76 m² brüt
export const ARAKAT_D: ApartmentType = {
  code: "2+1-ARAKAT-D",
  name: "2+1 Ara Kat D Tipi",
  netM2: 69.90,
  brütM2: 95.76,
  rooms: [
    { name: "Antre", m2: 7.51 },
    { name: "Salon/Mutfak", m2: 30.77 },
    { name: "Banyo", m2: 4.51 },
    { name: "Ebeveyn Oda", m2: 14.07 },
    { name: "Yatak Oda", m2: 13.04 },
  ],
};

// 2+1 Ara Kat C Tipi - 78.68 m² net / 107.79 m² brüt
export const ARAKAT_C: ApartmentType = {
  code: "2+1-ARAKAT-C",
  name: "2+1 Ara Kat C Tipi",
  netM2: 78.68,
  brütM2: 107.79,
  rooms: [
    { name: "Antre", m2: 7.39 },
    { name: "Salon/Mutfak", m2: 30.83 },
    { name: "Banyo", m2: 4.58 },
    { name: "Ebeveyn Oda", m2: 14.11 },
    { name: "Yatak Oda", m2: 12.99 },
    { name: "Balkon", m2: 8.78 },
  ],
};

// Export all types as a map for easy lookup by code
export const APARTMENT_TYPES_MAP: Record<string, ApartmentType> = {
  "2+1-DUBLEKS-B": DUBLEKS_B,
  "2+1-DUBLEKS-A": DUBLEKS_A,
  "3+1-ARAKAT-A": ARAKAT_A,
  "2+1-BAHCEM-C": BAHCEM_C,
  "2+1-BAHCEM-B": BAHCEM_B,
  "2+1-BAHCEM-A": BAHCEM_A,
  "2+1-ARAKAT-F": ARAKAT_F,
  "2+1-ARAKAT-E": ARAKAT_E,
  "2+1-ARAKAT-D": ARAKAT_D,
  "2+1-ARAKAT-C": ARAKAT_C,
};

// Helper to get apartment type by code
export function getApartmentType(code: string): ApartmentType | undefined {
  return APARTMENT_TYPES_MAP[code];
}

// Helper to get all apartment types
export function getAllApartmentTypes(): ApartmentType[] {
  return Object.values(APARTMENT_TYPES_MAP);
}